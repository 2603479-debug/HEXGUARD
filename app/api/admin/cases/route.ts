import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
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
    } else {
      throw new Error("Unable to read formal cases.");
    }

    // The formal table may exist but be empty. Include original reports
    // that have not been converted, without resurrecting archived/deleted
    // formal cases through their source reports.
    const linkedIds = new Set<string>();
    if (!migrationRequired) {
      const { data: linked, error: linkError } = await db
        .from("admin_cases")
        .select("source_report_id")
        .not("source_report_id", "is", null);
      if (linkError) throw new Error("Unable to check linked cases.");
      for (const item of linked ?? []) {
        if (item.source_report_id) linkedIds.add(String(item.source_report_id));
      }
    }

    const { data: reports, error: reportError } = await db
      .from("cyber_reports")
      .select(
        "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, assigned_lawyer_id, priority, legal_hold, is_archived, archived_at, updated_at"
      )
      .order("created_at", { ascending: false });
    if (reportError) throw new Error("Unable to read reports.");

    cases.push(...(reports ?? [])
      .filter((r) => !linkedIds.has(String(r.id)))
      .map((r): AdminCaseRecord => {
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
            ? lawyerMap.get(lid)?.spec ?? null : null,
          title: String(r.incident_type),
          category: String(r.incident_type),
          description: String(r.description),
          platform: r.platform ? String(r.platform) : null,
          incident_date: r.incident_date ? String(r.incident_date) : null,
          priority: normalizePriority(r.priority as string | undefined),
          status: normalizeStatus(r.internal_status as string | undefined),
          confidential_notes: null,
          evidence_urls: [],
          legal_hold: Boolean(r.legal_hold),
          is_archived: Boolean(r.is_archived),
          archived_at: r.archived_at ? String(r.archived_at) : null,
          deleted_at: null,
          created_at: r.created_at ? String(r.created_at) : null,
          updated_at: r.updated_at ? String(r.updated_at) : null,
          source: "cyber_reports",
        };
      }));
    cases.sort((a, b) =>
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );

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

// Only return messages from the reviewed validation/security exceptions.
function mutationError(error: { code?: string; message?: string }) {
  const status =
    error.code === "42501" ? 403 :
    error.code === "22023" ? 400 :
    error.code === "P0002" ? 404 : 500;
  if (status === 500) console.error("Admin mutation failed:", error.code);
  return NextResponse.json(
    { error: status === 500 ? "Unable to complete the administrative action." :
      error.message || "Administrative action rejected." },
    { status }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body) || !isValidUuid(body.id)) {
    return NextResponse.json({ error: "Invalid case request." }, { status: 400 });
  }
  if (body.source !== undefined && body.source !== "admin_cases" && body.source !== "cyber_reports") {
    return NextResponse.json({ error: "Invalid case source." }, { status: 400 });
  }

  const source = body.source === "cyber_reports" ? "cyber_reports" : "admin_cases";
  const status = body.status === undefined ? null : body.status;
  if (body.status !== undefined && !ALLOWED_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid case status." }, { status: 400 });
  }
  const assign = Object.prototype.hasOwnProperty.call(body, "assigned_lawyer_id");
  if (assign && body.assigned_lawyer_id !== null && !isValidUuid(body.assigned_lawyer_id)) {
    return NextResponse.json({ error: "Invalid lawyer ID." }, { status: 400 });
  }
  if (!assign && status === null) {
    return NextResponse.json({
      error: "Only case status and lawyer assignment changes are enabled.",
    }, { status: 405 });
  }

  const { error } = await auth.db.rpc("hexguard_admin_update_case", {
    p_actor: auth.user.id,
    p_id: body.id,
    p_source: source,
    p_status: status,
    p_assign: assign,
    p_lawyer: assign ? body.assigned_lawyer_id : null,
    p_reason: sanitizeText(body.reason, 500) || "Updated from Case Management",
    p_notify: body.notify_user !== false,
  });
  if (error) return mutationError(error);
  return NextResponse.json({
    success: true,
    message: "Case status or lawyer assignment updated. Other fields were not changed.",
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ error: "Formal case creation remains disabled." }, { status: 405 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ error: "Case deletion remains disabled." }, { status: 405 });
}
