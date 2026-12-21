import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "./supabase-server";
import { getSupabaseAdminClient } from "./supabase-admin";
import type { AppRole } from "./admin-types";

if (typeof window !== "undefined") {
  throw new Error("lib/admin-auth must only be imported on the server.");
}

// ==========================================================
// RATE LIMITING
// Best-effort, in-memory protection.
// ==========================================================

const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests = 40,
  windowMs = 60_000
): boolean {
  const now = Date.now();

  const bucket = (rateLimitBuckets.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowMs
  );

  if (bucket.length >= maxRequests) {
    rateLimitBuckets.set(key, bucket);
    return false;
  }

  bucket.push(now);
  rateLimitBuckets.set(key, bucket);

  return true;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return request.headers.get("x-real-ip") || "unknown";
}

// ==========================================================
// ROLE RESOLUTION
// The supplied user must come from verified authentication.
// ==========================================================

export async function resolveUserRole(
  supabase: SupabaseClient,
  user: User
): Promise<{
  role: AppRole;
  accountStatus: string;
  fullName: string | null;
}> {
  const fallbackName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null;

  const denied = {
    role: "client" as AppRole,
    accountStatus: "blocked",
    fullName: fallbackName,
  };

  // Administrator accounts require trusted app metadata
  // and a matching active database profile.

  if (user.app_metadata?.role === "admin") {
    const adminClient = getSupabaseAdminClient();

    if (!adminClient) {
      return denied;
    }

    const { data: profile, error } = await adminClient
      .from("profiles")
      .select("role, full_name, account_status, deleted_at")
      .eq("id", user.id)
      .maybeSingle();

    if (
      error ||
      !profile ||
      profile.role !== "admin" ||
      profile.account_status !== "active" ||
      profile.deleted_at !== null
    ) {
      return denied;
    }

    return {
      role: "admin",
      accountStatus: "active",
      fullName:
        profile.full_name ??
        user.email ??
        "Administrator",
    };
  }

  // Ordinary users are checked through their own session
  // and existing database permissions.

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, full_name, account_status")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    return denied;
  }

  const accountStatus =
    typeof profile.account_status === "string"
      ? profile.account_status
      : "blocked";

  // Never grant administrator access based solely on a
  // public profile role.

  if (profile.role === "admin") {
    return denied;
  }

  let effectiveRole: AppRole = "client";

  if (profile.role === "lawyer") {
    effectiveRole = "lawyer";
  }

  return {
    role: effectiveRole,
    accountStatus,
    fullName: profile.full_name ?? fallbackName,
  };
}

// ==========================================================
// ADMIN AUTHORIZATION TYPES
// ==========================================================

export type AdminAuthSuccess = {
  ok: true;
  user: User;
  supabase: SupabaseClient;
  adminClient: SupabaseClient | null;
  db: SupabaseClient;
};

export type AdminAuthFailure = {
  ok: false;
  response: NextResponse;
};

function authorizationFailure(
  message: string,
  status: number
): AdminAuthFailure {
  return {
    ok: false,
    response: NextResponse.json(
      { error: message },
      { status }
    ),
  };
}

// ==========================================================
// SECURE ADMINISTRATOR AUTHORIZATION
// ==========================================================

