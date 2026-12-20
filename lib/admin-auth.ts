import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "./supabase-server";
import { getSupabaseAdminClient } from "./supabase-admin";
import type { AppRole } from "./admin-types";

if (typeof window !== "undefined") {
  throw new Error("lib/admin-auth must only be imported on the server.");
}

// In-memory sliding window rate limiter (best-effort for serverless/single node;
// pair with Upstash/edge rate limiting in multi-region production).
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
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

/**
 * Resolves the authoritative role for an authenticated user.
 * NEVER reads user_metadata.requested_role for granting admin privileges.
 */
export async function resolveUserRole(
  supabase: SupabaseClient,
  user: User
): Promise<{
  role: AppRole;
  accountStatus: string;
  fullName: string | null;
}> {
  if (user.app_metadata?.role === "admin") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    return {
      role: "admin",
      accountStatus: "active",
      fullName: profile?.full_name ?? user.email ?? "Administrator",
    };
  }

  const adminClient = getSupabaseAdminClient();
  const reader = adminClient ?? supabase;

  const { data: profile } = await reader
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  let accountStatus = "active";
  try {
    const { data: extProfile } = await reader
      .from("profiles")
      .select("account_status")
      .eq("id", user.id)
      .maybeSingle();
    if (extProfile && typeof extProfile.account_status === "string") {
      accountStatus = extProfile.account_status;
    }
  } catch {
    // Extended column may not exist before migration is applied.
  }

  // Also check if user has a lawyer row if profile.role is unset
  let effectiveRole: AppRole = "client";
  if (profile?.role === "lawyer") {
    effectiveRole = "lawyer";
  } else if (profile?.role === "admin") {
    // Strictly require app_metadata.role === "admin" for actual admin access.
    effectiveRole = "client";
  } else if (!profile?.role) {
    const { data: lawyerRow } = await reader
      .from("lawyers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (lawyerRow) {
      effectiveRole = "lawyer";
    }
  }

  return {
    role: effectiveRole,
    accountStatus,
    fullName:
      profile?.full_name ??
      (typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null),
  };
}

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

/**
 * Enforces strict server-side administrator authorization on every privileged API route.
 */
export async function requireAdmin(
  request: Request,
  options?: { rateLimitMax?: number }
): Promise<AdminAuthSuccess | AdminAuthFailure> {
  const ip = getClientIp(request);
  if (!checkRateLimit(`admin:${ip}`, options?.rateLimitMax ?? 90, 60_000)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many requests. Please slow down and try again." },
        { status: 429 }
      ),
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        ),
      };
    }

    if (user.app_metadata?.role !== "admin") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Forbidden: administrator privileges required." },
          { status: 403 }
        ),
      };
    }

    const adminClient = getSupabaseAdminClient();
    return {
      ok: true,
      user,
      supabase,
      adminClient,
      db: adminClient ?? supabase,
    };
  } catch (err) {
    console.error("Admin auth check failed:", err);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authorization service unavailable." },
        { status: 500 }
      ),
    };
  }
}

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
  try {
    await params.db.from("admin_audit_logs").insert({
      admin_id: params.admin.id,
      admin_email: params.admin.email ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      previous_values: params.previousValues ?? null,
      new_values: params.newValues ?? null,
      reason: params.reason ?? null,
      ip_address: params.request ? getClientIp(params.request) : null,
      user_agent: params.request?.headers.get("user-agent") ?? null,
    });
  } catch {
    // Non-blocking if migration hasn't created admin_audit_logs yet.
  }
}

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
  try {
    await params.db.from("case_activity_logs").insert({
      case_id: params.caseId ?? null,
      report_id: params.reportId ?? null,
      actor_id: params.actorId,
      actor_role: params.actorRole ?? "admin",
      action: params.action,
      previous_value: params.previousValue ?? null,
      new_value: params.newValue ?? null,
      note: params.note ?? null,
    });
  } catch {
    // Non-blocking if migration hasn't been executed yet.
  }
}

export function sanitizeText(value: unknown, maxLength = 4000): string {
  if (typeof value !== "string") return "";
  return value.replace(/\0/g, "").trim().slice(0, maxLength);
}

export function isValidUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export function isMissingRelationOrColumnError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("does not exist")) ||
    Boolean(error.message?.includes("schema cache"))
  );
}
