import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  logAdminAudit,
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
const ALLOWED_ROLES: AppRole[] = ["client", "lawyer", "admin"];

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
          const rawStatus = (p?.account_status as AccountStatus) || "active";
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
        account_status: ((p.account_status as AccountStatus) || "active"),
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

async function countActiveAdmins(
  adminClient: NonNullable<ReturnType<typeof Object>> | null,
  db: { from: (t: string) => unknown },
  currentUserId: string
): Promise<number> {
  if (adminClient && "auth" in adminClient) {
    const client = adminClient as import("@supabase/supabase-js").SupabaseClient;
    const { data } = await client.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (data?.users) {
      return data.users.filter(
        (u) =>
          u.app_metadata?.role === "admin" &&
          (!u.banned_until || new Date(u.banned_until).getTime() <= Date.now())
      ).length;
    }
  }
  void db;
  void currentUserId;
  return 1;
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      userIds?: string[];
      action?: "edit" | "status" | "role" | "bulk_status";
      full_name?: string;
      phone?: string;
      account_status?: AccountStatus;
      role?: AppRole;
      reason?: string;
    };

    const reason = sanitizeText(body.reason || "", 500);
    const targetIds = body.userIds?.length
      ? body.userIds.filter(isValidUuid)
      : isValidUuid(body.userId)
        ? [body.userId]
        : [];

    if (targetIds.length === 0) {
      return NextResponse.json(
        { error: "Valid user ID(s) are required." },
        { status: 400 }
      );
    }

    if (body.action === "edit") {
      const userId = targetIds[0];
      const fullName = sanitizeText(body.full_name, 140);
      const phone = sanitizeText(body.phone, 40);

      if (!fullName) {
        return NextResponse.json(
          { error: "Full name cannot be empty." },
          { status: 400 }
        );
      }

      const { error } = await db
        .from("profiles")
        .update({ full_name: fullName, phone: phone || null })
        .eq("id", userId);

      if (error) {
        // Fallback if phone column isn't migrated yet
        const retry = await db
          .from("profiles")
          .update({ full_name: fullName })
          .eq("id", userId);
        if (retry.error) {
          return NextResponse.json(
            { error: retry.error.message },
            { status: 400 }
          );
        }
      }

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "user.edit_profile",
        entityType: "user",
        entityId: userId,
        newValues: { full_name: fullName, phone: phone || null },
        reason: reason || "Profile updated by administrator",
      });

      return NextResponse.json({
        success: true,
        message: "User profile updated.",
      });
    }

    if (body.action === "role") {
      const userId = targetIds[0];
      const newRole = body.role;
      if (!newRole || !ALLOWED_ROLES.includes(newRole)) {
        return NextResponse.json(
          { error: "Invalid role specified." },
          { status: 400 }
        );
      }
      if (!reason) {
        return NextResponse.json(
          { error: "A reason is required for role changes." },
          { status: 400 }
        );
      }
      if (!adminClient) {
        return NextResponse.json(
          {
            error:
              "SUPABASE_SERVICE_ROLE_KEY must be configured on the server to securely change user roles.",
          },
          { status: 503 }
        );
      }

      const { data: targetUserRes, error: fetchErr } =
        await adminClient.auth.admin.getUserById(userId);
      if (fetchErr || !targetUserRes?.user) {
        return NextResponse.json({ error: "User not found." }, { status: 404 });
      }

      const previousRole =
        targetUserRes.user.app_metadata?.role === "admin"
          ? "admin"
          : "client";

      // Protect self and last active admin
      if (userId === currentAdmin.id && newRole !== "admin") {
        return NextResponse.json(
          { error: "You cannot revoke your own administrator role." },
          { status: 400 }
        );
      }
      if (previousRole === "admin" && newRole !== "admin") {
        const activeAdmins = await countActiveAdmins(
          adminClient,
          db,
          currentAdmin.id
        );
        if (activeAdmins <= 1) {
          return NextResponse.json(
            {
              error:
                "Cannot demote the last active administrator account.",
            },
            { status: 400 }
          );
        }
      }

      const { error: metaErr } = await adminClient.auth.admin.updateUserById(
        userId,
        {
          app_metadata: {
            ...(targetUserRes.user.app_metadata || {}),
            role: newRole,
          },
        }
      );
      if (metaErr) {
        return NextResponse.json({ error: metaErr.message }, { status: 400 });
      }

      await db.from("profiles").update({ role: newRole }).eq("id", userId);

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "user.role_change",
        entityType: "user",
        entityId: userId,
        previousValues: { role: previousRole },
        newValues: { role: newRole },
        reason,
      });

      return NextResponse.json({
        success: true,
        message: `Role securely updated to ${newRole}.`,
      });
    }

    if (body.action === "status" || body.action === "bulk_status") {
      const nextStatus = body.account_status;
      if (!nextStatus || !ALLOWED_STATUSES.includes(nextStatus)) {
        return NextResponse.json(
          { error: "Invalid account status." },
          { status: 400 }
        );
      }

      if (
        (nextStatus === "suspended" ||
          nextStatus === "blocked" ||
          nextStatus === "soft_deleted") &&
        !reason
      ) {
        return NextResponse.json(
          { error: "A reason is required for this status change." },
          { status: 400 }
        );
      }

      const updated: string[] = [];
      const skipped: string[] = [];

      for (const uid of targetIds) {
        if (uid === currentAdmin.id && nextStatus !== "active") {
          skipped.push(uid);
          continue;
        }

        const profileUpdate: Record<string, unknown> = {
          account_status: nextStatus,
          suspended_reason: nextStatus === "active" ? null : reason,
          suspended_at:
            nextStatus === "suspended" || nextStatus === "blocked"
              ? new Date().toISOString()
              : null,
          deleted_at:
            nextStatus === "soft_deleted" ? new Date().toISOString() : null,
        };

        const { error: pErr } = await db
          .from("profiles")
          .update(profileUpdate)
          .eq("id", uid);

        if (pErr && isMissingRelationOrColumnError(pErr)) {
          return NextResponse.json(
            {
              error:
                "Extended profile status columns are missing. Please run the SQL migration first.",
            },
            { status: 503 }
          );
        }

        if (adminClient) {
          await adminClient.auth.admin.updateUserById(uid, {
            ban_duration:
              nextStatus === "blocked" || nextStatus === "soft_deleted"
                ? "87600h"
                : nextStatus === "suspended"
                  ? "720h"
                  : "none",
          });
        }

        updated.push(uid);
        await logAdminAudit({
          db,
          admin: currentAdmin,
          request,
          action: `user.status.${nextStatus}`,
          entityType: "user",
          entityId: uid,
          newValues: { account_status: nextStatus },
          reason: reason || "Reactivated by administrator",
        });
      }

      return NextResponse.json({
        success: true,
        updatedCount: updated.length,
        skippedCount: skipped.length,
        message:
          skipped.length > 0
            ? `Updated ${updated.length} user(s). Protected administrator account(s) were skipped.`
            : `Updated ${updated.length} user account(s) to ${nextStatus.replace("_", " ")}.`,
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("Admin users PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update user account." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      permanent?: boolean;
      confirmationText?: string;
      reason?: string;
    };

    const userId = body.userId;
    const reason = sanitizeText(body.reason || "", 500);
    const permanent = Boolean(body.permanent);

    if (!isValidUuid(userId)) {
      return NextResponse.json(
        { error: "Valid user ID required." },
        { status: 400 }
      );
    }

    if (userId === currentAdmin.id) {
      return NextResponse.json(
        { error: "You cannot delete your own administrator account." },
        { status: 400 }
      );
    }

    if (!reason) {
      return NextResponse.json(
        { error: "A deletion reason is required for the audit log." },
        { status: 400 }
      );
    }

    // Check if target is last active admin
    if (adminClient) {
      const { data: targetRes } = await adminClient.auth.admin.getUserById(userId);
      if (targetRes?.user?.app_metadata?.role === "admin") {
        const activeAdmins = await countActiveAdmins(
          adminClient,
          db,
          currentAdmin.id
        );
        if (activeAdmins <= 1) {
          return NextResponse.json(
            { error: "Cannot delete the last active administrator account." },
            { status: 400 }
          );
        }
      }
    }

    if (!permanent) {
      // Soft deletion (preferred default)
      const { error } = await db
        .from("profiles")
        .update({
          account_status: "soft_deleted",
          suspended_reason: reason,
          deleted_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (error && isMissingRelationOrColumnError(error)) {
        return NextResponse.json(
          {
            error:
              "Soft deletion requires running the SQL migration (account_status / deleted_at columns).",
          },
          { status: 503 }
        );
      }

      if (adminClient) {
        await adminClient.auth.admin.updateUserById(userId, {
          ban_duration: "87600h",
        });
      }

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "user.soft_delete",
        entityType: "user",
        entityId: userId,
        newValues: { account_status: "soft_deleted" },
        reason,
      });

      return NextResponse.json({
        success: true,
        message: "Account soft-deleted and access revoked. Records are preserved.",
      });
    }

    // Restricted permanent deletion workflow
    if (body.confirmationText !== "DELETE PERMANENTLY") {
      return NextResponse.json(
        {
          error:
            'Please type "DELETE PERMANENTLY" to confirm permanent deletion.',
        },
        { status: 400 }
      );
    }

    if (!adminClient) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is required for permanent Auth account deletion.",
        },
        { status: 503 }
      );
    }

    // Prevent deleting if user has reports under legal hold
    const { data: holdReports } = await db
      .from("cyber_reports")
      .select("id")
      .eq("user_id", userId)
      .eq("legal_hold", true)
      .limit(1);

    if (holdReports && holdReports.length > 0) {
      return NextResponse.json(
        {
          error:
            "This user has evidence or reports under legal hold. Remove the legal hold before permanent deletion.",
        },
        { status: 409 }
      );
    }

    const { error: delErr } = await adminClient.auth.admin.deleteUser(userId);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }

    await db.from("profiles").delete().eq("id", userId);

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "user.permanent_delete",
      entityType: "user",
      entityId: userId,
      reason,
    });

    return NextResponse.json({
      success: true,
      message: "User account permanently deleted.",
    });
  } catch (err) {
    console.error("Admin users DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete user account." },
      { status: 500 }
    );
  }
}
