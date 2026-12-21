import { NextResponse } from "next/server";
import { isValidUuid, requireAdmin } from "@/lib/admin-auth";

const PAGE_SIZE = 50;
const STATUSES = [
  "pending", "confirmed", "accepted", "completed",
  "rejected", "cancelled", "canceled",
];

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    auth.response.headers.set("Cache-Control", "private, no-store");
    return auth.response;
  }

  const db = auth.adminClient;
  if (!db) return reply({ error: "Administration service unavailable." }, 503);

  try {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get("page") ?? "1");
    const status = params.get("status") ?? "all";
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000) {
      return reply({ error: "Invalid page number." }, 400);
    }
    if (status !== "all" && !STATUSES.includes(status)) {
      return reply({ error: "Invalid status filter." }, 400);
    }

    const offset = (page - 1) * PAGE_SIZE;
    let query = db.from("appointments").select(
      "id, client_id, lawyer_id, appointment_date, status, created_at",
      { count: "exact" }
    );
    if (status !== "all") query = query.eq("status", status);

    const [list, total, pending, confirmed, completed] = await Promise.all([
      query.order("created_at", { ascending: false, nullsFirst: false })
        .order("id", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1),
      db.from("appointments").select("id", { count: "exact", head: true }),
      db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "pending"),
      db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
      db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "completed"),
    ]);

    if ([list, total, pending, confirmed, completed].some((r) => r.error)) {
      console.error("Consultation query failed.");
      return reply({ error: "Unable to load consultations." }, 500);
    }

    const rows = list.data ?? [];
    const clientIds = [...new Set(rows.map((r) => r.client_id as string | null).filter((id): id is string => Boolean(id)))];
    const lawyerIds = [...new Set(rows.map((r) => r.lawyer_id as string | null).filter((id): id is string => Boolean(id)))];
    const clients = new Map<string, string | null>();
    const lawyers = new Map<string, string | null>();

    if (clientIds.length) {
      const { data, error } = await db.from("profiles").select("id, full_name").in("id", clientIds);
      if (error) return reply({ error: "Unable to load client names." }, 500);
      for (const row of data ?? []) clients.set(row.id, row.full_name);
    }

    if (lawyerIds.length) {
      const { data, error } = await db.from("lawyers").select("id, full_name").in("id", lawyerIds);
      if (error) return reply({ error: "Unable to load lawyer names." }, 500);
      for (const row of data ?? []) lawyers.set(row.id, row.full_name);
    }

    // List approved active candidate profiles. The assignment RPC rechecks
    // the actual auth account, email verification and ban status atomically.
    const candidates = await db.from("lawyers")
      .select("id, user_id, full_name", { count: "exact" })
      .eq("verification_status", "approved")
      .eq("account_status", "active")
      .is("deleted_at", null)
      .not("user_id", "is", null)
      .order("full_name", { ascending: true })
      .order("id", { ascending: true })
      .limit(200);
    if (candidates.error) return reply({ error: "Unable to load lawyer candidates." }, 500);
    const candidateRows = candidates.data ?? [];
    const candidateIds = [...new Set(candidateRows.map((r) => r.user_id as string))];
    const activeLawyers = new Set<string>();
    if (candidateIds.length) {
      const profiles = await db.from("profiles")
        .select("id")
        .in("id", candidateIds)
        .eq("role", "lawyer")
        .eq("account_status", "active")
        .is("deleted_at", null);
      if (profiles.error) return reply({ error: "Unable to verify lawyer profiles." }, 500);
      for (const row of profiles.data ?? []) activeLawyers.add(row.id);
    }

    // No consultation reasons, contact details, or private case contents.
    const appointments = rows.map((row) => ({
      id: row.id,
      lawyer_id: row.lawyer_id,
      client_name: row.client_id ? clients.get(row.client_id) ?? null : null,
      lawyer_name: row.lawyer_id ? lawyers.get(row.lawyer_id) ?? null : null,
      appointment_date: row.appointment_date,
      status: row.status,
      created_at: row.created_at,
    }));

    return reply({
      appointments,
      candidates: candidateRows.filter((r) => activeLawyers.has(r.user_id))
        .map((r) => ({ id: r.id, full_name: r.full_name })),
      candidatesTruncated: (candidates.count ?? 0) > candidateRows.length,
      page,
      pageSize: PAGE_SIZE,
      filteredTotal: list.count ?? 0,
      counts: {
        total: total.count ?? 0,
        pending: pending.count ?? 0,
        confirmed: confirmed.count ?? 0,
        completed: completed.count ?? 0,
      },
    });
  } catch {
    return reply({ error: "Unable to load consultations." }, 500);
  }
}


export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    auth.response.headers.set("Cache-Control", "private, no-store");
    return auth.response;
  }
  if (!auth.adminClient) return reply({ error: "Administration service unavailable." }, 503);

  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return reply({ error: "Cross-origin request rejected." }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "JSON request required." }, 415);
  }

  try {
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply({ error: "Invalid request." }, 400);
    }
    const fields = body as Record<string, unknown>;
    const allowed = new Set(["appointment_id", "lawyer_id", "expected_lawyer_id", "reason"]);
    if (Object.keys(fields).length !== allowed.size ||
        Object.keys(fields).some((key) => !allowed.has(key))) {
      return reply({ error: "Only lawyer assignment is enabled." }, 400);
    }
    if (!isValidUuid(fields.appointment_id) || !isValidUuid(fields.lawyer_id) ||
        (fields.expected_lawyer_id !== null && !isValidUuid(fields.expected_lawyer_id))) {
      return reply({ error: "Invalid appointment or lawyer ID." }, 400);
    }

    const reason = typeof fields.reason === "string" ? fields.reason.trim() : "";
    if (!reason || reason.length > 500 || reason.includes("\0")) {
      return reply({ error: "Enter an assignment reason of 1 to 500 characters." }, 400);
    }

    const { data, error } = await auth.adminClient.rpc("hexguard_admin_assign_consultation_chat", {
      p_admin_id: auth.user.id,
      p_appointment_id: fields.appointment_id,
      p_lawyer_id: fields.lawyer_id,
      p_expected_lawyer_id: fields.expected_lawyer_id,
      p_reason: reason,
    });

    if (error) {
      // Return only reviewed business-rule errors, never raw database details.
      const knownErrors: Record<string, number> = {
        "Administrator privileges required.": 403,
        "Enter an assignment reason of 1 to 500 characters.": 400,
        "Consultation not found.": 404,
        "Only pending consultations can be assigned.": 409,
        "Consultation changed. Refresh and try again.": 409,
        "Client account is unavailable.": 409,
        "Choose an approved and active lawyer.": 400,
        "A lawyer cannot be assigned to their own consultation.": 400,
      };
      if (error.code === "P0001" && Object.prototype.hasOwnProperty.call(knownErrors, error.message)) {
        return reply({ error: error.message }, knownErrors[error.message]);
      }
      console.error("Consultation assignment failed", error.code);
      return reply({ error: "Unable to assign lawyer. Refresh before retrying." }, 500);
    }
    if (!data || data.success !== true) {
      return reply({ error: "Assignment result unavailable. Refresh before retrying." }, 500);
    }
    return reply({ success: true, message: data.message });
  } catch {
    return reply({ error: "Unable to assign lawyer. Refresh before retrying." }, 500);
  }
}
