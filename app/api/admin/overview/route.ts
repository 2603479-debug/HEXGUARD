import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  requireAdmin,
} from "@/lib/admin-auth";
import { isServiceRoleConfigured } from "@/lib/supabase-admin";
import type {
  AdminCaseRecord,
  AdminReportRecord,
  AuditLogRecord,
  CaseStatus,
  OverviewStats,
  PriorityLevel,
} from "@/lib/admin-types";

function normalizeCaseStatus(raw: string | null | undefined): CaseStatus {
  const val = (raw || "pending").toLowerCase().replace(/\s+/g, "_");
  if (val === "under_review") return "under_review";
  if (val === "in_progress") return "in_progress";
  if (val === "resolved" || val === "completed") return "resolved";
  if (val === "rejected") return "rejected";
  if (val === "closed") return "closed";
  return "pending";
}

function normalizePriority(raw: string | null | undefined): PriorityLevel {
  const val = (raw || "medium").toLowerCase();
  if (val === "low" || val === "high" || val === "critical") return val;
  return "medium";
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient } = auth;
  const serviceRoleConfigured = isServiceRoleConfigured();

  const migrationsApplied = {
    adminCases: false,
    auditLogs: false,
    announcements: false,
    extendedProfiles: false,
    extendedReports: false,
  };

  try {
    // 1. Lawyers
    const { data: lawyersData } = await db
      .from("lawyers")
      .select("id, full_name, specialization, verification_status, created_at");
    const lawyers = lawyersData ?? [];
    const lawyerMap = new Map(
      lawyers.map((l) => [l.id as string, l.full_name as string])
    );

    const pendingLawyerRequests = lawyers.filter(
      (l) => (l.verification_status || "pending").toLowerCase() === "pending"
    ).length;

    // 2. Profiles & auth users
    const { data: profilesBasic } = await db
      .from("profiles")
      .select("id, full_name, role");

    let suspendedAccounts = 0;
    let blockedAccounts = 0;
    const { data: profilesExt, error: profilesExtError } = await db
      .from("profiles")
      .select("id, account_status");

    if (!profilesExtError) {
      migrationsApplied.extendedProfiles = true;
      for (const p of profilesExt ?? []) {
        if (p.account_status === "suspended") suspendedAccounts++;
        if (p.account_status === "blocked") blockedAccounts++;
      }
    }

    let totalUsers = (profilesBasic ?? []).length;
    const profileMap = new Map(
      (profilesBasic ?? []).map((p) => [
        p.id as string,
        { full_name: p.full_name as string | null, role: p.role as string | null },
      ])
    );

    const emailMap = new Map<string, string>();
    if (adminClient) {
      const { data: authUsersRes } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (authUsersRes?.users) {
        totalUsers = Math.max(totalUsers, authUsersRes.users.length);
        for (const u of authUsersRes.users) {
          if (u.email) emailMap.set(u.id, u.email);
        }
      }
    }

    // 3. Reports (try extended columns first, fallback gracefully)
    let rawReports: Array<Record<string, unknown>> = [];
    const extReportsRes = await db
      .from("cyber_reports")
      .select(
        "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, updated_at, assigned_lawyer_id, severity, priority, admin_notes, is_flagged, flag_reason, is_duplicate, is_archived, archived_at, reviewed_at, legal_hold, evidence_urls"
      )
      .order("created_at", { ascending: false });

    if (!extReportsRes.error) {
      migrationsApplied.extendedReports = true;
      rawReports = (extReportsRes.data ?? []) as Array<Record<string, unknown>>;
    } else if (isMissingRelationOrColumnError(extReportsRes.error)) {
      const basicReportsRes = await db
        .from("cyber_reports")
        .select(
          "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, assigned_lawyer_id"
        )
        .order("created_at", { ascending: false });
      rawReports = (basicReportsRes.data ?? []) as Array<Record<string, unknown>>;
    }

    const mappedReports: AdminReportRecord[] = rawReports.map((r) => {
      const uid = String(r.user_id ?? "");
      const lid = r.assigned_lawyer_id ? String(r.assigned_lawyer_id) : null;
      return {
        id: String(r.id),
        user_id: uid,
        complainant_name: profileMap.get(uid)?.full_name ?? null,
        complainant_email: emailMap.get(uid) ?? null,
        incident_type: String(r.incident_type ?? "Uncategorized"),
        description: String(r.description ?? ""),
        incident_date: r.incident_date ? String(r.incident_date) : null,
        platform: r.platform ? String(r.platform) : null,
        internal_status: r.internal_status ? String(r.internal_status) : "submitted",
        severity: normalizePriority(r.severity as string | undefined),
        priority: normalizePriority(r.priority as string | undefined),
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
        converted_case_id: null,
      };
    });

    // 4. Formal Cases (admin_cases table if migrated, otherwise derive from cyber_reports)
    let allCases: AdminCaseRecord[] = [];
    const casesRes = await db
      .from("admin_cases")
      .select(
        "id, case_number, source_report_id, user_id, assigned_lawyer_id, title, category, description, platform, incident_date, priority, status, confidential_notes, evidence_urls, legal_hold, is_archived, archived_at, deleted_at, created_at, updated_at"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (!casesRes.error) {
      migrationsApplied.adminCases = true;
      allCases = (casesRes.data ?? []).map((c) => {
        const uid = c.user_id ? String(c.user_id) : null;
        const lid = c.assigned_lawyer_id ? String(c.assigned_lawyer_id) : null;
        return {
          id: String(c.id),
          case_number: c.case_number ? String(c.case_number) : null,
          source_report_id: c.source_report_id ? String(c.source_report_id) : null,
          user_id: uid,
          complainant_name: uid ? profileMap.get(uid)?.full_name ?? null : null,
          complainant_email: uid ? emailMap.get(uid) ?? null : null,
          assigned_lawyer_id: lid,
          assigned_lawyer_name: lid ? lawyerMap.get(lid) ?? null : null,
          assigned_lawyer_specialization: null,
          title: String(c.title ?? "Case"),
          category: String(c.category ?? "General"),
          description: String(c.description ?? ""),
          platform: c.platform ? String(c.platform) : null,
          incident_date: c.incident_date ? String(c.incident_date) : null,
          priority: normalizePriority(c.priority as string | undefined),
          status: normalizeCaseStatus(c.status as string | undefined),
          confidential_notes: c.confidential_notes ? String(c.confidential_notes) : null,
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
    } else {
      allCases = mappedReports.map((r) => ({
        id: r.id,
        case_number: `RPT-${r.id.slice(0, 6).toUpperCase()}`,
        source_report_id: r.id,
        user_id: r.user_id,
        complainant_name: r.complainant_name,
        complainant_email: r.complainant_email,
        assigned_lawyer_id: r.assigned_lawyer_id,
        assigned_lawyer_name: r.assigned_lawyer_name,
        assigned_lawyer_specialization: null,
        title: r.incident_type,
        category: r.incident_type,
        description: r.description,
        platform: r.platform,
        incident_date: r.incident_date,
        priority: r.priority,
        status: normalizeCaseStatus(r.internal_status),
        confidential_notes: r.admin_notes,
        evidence_urls: r.evidence_urls,
        legal_hold: r.legal_hold,
        is_archived: r.is_archived,
        archived_at: r.archived_at,
        deleted_at: null,
        created_at: r.created_at,
        updated_at: r.updated_at,
        source: "cyber_reports",
      }));
    }

    // 5. Audit Logs & Announcements existence check
    let recentAuditLogs: AuditLogRecord[] = [];
    const auditRes = await db
      .from("admin_audit_logs")
      .select(
        "id, admin_id, admin_email, action, entity_type, entity_id, previous_values, new_values, reason, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(10);

    if (!auditRes.error) {
      migrationsApplied.auditLogs = true;
      recentAuditLogs = (auditRes.data ?? []) as AuditLogRecord[];
    }

    const annCheck = await db.from("announcements").select("id").limit(1);
    if (!annCheck.error) migrationsApplied.announcements = true;

    // 6. Status counts & chart datasets (100% real data!)
    const statusBuckets: Record<CaseStatus, number> = {
      pending: 0,
      under_review: 0,
      in_progress: 0,
      resolved: 0,
      rejected: 0,
      closed: 0,
    };

    for (const c of allCases) {
      statusBuckets[c.status] = (statusBuckets[c.status] ?? 0) + 1;
    }

    const pendingCases = statusBuckets.pending;
    const activeCases = statusBuckets.under_review + statusBuckets.in_progress;
    const resolvedCases = statusBuckets.resolved + statusBuckets.closed;

    const categoryMap = new Map<string, number>();
    for (const r of mappedReports) {
      categoryMap.set(
        r.incident_type,
        (categoryMap.get(r.incident_type) ?? 0) + 1
      );
    }
    const reportsByCategory = Array.from(categoryMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // 7-day trend using real created_at timestamps
    const trendDays: Array<{ label: string; iso: string; reports: number; cases: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      trendDays.push({
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        iso: d.toISOString().slice(0, 10),
        reports: 0,
        cases: 0,
      });
    }

    for (const r of mappedReports) {
      const day = r.created_at?.slice(0, 10);
      const slot = trendDays.find((t) => t.iso === day);
      if (slot) slot.reports++;
    }
    for (const c of allCases) {
      const day = c.created_at?.slice(0, 10);
      const slot = trendDays.find((t) => t.iso === day);
      if (slot) slot.cases++;
    }

    const stats: OverviewStats = {
      totalUsers,
      totalLawyers: lawyers.length,
      activeCases,
      pendingCases,
      resolvedCases,
      totalReports: mappedReports.length,
      suspendedAccounts,
      blockedAccounts,
      pendingLawyerRequests,
      flaggedReports: mappedReports.filter((r) => r.is_flagged).length,
      serviceRoleConfigured,
      migrationsApplied,
      casesByStatus: [
        { label: "Pending", count: statusBuckets.pending, color: "#FBBF24" },
        { label: "Under Review", count: statusBuckets.under_review, color: "#FB923C" },
        { label: "In Progress", count: statusBuckets.in_progress, color: "#F43F5E" },
        { label: "Resolved", count: statusBuckets.resolved, color: "#34D399" },
        { label: "Rejected", count: statusBuckets.rejected, color: "#94A3B8" },
        { label: "Closed", count: statusBuckets.closed, color: "#A855F7" },
      ],
      reportsByCategory,
      activityTrend: trendDays.map(({ label, reports, cases }) => ({
        label,
        reports,
        cases,
      })),
      recentReports: mappedReports.slice(0, 6),
      recentCases: allCases.slice(0, 6),
      recentAuditLogs,
    };

    return NextResponse.json(stats);
  } catch (err) {
    console.error("Admin overview error:", err);
    return NextResponse.json(
      { error: "Failed to load administration overview." },
      { status: 500 }
    );
  }
}
