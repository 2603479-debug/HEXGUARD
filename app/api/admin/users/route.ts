import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";
import type {
  AccountStatus,
  AdminUserRecord,
  AppRole,
} from "@/lib/admin-types";

const ALLOWED_STATUSES: AccountStatus[] = [
  "active",
  "suspended",
  "blocked",
  "soft_deleted",
];

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient, user: currentAdmin } = auth;
  const { searchParams } = new URL(request.url);
  const search = sanitizeText(searchParams.get("search") || "", 120).toLowerCase();
  const roleFilter = sanitizeText(searchParams.get("role") || "all", 30);
  const statusFilter = sanitizeText(searchParams.get("status") || "all", 30);
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(5, parseInt(searchParams.get("pageSize") || "12", 10) || 12)
  );

  try {
    // Load profiles (extended if migrated)
    let profileRows: Array<Record<string, unknown>> = [];
    const extRes = await db
      .from("profiles")
      .select(
        "id, full_name, role, email, phone, account_status, suspended_reason, suspended_at, deleted_at, updated_at"
      );

    if (!extRes.error) {
      profileRows = (extRes.data ?? []) as Array<Record<string, unknown>>;
    } else if (isMissingRelationOrColumnError(extRes.error)) {
      const basicRes = await db.from("profiles").select("id, full_name, role");
      profileRows = (basicRes.data ?? []) as Array<Record<string, unknown>>;
    }

    const profileMap = new Map(
      profileRows.map((p) => [String(p.id), p])
    );

    // Load report & case counts
    const { data: reportsData } = await db
      .from("cyber_reports")
      .select("id, user_id");
    const reportCounts = new Map<string, number>();
    for (const r of reportsData ?? []) {
      const uid = String(r.user_id);
      reportCounts.set(uid, (reportCounts.get(uid) ?? 0) + 1);
    }

    const caseCounts = new Map<string, number>();
    const casesRes = await db.from("admin_cases").select("id, user_id").is("deleted_at", null);
    if (!casesRes.error) {
      for (const c of casesRes.data ?? []) {
        if (c.user_id) {
          const uid = String(c.user_id);
          caseCounts.set(uid, (caseCounts.get(uid) ?? 0) + 1);
        }
      }
    }

    // Merge auth users (if service role key is configured) with profiles
    const mergedMap = new Map<string, AdminUserRecord>();

    if (adminClient) {
      const { data: authList, error: authErr } =
        await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (!authErr && authList?.users) {
        for (const u of authList.users) {
          const p = profileMap.get(u.id);
          const roleFromApp =
            u.app_metadata?.role === "admin"
              ? "admin"
              : p?.role === "lawyer"
                ? "lawyer"
                : "client";
          const isBanned =
            Boolean(u.banned_until) &&
            new Date(u.banned_until as string).getTime() > Date.now();
          const rawStatus = (p?.account_status as AccountStatus) || "blocked";
          const effectiveStatus: AccountStatus =
            rawStatus === "soft_deleted"
              ? "soft_deleted"
              : rawStatus === "blocked" || isBanned
                ? "blocked"
                : rawStatus === "suspended"
                  ? "suspended"
                  : "active";

          mergedMap.set(u.id, {
            id: u.id,
            email: u.email ?? (p?.email ? String(p.email) : null),
            full_name:
              (p?.full_name ? String(p.full_name) : null) ??
              (typeof u.user_metadata?.full_name === "string"
                ? u.user_metadata.full_name
                : null),
            phone: p?.phone ? String(p.phone) : u.phone ?? null,
            role: roleFromApp,
            account_status: effectiveStatus,
            suspended_reason: p?.suspended_reason
              ? String(p.suspended_reason)
              : null,
            suspended_at: p?.suspended_at ? String(p.suspended_at) : null,
            deleted_at: p?.deleted_at ? String(p.deleted_at) : null,
            created_at: u.created_at ?? null,
            last_sign_in_at: u.last_sign_in_at ?? null,
            email_confirmed_at: u.email_confirmed_at ?? null,
            reports_count: reportCounts.get(u.id) ?? 0,
            cases_count: caseCounts.get(u.id) ?? 0,
            is_current_admin: u.id === currentAdmin.id,
            has_auth_record: true,
          });
        }
      }
    }

    for (const p of profileRows) {
      const id = String(p.id);
      if (mergedMap.has(id)) continue;
      const roleVal: AppRole =
        p.role === "admin"
          ? "admin"
          : p.role === "lawyer"
            ? "lawyer"
            : "client";
      mergedMap.set(id, {
        id,
        email: p.email ? String(p.email) : null,
        full_name: p.full_name ? String(p.full_name) : null,
        phone: p.phone ? String(p.phone) : null,
        role: roleVal,
        account_status: ((p.account_status as AccountStatus) || "blocked"),
        suspended_reason: p.suspended_reason ? String(p.suspended_reason) : null,
        suspended_at: p.suspended_at ? String(p.suspended_at) : null,
        deleted_at: p.deleted_at ? String(p.deleted_at) : null,
        created_at: p.updated_at ? String(p.updated_at) : null,
        last_sign_in_at: null,
        email_confirmed_at: null,
        reports_count: reportCounts.get(id) ?? 0,
        cases_count: caseCounts.get(id) ?? 0,
        is_current_admin: id === currentAdmin.id,
        has_auth_record: false,
      });
    }

    let users = Array.from(mergedMap.values());

    // Filtering
    if (search) {
      users = users.filter((u) =>
        [u.full_name, u.email, u.id, u.role]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(search))
      );
    }
    if (roleFilter !== "all") {
      users = users.filter((u) => u.role === roleFilter);
    }
    if (statusFilter !== "all") {
      users = users.filter((u) => u.account_status === statusFilter);
    }
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      users = users.filter(
        (u) => !u.created_at || new Date(u.created_at).getTime() >= fromTs
      );
    }
    if (dateTo) {
      const toTs = new Date(`${dateTo}T23:59:59`).getTime();
      users = users.filter(
        (u) => !u.created_at || new Date(u.created_at).getTime() <= toTs
      );
    }

    users.sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });

    const total = users.length;
    const start = (page - 1) * pageSize;
    const paginated = users.slice(start, start + pageSize);

    return NextResponse.json({
      users: paginated,
      total,
      page,
      pageSize,
      serviceRoleConfigured: Boolean(adminClient),
    });
  } catch (err) {
    console.error("Admin users GET error:", err);
    return NextResponse.json(
      { error: "Failed to load users." },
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
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Profile edits and role changes are not part of this release.
  if (body.action !== "status" && body.action !== "bulk_status") {
    return NextResponse.json({ error: "Only account status changes are enabled." }, { status: 405 });
  }

  const rawIds = body.action === "bulk_status" ? body.userIds : [body.userId];
  if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > 100 ||
      !rawIds.every(isValidUuid)) {
    return NextResponse.json({ error: "Select 1–100 valid users." }, { status: 400 });
  }
  const targetIds = [...new Set<string>(rawIds)];
  const status = body.account_status as AccountStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid account status." }, { status: 400 });
  }
  const reason = sanitizeText(body.reason, 500) ||
    (status === "active" ? "Reactivated by administrator" : "");
  if (!reason) {
    return NextResponse.json({ error: "A reason is required." }, { status: 400 });
  }

  const { data, error } = await auth.db.rpc("hexguard_admin_set_status", {
    p_actor: auth.user.id,
    p_ids: targetIds,
    p_status: status,
    p_reason: reason,
  });
  if (error) return mutationError(error);

  return NextResponse.json({
    success: true,
    updatedCount: data,
    skippedCount: 0,
    message: status === "active"
      ? "Selected account(s) reactivated for protected database access."
      : "Account status updated. Protected database access is restricted.",
  });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  // Explicitly reject hard deletion even if an older UI sends this flag.
  if (body.permanent !== undefined && body.permanent !== false) {
    return NextResponse.json({ error: "Permanent deletion is disabled. Choose soft deletion." }, { status: 409 });
  }
  if (!isValidUuid(body.userId)) {
    return NextResponse.json({ error: "Valid user ID required." }, { status: 400 });
  }
  const reason = sanitizeText(body.reason, 500);
  if (!reason) {
    return NextResponse.json({ error: "A deletion reason is required." }, { status: 400 });
  }
  const { error } = await auth.db.rpc("hexguard_admin_set_status", {
    p_actor: auth.user.id,
    p_ids: [body.userId],
    p_status: "soft_deleted",
    p_reason: reason,
  });
  if (error) return mutationError(error);
  return NextResponse.json({
    success: true,
    message: "Account soft-deleted. Protected access restricted; legal records preserved.",
  });
}
