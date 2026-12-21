import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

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

    // No consultation reasons, contact details, or private case contents.
    const appointments = rows.map((row) => ({
      id: row.id,
      client_name: row.client_id ? clients.get(row.client_id) ?? null : null,
      lawyer_name: row.lawyer_id ? lawyers.get(row.lawyer_id) ?? null : null,
      appointment_date: row.appointment_date,
      status: row.status,
      created_at: row.created_at,
    }));

    return reply({
      appointments,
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
