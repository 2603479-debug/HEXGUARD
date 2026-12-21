import { NextResponse } from "next/server";
import { isValidUuid, requireAdmin } from "@/lib/admin-auth";
import type { AdminLawyerRecord } from "@/lib/admin-types";

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

const detailKeys = [
  "user_id",
  "full_name",
  "bar_council",
  "bar_registration_number",
  "education",
  "specialization",
  "city",
  "experience_years",
  "introduction",
  "verification_docs_url",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isReviewedDetails(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).length !== detailKeys.length) {
    return false;
  }
  if (!isValidUuid(value.user_id) || typeof value.full_name !== "string") {
    return false;
  }
  return detailKeys.every((key) => {
    if (!Object.prototype.hasOwnProperty.call(value, key)) return false;
    if (key === "experience_years") {
      const years = value[key];
      return years === null || (typeof years === "number" && Number.isInteger(years));
    }
    return value[key] === null || typeof value[key] === "string";
  });
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  if (!auth.adminClient) return fail("Administrator service unavailable.", 503);

  const db = auth.adminClient;

  try {
    const [lawyerResult, reportResult] = await Promise.all([
      db
        .from("lawyers")
        .select(
          "id, user_id, full_name, specialization, city, bar_council, bar_registration_number, education, experience_years, introduction, verification_status, account_status, verification_docs_url, admin_notes, suspended_reason, created_at"
        )
        .order("created_at", { ascending: false }),
      db.from("cyber_reports").select("id, assigned_lawyer_id, internal_status"),
    ]);

    if (lawyerResult.error || reportResult.error) {
      console.error("Admin lawyers GET failed", {
        lawyers: lawyerResult.error?.code,
        reports: reportResult.error?.code,
      });
      return fail("Unable to load lawyer applications.", 500);
    }

    const assignedMap = new Map<string, number>();
    const completedMap = new Map<string, number>();
    for (const row of reportResult.data ?? []) {
      const id = row.assigned_lawyer_id;
      if (typeof id !== "string") continue;
      assignedMap.set(id, (assignedMap.get(id) ?? 0) + 1);
      const status = String(row.internal_status ?? "").toLowerCase();
      if (["resolved", "closed", "completed"].includes(status)) {
        completedMap.set(id, (completedMap.get(id) ?? 0) + 1);
      }
    }

    // Preserve nulls and empty strings exactly for the reviewed snapshot.
    const lawyers: AdminLawyerRecord[] = (lawyerResult.data ?? []).map((row) => {
      const id = String(row.id);
      return {
        id,
        user_id: stringOrNull(row.user_id),
        full_name: String(row.full_name),
        specialization: stringOrNull(row.specialization),
        city: stringOrNull(row.city),
        bar_council: stringOrNull(row.bar_council),
        bar_registration_number: stringOrNull(row.bar_registration_number),
        education: stringOrNull(row.education),
        experience_years:
          typeof row.experience_years === "number" ? row.experience_years : null,
        introduction: stringOrNull(row.introduction),
        verification_status: stringOrNull(row.verification_status),
        account_status: stringOrNull(row.account_status),
        verification_docs_url: stringOrNull(row.verification_docs_url),
        admin_notes: stringOrNull(row.admin_notes),
        suspended_reason: stringOrNull(row.suspended_reason),
        created_at: stringOrNull(row.created_at),
        assigned_cases_count: assignedMap.get(id) ?? 0,
        completed_cases_count: completedMap.get(id) ?? 0,
      };
    });

    return NextResponse.json({ lawyers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Unable to load lawyer applications.", 500);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  if (!auth.adminClient) return fail("Administrator service unavailable.", 503);

  try {
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) return fail("Invalid request.", 400);

    const allowedFields = new Set([
      "id",
      "verification_status",
      "reason",
      "reviewed_details",
    ]);
    if (Object.keys(body).some((key) => !allowedFields.has(key))) {
      return fail("Only application approval and rejection are enabled.", 400);
    }
    if (!isValidUuid(body.id)) return fail("Invalid lawyer ID.", 400);
    const decision = body.verification_status;
    if (decision !== "approved" && decision !== "rejected") {
      return fail("Choose approval or rejection.", 400);
    }
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 5 || reason.length > 500) {
      return fail("A review reason of 5 to 500 characters is required.", 400);
    }
    if (!isReviewedDetails(body.reviewed_details)) {
      return fail("Refresh and review the full application before deciding.", 400);
    }

    const { data, error } = await auth.adminClient.rpc("hexguard_admin_review_lawyer", {
      p_actor_id: auth.user.id,
      p_lawyer_id: body.id,
      p_decision: decision,
      p_reason: reason,
      p_reviewed_details: body.reviewed_details,
    });

    if (error) {
      // Expose only known, intentionally raised validation messages.
      const messages: Record<string, number> = {
        "Administrator privileges required": 403,
        "Invalid verification decision": 400,
        "A verification reason is required": 400,
        "Lawyer application not found": 404,
        "Invalid applicant account": 400,
        "Application is not eligible for review": 409,
        "Application details changed. Refresh and review again": 409,
        "Applicant profile not found": 409,
        "Applicant account is not eligible": 409,
        "Applicant authentication is not eligible": 409,
        "Required credentials are missing": 400,
      };
      const status = messages[error.message];
      if (error.code === "P0001" && typeof status === "number") {
        return fail(error.message, status);
      }
      console.error("Lawyer review RPC failed", { code: error.code });
      return fail("Unable to complete the verification decision.", 500);
    }

    if (!isRecord(data) || data.success !== true || data.verification_status !== decision) {
      return fail("The verification result could not be confirmed. Refresh the application.", 500);
    }

    return NextResponse.json({
      success: true,
      message: decision === "approved"
        ? "Lawyer application approved and account role activated."
        : "Lawyer application rejected.",
      verification_status: decision,
    });
  } catch {
    return fail("Unable to complete the verification decision.", 500);
  }
}

// No DELETE handler. Bulk reassignment, suspension, and deletion are not
// implemented by this reviewed endpoint.
