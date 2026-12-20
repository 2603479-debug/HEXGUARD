import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  logAdminAudit,
  logCaseActivity,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";
import type {
  AdminCaseRecord,
  CaseStatus,
  PriorityLevel,
} from "@/lib/admin-types";

const ALLOWED_STATUSES: CaseStatus[] = [
  "pending",
  "under_review",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
];
const ALLOWED_PRIORITIES: PriorityLevel[] = [
  "low",
  "medium",
  "high",
  "critical",
];

function normalizeStatus(raw: string | null | undefined): CaseStatus {
  const v = (raw || "pending").toLowerCase().replace(/\s+/g, "_");
  if ((ALLOWED_STATUSES as string[]).includes(v)) return v as CaseStatus;
  if (v === "completed") return "resolved";
  return "pending";
}

function normalizePriority(raw: string | null | undefined): PriorityLevel {
  const v = (raw || "medium").toLowerCase();
  if ((ALLOWED_PRIORITIES as string[]).includes(v)) return v as PriorityLevel;
  return "medium";
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient } = auth;
  const { searchParams } = new URL(request.url);
  const search = sanitizeText(searchParams.get("search") || "", 120).toLowerCase();
  const statusFilter = sanitizeText(searchParams.get("status") || "all", 30);
  const priorityFilter = sanitizeText(searchParams.get("priority") || "all", 30);
  const archivedFilter = searchParams.get("archived") || "active";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(5, parseInt(searchParams.get("pageSize") || "12", 10) || 12)
  );

  try {
    const [{ data: profiles }, { data: lawyers }] = await Promise.all([
      db.from("profiles").select("id, full_name"),
      db.from("lawyers").select("id, full_name, specialization"),
    ]);

    const profileMap = new Map(
      (profiles ?? []).map((p) => [String(p.id), p.full_name as string | null])
    );
    const lawyerMap = new Map(
      (lawyers ?? []).map((l) => [
        String(l.id),
        {
          name: l.full_name as string,
          spec: (l.specialization as string | null) ?? null,
        },
      ])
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

    let cases: AdminCaseRecord[] = [];
    let migrationRequired = false;

    const casesRes = await db
      .from("admin_cases")
      .select(
        "id, case_number, source_report_id, user_id, assigned_lawyer_id, title, category, description, platform, incident_date, priority, status, confidential_notes, evidence_urls, legal_hold, is_archived, archived_at, deleted_at, created_at, updated_at"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (!casesRes.error) {
      cases = (casesRes.data ?? []).map((c) => {
        const uid = c.user_id ? String(c.user_id) : null;
        const lid = c.assigned_lawyer_id ? String(c.assigned_lawyer_id) : null;
        return {
          id: String(c.id),
          case_number: c.case_number ? String(c.case_number) : null,
          source_report_id: c.source_report_id ? String(c.source_report_id) : null,
          user_id: uid,
          complainant_name: uid ? profileMap.get(uid) ?? null : null,
          complainant_email: uid ? emailMap.get(uid) ?? null : null,
          assigned_lawyer_id: lid,
          assigned_lawyer_name: lid ? lawyerMap.get(lid)?.name ?? null : null,
          assigned_lawyer_specialization: lid
            ? lawyerMap.get(lid)?.spec ?? null
            : null,
          title: String(c.title),
          category: String(c.category),
          description: String(c.description),
          platform: c.platform ? String(c.platform) : null,
          incident_date: c.incident_date ? String(c.incident_date) : null,
          priority: normalizePriority(c.priority as string | undefined),
          status: normalizeStatus(c.status as string | undefined),
          confidential_notes: c.confidential_notes
            ? String(c.confidential_notes)
            : null,
          evidence_urls: Array.isArray(c.evidence_urls)
            ? (c.evidence_urls as string[])
            : [],
          legal_hold: Boolean(c.legal_hold),
          is_archived: Boolean(c.is_archived),
          archived_at: c.archived_at ? String(c.archived_at) : null,
          deleted_at: null,
          created_at: c.created_at ? String(c.created_at) : null,
          updated_at: c.updated_at ? String(c.updated_at) : null,
          source: "admin_cases",
        };
      });
    } else if (isMissingRelationOrColumnError(casesRes.error)) {
      migrationRequired = true;
      const { data: reports } = await db
        .from("cyber_reports")
        .select(
          "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, assigned_lawyer_id"
        )
        .order("created_at", { ascending: false });

      cases = (reports ?? []).map((r) => {
        const uid = String(r.user_id);
        const lid = r.assigned_lawyer_id ? String(r.assigned_lawyer_id) : null;
        return {
          id: String(r.id),
          case_number: `RPT-${String(r.id).slice(0, 6).toUpperCase()}`,
          source_report_id: String(r.id),
          user_id: uid,
          complainant_name: profileMap.get(uid) ?? null,
          complainant_email: emailMap.get(uid) ?? null,
          assigned_lawyer_id: lid,
          assigned_lawyer_name: lid ? lawyerMap.get(lid)?.name ?? null : null,
          assigned_lawyer_specialization: lid
            ? lawyerMap.get(lid)?.spec ?? null
            : null,
          title: String(r.incident_type),
          category: String(r.incident_type),
          description: String(r.description),
          platform: r.platform ? String(r.platform) : null,
          incident_date: r.incident_date ? String(r.incident_date) : null,
          priority: "medium",
          status: normalizeStatus(r.internal_status as string | undefined),
          confidential_notes: null,
          evidence_urls: [],
          legal_hold: false,
          is_archived: false,
          archived_at: null,
          deleted_at: null,
          created_at: r.created_at ? String(r.created_at) : null,
          updated_at: null,
          source: "cyber_reports",
        };
      });
    }

    if (archivedFilter === "active") {
      cases = cases.filter((c) => !c.is_archived);
    } else if (archivedFilter === "archived") {
      cases = cases.filter((c) => c.is_archived);
    }

    if (statusFilter !== "all") {
      cases = cases.filter((c) => c.status === statusFilter);
    }
    if (priorityFilter !== "all") {
      cases = cases.filter((c) => c.priority === priorityFilter);
    }
    if (search) {
      cases = cases.filter((c) =>
        [
          c.case_number,
          c.title,
          c.category,
          c.description,
          c.complainant_name,
          c.complainant_email,
          c.assigned_lawyer_name,
          c.platform,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(search))
      );
    }

    const total = cases.length;
    const start = (page - 1) * pageSize;

    return NextResponse.json({
      cases: cases.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      migrationRequired,
    });
  } catch (err) {
    console.error("Admin cases GET error:", err);
    return NextResponse.json(
      { error: "Failed to load cases." },
      { status: 500 }
    );
  }
}

/**
 * Create a formal case or convert a valid cybercrime report into a case.
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      reportId?: string;
      title?: string;
      category?: string;
      description?: string;
      priority?: PriorityLevel;
      user_id?: string;
      platform?: string;
      assigned_lawyer_id?: string;
    };

    let payload: Record<string, unknown>;
    const caseNumber = `HG-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    if (body.reportId) {
      if (!isValidUuid(body.reportId)) {
        return NextResponse.json(
          { error: "Invalid report ID." },
          { status: 400 }
        );
      }

      const { data: report, error: rErr } = await db
        .from("cyber_reports")
        .select("*")
        .eq("id", body.reportId)
        .maybeSingle();

      if (rErr || !report) {
        return NextResponse.json(
          { error: "Source report not found." },
          { status: 404 }
        );
      }

      payload = {
        case_number: caseNumber,
        source_report_id: report.id,
        user_id: report.user_id,
        assigned_lawyer_id: report.assigned_lawyer_id || null,
        title: sanitizeText(body.title || report.incident_type, 200),
        category: sanitizeText(report.incident_type, 120),
        description: sanitizeText(report.description, 10000),
        platform: report.platform || null,
        incident_date: report.incident_date || null,
        priority: normalizePriority(body.priority || (report.priority as string)),
        status: "pending",
        evidence_urls: Array.isArray(report.evidence_urls)
          ? report.evidence_urls
          : [],
        created_by: currentAdmin.id,
      };
    } else {
      const title = sanitizeText(body.title, 200);
      const category = sanitizeText(body.category, 120);
      const description = sanitizeText(body.description, 10000);
      if (!title || !category || !description) {
        return NextResponse.json(
          { error: "Title, category, and description are required." },
          { status: 400 }
        );
      }
      payload = {
        case_number: caseNumber,
        user_id: isValidUuid(body.user_id) ? body.user_id : null,
        assigned_lawyer_id: isValidUuid(body.assigned_lawyer_id)
          ? body.assigned_lawyer_id
          : null,
        title,
        category,
        description,
        platform: sanitizeText(body.platform, 120) || null,
        priority: normalizePriority(body.priority),
        status: "pending",
        created_by: currentAdmin.id,
      };
    }

    const { data: created, error } = await db
      .from("admin_cases")
      .insert(payload)
      .select()
      .single();

    if (error) {
      if (isMissingRelationOrColumnError(error)) {
        return NextResponse.json(
          {
            error:
              "Please run the HexGuard SQL migration to enable formal case creation and conversion.",
          },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logCaseActivity({
      db,
      caseId: created.id,
      reportId: body.reportId ?? null,
      actorId: currentAdmin.id,
      action: body.reportId ? "Converted from cybercrime report" : "Case created",
      newValue: { case_number: caseNumber, status: "pending" },
    });

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: body.reportId ? "report.convert_to_case" : "case.create",
      entityType: "case",
      entityId: created.id,
      newValues: { case_number: caseNumber, source_report_id: body.reportId ?? null },
      reason: body.reportId ? "Valid report converted into formal case" : "Created by administrator",
    });

    if (created.user_id) {
      await db.from("notifications").insert({
        recipient_id: created.user_id,
        title: `Case Opened: ${caseNumber}`,
        message: `Your report has been escalated to formal case ${caseNumber} and is queued for review.`,
        notification_type: "case_update",
        is_read: false,
      });
    }

    return NextResponse.json({
      success: true,
      case: created,
      message: `Case ${caseNumber} created successfully.`,
    });
  } catch (err) {
    console.error("Admin cases POST error:", err);
    return NextResponse.json(
      { error: "Failed to create case." },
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
      source?: "admin_cases" | "cyber_reports";
      status?: CaseStatus;
      priority?: PriorityLevel;
      assigned_lawyer_id?: string | null;
      confidential_notes?: string;
      legal_hold?: boolean;
      is_archived?: boolean;
      reason?: string;
      notify_user?: boolean;
    };

    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: "Invalid case ID." }, { status: 400 });
    }

    const reason = sanitizeText(body.reason || "", 500);
    const source = body.source === "cyber_reports" ? "cyber_reports" : "admin_cases";

    // Validate assigned lawyer is approved if assigning
    let assignedLawyerName: string | null = null;
    let assignedLawyerUserId: string | null = null;
    if (body.assigned_lawyer_id) {
      if (!isValidUuid(body.assigned_lawyer_id)) {
        return NextResponse.json(
          { error: "Invalid lawyer ID." },
          { status: 400 }
        );
      }
      const { data: lawyer } = await db
        .from("lawyers")
        .select("id, user_id, full_name, verification_status")
        .eq("id", body.assigned_lawyer_id)
        .maybeSingle();
      if (!lawyer || lawyer.verification_status !== "approved") {
        return NextResponse.json(
          { error: "Only approved lawyers can be assigned to cases." },
          { status: 400 }
        );
      }
      assignedLawyerName = lawyer.full_name as string;
      assignedLawyerUserId = lawyer.user_id ? String(lawyer.user_id) : null;
    }

    if (source === "cyber_reports") {
      if (body.assigned_lawyer_id) {
        // Reuse existing secure RPC for assignment
        const { error: rpcErr } = await supabase.rpc("admin_assign_case", {
          p_case_id: body.id,
          p_lawyer_id: body.assigned_lawyer_id,
        });
        if (rpcErr) {
          return NextResponse.json({ error: rpcErr.message }, { status: 400 });
        }
      }

      const updates: Record<string, unknown> = {};
      if (body.status && ALLOWED_STATUSES.includes(body.status)) {
        updates.internal_status = body.status;
      }
      if (Object.keys(updates).length > 0) {
        const { error: uErr } = await db
          .from("cyber_reports")
          .update(updates)
          .eq("id", body.id);
        if (uErr) {
          return NextResponse.json({ error: uErr.message }, { status: 400 });
        }
      }

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "case.update",
        entityType: "report",
        entityId: body.id,
        newValues: { ...updates, assigned_lawyer_id: body.assigned_lawyer_id ?? undefined },
        reason: reason || "Updated from Case Management",
      });

      return NextResponse.json({
        success: true,
        message: "Case updated successfully.",
      });
    }

    // Formal admin_cases update
    const { data: existing, error: exErr } = await db
      .from("admin_cases")
      .select("*")
      .eq("id", body.id)
      .maybeSingle();

    if (exErr || !existing) {
      return NextResponse.json({ error: "Case not found." }, { status: 404 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    const prev: Record<string, unknown> = {};

    if (body.status && ALLOWED_STATUSES.includes(body.status)) {
      prev.status = existing.status;
      updates.status = body.status;
    }
    if (body.priority && ALLOWED_PRIORITIES.includes(body.priority)) {
      prev.priority = existing.priority;
      updates.priority = body.priority;
    }
    if (body.assigned_lawyer_id !== undefined) {
      prev.assigned_lawyer_id = existing.assigned_lawyer_id;
      updates.assigned_lawyer_id = body.assigned_lawyer_id;
    }
    if (body.confidential_notes !== undefined) {
      updates.confidential_notes = sanitizeText(body.confidential_notes, 8000);
    }
    if (typeof body.legal_hold === "boolean") {
      prev.legal_hold = existing.legal_hold;
      updates.legal_hold = body.legal_hold;
    }
    if (typeof body.is_archived === "boolean") {
      prev.is_archived = existing.is_archived;
      updates.is_archived = body.is_archived;
      updates.archived_at = body.is_archived ? new Date().toISOString() : null;
    }

    const { error: uErr } = await db
      .from("admin_cases")
      .update(updates)
      .eq("id", body.id);

    if (uErr) {
      return NextResponse.json({ error: uErr.message }, { status: 400 });
    }

    // Sync status/lawyer back to source cyber_report if linked
    if (existing.source_report_id) {
      const reportSync: Record<string, unknown> = {};
      if (updates.status) reportSync.internal_status = updates.status;
      if (updates.assigned_lawyer_id !== undefined) {
        reportSync.assigned_lawyer_id = updates.assigned_lawyer_id;
      }
      if (Object.keys(reportSync).length > 0) {
        await db
          .from("cyber_reports")
          .update(reportSync)
          .eq("id", existing.source_report_id);
      }
    }

    await logCaseActivity({
      db,
      caseId: body.id,
      reportId: existing.source_report_id ?? null,
      actorId: currentAdmin.id,
      action: body.assigned_lawyer_id
        ? `Assigned to ${assignedLawyerName}`
        : body.status
          ? `Status changed to ${body.status.replace("_", " ")}`
          : typeof body.is_archived === "boolean"
            ? body.is_archived
              ? "Case archived"
              : "Case reopened"
            : "Case updated",
      previousValue: prev,
      newValue: updates,
      note: reason || null,
    });

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "case.update",
      entityType: "case",
      entityId: body.id,
      previousValues: prev,
      newValues: updates,
      reason: reason || "Case updated by administrator",
    });

    // Notify complainant on status or lawyer change
    if (body.notify_user !== false && existing.user_id && (body.status || body.assigned_lawyer_id)) {
      const parts: string[] = [];
      if (body.status) {
        parts.push(`status updated to "${body.status.replace("_", " ")}"`);
      }
      if (assignedLawyerName) {
        parts.push(`assigned to ${assignedLawyerName}`);
      }
      await db.from("notifications").insert({
        recipient_id: existing.user_id,
        title: `Case Update: ${existing.case_number || existing.title}`,
        message: `Your case has been ${parts.join(" and ")}.${reason ? ` Note: ${reason}` : ""}`,
        notification_type: "case_update",
        is_read: false,
      });
    }

    if (assignedLawyerUserId) {
      await db.from("notifications").insert({
        recipient_id: assignedLawyerUserId,
        title: `New Case Assigned: ${existing.case_number || existing.title}`,
        message: `You have been assigned to investigate case "${existing.title}".`,
        notification_type: "case_assignment",
        is_read: false,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Case updated successfully.",
    });
  } catch (err) {
    console.error("Admin cases PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update case." },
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
      return NextResponse.json({ error: "Invalid case ID." }, { status: 400 });
    }
    const reason = sanitizeText(body.reason || "", 500);
    if (!reason) {
      return NextResponse.json(
        { error: "A deletion reason is required." },
        { status: 400 }
      );
    }

    const { data: existing } = await db
      .from("admin_cases")
      .select("id, legal_hold, case_number")
      .eq("id", body.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Case not found." }, { status: 404 });
    }
    if (existing.legal_hold) {
      return NextResponse.json(
        {
          error:
            "This case is under legal hold and cannot be deleted until the hold is released.",
        },
        { status: 409 }
      );
    }

    // Soft-delete per retention rules
    const { error } = await db
      .from("admin_cases")
      .update({ deleted_at: new Date().toISOString(), is_archived: true })
      .eq("id", body.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "case.soft_delete",
      entityType: "case",
      entityId: body.id,
      previousValues: { case_number: existing.case_number },
      reason,
    });

    return NextResponse.json({
      success: true,
      message: "Case archived and removed from active queue.",
    });
  } catch (err) {
    console.error("Admin cases DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete case." },
      { status: 500 }
    );
  }
}