export async function requireAdmin(
  request: Request,
  options?: { rateLimitMax?: number }
): Promise<AdminAuthSuccess | AdminAuthFailure> {
  const ip = getClientIp(request);

  if (
    !checkRateLimit(
      `admin:${ip}`,
      options?.rateLimitMax ?? 90,
      60_000
    )
  ) {
    return authorizationFailure(
      "Too many requests. Please slow down and try again.",
      429
    );
  }

  try {
    const supabase = await createServerSupabaseClient();

    // Verify the current authentication session.

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return authorizationFailure(
        "Authentication required.",
        401
      );
    }

    // Require trusted Supabase administrator metadata.

    if (user.app_metadata?.role !== "admin") {
      return authorizationFailure(
        "Forbidden: administrator privileges required.",
        403
      );
    }

    // Require the configured server-side admin client.

    const adminClient = getSupabaseAdminClient();

    if (!adminClient) {
      return authorizationFailure(
        "Administration service is not configured.",
        503
      );
    }

    // Verify the administrator's database profile.

    const {
      data: profile,
      error: profileError,
    } = await adminClient
      .from("profiles")
      .select("role, account_status, deleted_at")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error(
        "Administrator profile verification failed:",
        profileError.code
      );

      return authorizationFailure(
        "Authorization service unavailable.",
        503
      );
    }

    // Reject missing, inactive or deleted administrator
    // accounts.

    if (
      !profile ||
      profile.role !== "admin" ||
      profile.account_status !== "active" ||
      profile.deleted_at !== null
    ) {
      return authorizationFailure(
        "Administrator account is not authorized.",
        403
      );
    }

    // Apply additional per-account rate limiting.

    if (
      !checkRateLimit(
        `admin-user:${user.id}`,
        options?.rateLimitMax ?? 90,
        60_000
      )
    ) {
      return authorizationFailure(
        "Too many requests. Please try again later.",
        429
      );
    }

   const method = request.method.toUpperCase();
const path = new URL(request.url).pathname.replace(/\/+$/, "");

const reviewedWrite =
  (path === "/api/admin/consultations" && method === "PATCH") ||
  (path === "/api/admin/users" &&
    (method === "PATCH" || method === "DELETE")) ||
  (path === "/api/admin/cases" && method === "PATCH") ||
  (path === "/api/admin/notifications" && method === "POST") ||
  (path === "/api/admin/lawyers" && method === "PATCH");

if (method !== "GET" && !reviewedWrite) {
  return authorizationFailure(
    "This administrative write operation is not enabled.",
    405
  );
}
    return {
      ok: true,
      user,
      supabase,
      adminClient,
      db: adminClient,
    };
  } catch (err) {
    console.error("Admin authorization check failed:", err);

    return authorizationFailure(
      "Authorization service unavailable.",
      500
    );
  }
}

// ==========================================================
// ADMINISTRATOR AUDIT LOGGING
// ==========================================================

export async function logAdminAudit(params: {
  db: SupabaseClient;
  admin: User;
  request?: Request;
  action: string;
  entityType: string;
  entityId?: string | null;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string | null;
}): Promise<void> {
  const { error } = await params.db
    .from("admin_audit_logs")
    .insert({
      admin_id: params.admin.id,
      admin_email: params.admin.email ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      previous_values: params.previousValues ?? null,
      new_values: params.newValues ?? null,
      reason: params.reason ?? null,
      ip_address: params.request
        ? getClientIp(params.request)
        : null,
      user_agent:
        params.request?.headers.get("user-agent") ?? null,
    });

  if (error) {
    console.error(
      "Administrator audit logging failed:",
      error.code
    );

    throw new Error(
      "Unable to record administrator audit activity."
    );
  }
}

// ==========================================================
// CASE ACTIVITY LOGGING
// ==========================================================

export async function logCaseActivity(params: {
  db: SupabaseClient;
  caseId?: string | null;
  reportId?: string | null;
  actorId: string;
  actorRole?: string;
  action: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string | null;
}): Promise<void> {
  const { error } = await params.db
    .from("case_activity_logs")
    .insert({
      case_id: params.caseId ?? null,
      report_id: params.reportId ?? null,
      actor_id: params.actorId,
      actor_role: params.actorRole ?? "admin",
      action: params.action,
      previous_value: params.previousValue ?? null,
      new_value: params.newValue ?? null,
      note: params.note ?? null,
    });

  if (error) {
    console.error(
      "Case activity logging failed:",
      error.code
    );

    throw new Error(
      "Unable to record case activity."
    );
  }
}

// ==========================================================
// INPUT VALIDATION UTILITIES
// ==========================================================

export function sanitizeText(
  value: unknown,
  maxLength = 4000
): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/\0/g, "")
    .trim()
    .slice(0, maxLength);
}

export function isValidUuid(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

// ==========================================================
// DATABASE ERROR DETECTION
// ==========================================================

export function isMissingRelationOrColumnError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) {
    return false;
  }

  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("does not exist")) ||
    Boolean(error.message?.includes("schema cache"))
  );
}