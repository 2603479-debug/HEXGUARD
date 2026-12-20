import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db } = auth;

  try {
    const [{ data: notifications }, { data: profiles }, annRes] =
      await Promise.all([
        db
          .from("notifications")
          .select(
            "id, recipient_id, title, message, notification_type, is_read, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(100),
        db.from("profiles").select("id, full_name, role"),
        db
          .from("announcements")
          .select(
            "id, title, message, severity, target_role, created_by, is_archived, expires_at, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

    const profileMap = new Map(
      (profiles ?? []).map((p) => [String(p.id), p.full_name as string | null])
    );

    const enrichedNotifications = (notifications ?? []).map((n) => ({
      ...n,
      recipient_name: profileMap.get(String(n.recipient_id)) ?? null,
    }));

    return NextResponse.json({
      notifications: enrichedNotifications,
      announcements: annRes.error ? [] : annRes.data ?? [],
      announcementsMigrationRequired: isMissingRelationOrColumnError(annRes.error),
      recipients: (profiles ?? []).map((p) => ({
        id: String(p.id),
        full_name: (p.full_name as string | null) ?? "Unnamed User",
        role: (p.role as string | null) ?? "client",
      })),
    });
  } catch (err) {
    console.error("Admin notifications GET error:", err);
    return NextResponse.json(
      { error: "Failed to load notifications." },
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

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body) || body.mode !== "announcement") {
    return NextResponse.json({
      error: "Only announcement publishing is enabled.",
    }, { status: 405 });
  }
  const title = sanitizeText(body.title, 180);
  const message = sanitizeText(body.message, 3000);
  if (!title || !message) {
    return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
  }
  const target = body.target_role ?? "all";
  const severity = body.severity ?? "info";
  if (!["all", "client", "lawyer"].includes(target) ||
      !["info", "warning", "critical", "success"].includes(severity)) {
    return NextResponse.json({ error: "Invalid announcement audience or severity." }, { status: 400 });
  }
  let expires: string | null = null;
  if (body.expires_at !== undefined && body.expires_at !== null && body.expires_at !== "") {
    if (typeof body.expires_at !== "string") {
      return NextResponse.json({ error: "Invalid expiry date." }, { status: 400 });
    }
    const date = new Date(body.expires_at);
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      return NextResponse.json({ error: "Choose a future expiry date." }, { status: 400 });
    }
    expires = date.toISOString();
  }
  const { data, error } = await auth.db.rpc("hexguard_admin_publish_announcement", {
    p_actor: auth.user.id,
    p_title: title,
    p_message: message,
    p_target: target,
    p_severity: severity,
    p_expires: expires,
  });
  if (error) return mutationError(error);
  return NextResponse.json({
    success: true,
    message: "Announcement published.",
    announcement: data,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ error: "Announcement editing remains disabled." }, { status: 405 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ error: "Permanent announcement deletion remains disabled." }, { status: 405 });
}
