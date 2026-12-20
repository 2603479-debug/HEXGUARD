import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  logAdminAudit,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";
import type { AdminReportRecord, PriorityLevel } from "@/lib/admin-types";

function normalizeSeverity(val: unknown): PriorityLevel {
  const s = String(val || "medium").toLowerCase();
  if (s === "low" || s === "high" || s === "critical") return s;
  return "medium";
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient } = auth;
  const { searchParams } = new URL(request.url);
  const search = sanitizeText(searchParams.get("search") || "", 120).toLowerCase();
  const category = sanitizeText(searchParams.get("category") || "all", 100);
  const status = sanitizeText(searchParams.get("status") || "all", 40);
  const severity = sanitizeText(searchParams.get("severity") || "all", 20);
  const archived = searchParams.get("archived") || "active";
  const flaggedOnly = searchParams.get("flagged") === "true";
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(5, parseInt(searchParams.get("pageSize") || "12", 10) || 12)
  );

  try {
    const [{ data: profiles }, { data: lawyers }] = await Promise.all([
      db.from("profiles").select("id, full_name"),
      db.from("lawyers").select("id, full_name"),
    ]);
    const profileMap = new Map(
      (profiles ?? []).map((p) => [String(p.id), p.full_name as string | null])
    );
    const lawyerMap = new Map(
      (lawyers ?? []).map((l) => [String(l.id), l.full_name as string])
    );

    const emailMap = new Map<string, string>();
    if (adminClient) {
      const { data: authUsers } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      for (const u of authUsers?.users ?? []) {
        if (u.email) emailMap.set(u.id, u.email);
      }
    }

    const convertedMap = new Map<string, string>();
    const casesRes = await db
      .from("admin_cases")
      .select("id, source_report_id")
      .not("source_report_id", "is", null)
      .is("deleted_at", null);
    if (!casesRes.error) {
      for (const c of casesRes.data ?? []) {
        if (c.source_report_id) {
          convertedMap.set(String(c.source_report_id), String(c.id));
        }
      }
    }

    let rawReports: Array<Record<string, unknown>> = [];
    let extendedAvailable = true;

    const extRes = await db
      .from("cyber_reports")
      .select(
        "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, updated_at, assigned_lawyer_id, severity, priority, admin_notes, is_flagged, flag_reason, is_duplicate, is_archived, archived_at, reviewed_at, legal_hold, evidence_urls"
      )
      .order("created_at", { ascending: false });

    if (!extRes.error) {
      rawReports = (extRes.data ?? []) as Array<Record<string, unknown>>;
    } else if (isMissingRelationOrColumnError(extRes.error)) {
      extendedAvailable = false;
      const basicRes = await db
        .from("cyber_reports")
        .select(
          "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, assigned_lawyer_id"
        )
        .order("created_at", { ascending: false });
      rawReports = (basicRes.data ?? []) as Array<Record<string, unknown>>;
    }

    let reports: AdminReportRecord[] = rawReports.map((r) => {
      const uid = String(r.user_id ?? "");
      const lid = r.assigned_lawyer_id ? String(r.assigned_lawyer_id) : null;
      const id = String(r.id);
      return {
        id,
        user_id: uid,
        complainant_name: profileMap.get(uid) ?? null,
        complainant_email: emailMap.get(uid) ?? null,
        incident_type: String(r.incident_type ?? "Other"),
        description: String(r.description ?? ""),
        incident_date: r.incident_date ? String(r.incident_date) : null,
        platform: r.platform ? String(r.platform) : null,
        internal_status: r.internal_status ? String(r.internal_status) : "submitted",
        severity: normalizeSeverity(r.severity),
        priority: normalizeSeverity(r.priority),
        admin_notes: r.admin_notes ? String(r.admin_notes) : null,
        is_flagged: Boolean(r.is_flagged),
        flag_reason: r.flag_reason ? String(r.flag_reason) : null,
        is_duplicate: Boolean(r.is_duplicate),
        is_archived: Boolean(r.is_archived),
        archived_at: r.archived_at ? String(r.archived_at) : null,
        reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
        legal_hold: Boolean(r.legal_hold),
        evidence_urls: Array.isArray(r.evidence_urls)
          ? (r.evidence_urls as string[])
          : [],
        assigned_lawyer_id: lid,
        assigned_lawyer_name: lid ? lawyerMap.get(lid) ?? null : null,
        created_at: r.created_at ? String(r.created_at) : null,
        updated_at: r.updated_at ? String(r.updated_at) : null,
        converted_case_id: convertedMap.get(id) ?? null,
      };
    });

    const categories = Array.from(
      new Set(reports.map((r) => r.incident_type))
    ).sort();

    if (archived === "active") reports = reports.filter((r) => !r.is_archived);
    if (archived === "archived") reports = reports.filter((r) => r.is_archived);
    if (flaggedOnly) reports = reports.filter((r) => r.is_flagged || r.is_duplicate);
    if (category !== "all") reports = reports.filter((r) => r.incident_type === category);
    if (status !== "all") {
      reports = reports.filter(
        (r) => (r.internal_status || "submitted").toLowerCase() === status.toLowerCase()
      );
    }
    if (severity !== "all") reports = reports.filter((r) => r.severity === severity);
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      reports = reports.filter(
        (r) => r.created_at && new Date(r.created_at).getTime() >= fromTs
      );
    }
    if (dateTo) {
      const toTs = new Date(`${dateTo}T23:59:59`).getTime();
      reports = reports.filter(
        (r) => r.created_at && new Date(r.created_at).getTime() <= toTs
      );
    }
    if (search) {
      reports = reports.filter((r) =>
        [
          r.id,
          r.incident_type,
          r.description,
          r.platform,
          r.complainant_name,
          r.complainant_email,
          r.assigned_lawyer_name,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(search))
      );
    }

    const total = reports.length;
    const start = (page - 1) * pageSize;

    return NextResponse.json({
      reports: reports.slice(start, start + pageSize),
      categories,
      total,
      page,
      pageSize,
      extendedAvailable,
    });
  } catch (err) {
    console.error("Admin reports GET error:", err);
    return NextResponse.json(
      { error: "Failed to load reports." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, supabase, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      internal_status?: string;
      severity?: PriorityLevel;
      admin_notes?: string;
      is_flagged?: boolean;
      flag_reason?: string;
      is_duplicate?: boolean;
      is_archived?: boolean;
      mark_reviewed?: boolean;
      legal_hold?: boolean;
      assigned_lawyer_id?: string;
      reason?: string;
    };

    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
    }

    const reason = sanitizeText(body.reason || "", 500);

    // Handle lawyer assignment via existing secure RPC
    if (body.assigned_lawyer_id && isValidUuid(body.assigned_lawyer_id)) {
      const { error: rpcErr } = await supabase.rpc("admin_assign_case", {
        p_case_id: body.id,
        p_lawyer_id: body.assigned_lawyer_id,
      });
      if (rpcErr) {
        return NextResponse.json({ error: rpcErr.message }, { status: 400 });
      }
    }

    const { data: existing } = await db
      .from("cyber_reports")
      .select("id, user_id, incident_type, internal_status")
      .eq("id", body.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};
    if (body.internal_status) {
      updates.internal_status = sanitizeText(body.internal_status, 40);
    }
    if (body.severity) updates.severity = normalizeSeverity(body.severity);
    if (body.admin_notes !== undefined) {
      updates.admin_notes = sanitizeText(body.admin_notes, 5000);
    }
    if (typeof body.is_flagged === "boolean") {
      updates.is_flagged = body.is_flagged;
      updates.flag_reason = body.is_flagged
        ? sanitizeText(body.flag_reason || reason, 500)
        : null;
    }
    if (typeof body.is_duplicate === "boolean") {
      updates.is_duplicate = body.is_duplicate;
    }
    if (typeof body.is_archived === "boolean") {
      updates.is_archived = body.is_archived;
      updates.archived_at = body.is_archived ? new Date().toISOString() : null;
    }
    if (typeof body.legal_hold === "boolean") {
      updates.legal_hold = body.legal_hold;
    }
    if (body.mark_reviewed) {
      updates.reviewed_at = new Date().toISOString();
      updates.reviewed_by = currentAdmin.id;
      if (!updates.internal_status) updates.internal_status = "under_review";
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await db
        .from("cyber_reports")
        .update(updates)
        .eq("id", body.id);

      if (error) {
        if (isMissingRelationOrColumnError(error)) {
          // Fallback to updating only internal_status if migration isn't applied yet
          if (updates.internal_status) {
            const retry = await db
              .from("cyber_reports")
              .update({ internal_status: updates.internal_status })
              .eq("id", body.id);
            if (retry.error) {
              return NextResponse.json(
                { error: retry.error.message },
                { status: 400 }
              );
            }
          } else {
            return NextResponse.json(
              {
                error:
                  "Extended report fields require running the SQL migration.",
              },
              { status: 503 }
            );
          }
        } else {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
      }
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: body.is_flagged
        ? "report.flag"
        : body.is_archived
          ? "report.archive"
          : body.mark_reviewed
            ? "report.review"
            : "report.update",
      entityType: "report",
      entityId: body.id,
      previousValues: { internal_status: existing.internal_status },
      newValues: updates,
      reason: reason || "Updated by administrator",
    });

    if (existing.user_id && body.internal_status && body.internal_status !== existing.internal_status) {
      await db.from("notifications").insert({
        recipient_id: existing.user_id,
        title: `Report Update: ${existing.incident_type}`,
        message: `Your cybercrime report status has been updated to "${body.internal_status.replace("_", " ")}".${reason ? ` Note: ${reason}` : ""}`,
        notification_type: "report_update",
        is_read: false,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Report updated successfully.",
    });
  } catch (err) {
    console.error("Admin reports PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update report." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      reason?: string;
    };

    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
    }
    const reason = sanitizeText(body.reason || "", 500);
    if (!reason) {
      return NextResponse.json(
        { error: "A deletion reason is required." },
        { status: 400 }
      );
    }

    // Check legal hold before deleting
    const holdCheck = await db
      .from("cyber_reports")
      .select("id, legal_hold, incident_type")
      .eq("id", body.id)
      .maybeSingle();

    if (holdCheck.data?.legal_hold) {
      return NextResponse.json(
        {
          error:
            "This report is protected under a legal hold and cannot be deleted.",
        },
        { status: 409 }
      );
    }

    const { error } = await db
      .from("cyber_reports")
      .delete()
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "report.delete",
      entityType: "report",
      entityId: body.id,
      previousValues: holdCheck.data
        ? { incident_type: holdCheck.data.incident_type }
        : null,
      reason,
    });

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully.",
    });
  } catch (err) {
    console.error("Admin reports DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete report." },
      { status: 500 }
    );
  }
}
