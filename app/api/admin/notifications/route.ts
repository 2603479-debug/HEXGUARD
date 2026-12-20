import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  logAdminAudit,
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

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      mode?: "direct" | "all_lawyers" | "all_users" | "announcement";
      recipient_id?: string;
      title?: string;
      message?: string;
      notification_type?: string;
      severity?: "info" | "warning" | "critical" | "success";
      target_role?: "all" | "client" | "lawyer";
      expires_at?: string | null;
    };

    const title = sanitizeText(body.title, 180);
    const message = sanitizeText(body.message, 3000);
    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required." },
        { status: 400 }
      );
    }

    if (body.mode === "announcement") {
      const targetRole =
        body.target_role === "client" || body.target_role === "lawyer"
          ? body.target_role
          : "all";
      const severity =
        body.severity === "warning" ||
        body.severity === "critical" ||
        body.severity === "success"
          ? body.severity
          : "info";

      const { data: created, error } = await db
        .from("announcements")
        .insert({
          title,
          message,
          severity,
          target_role: targetRole,
          created_by: currentAdmin.id,
          expires_at: body.expires_at ? new Date(body.expires_at).toISOString() : null,
        })
        .select()
        .single();

      if (error) {
        if (isMissingRelationOrColumnError(error)) {
          return NextResponse.json(
            {
              error:
                "Please run the SQL migration to create the announcements table.",
            },
            { status: 503 }
          );
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      // Also fan out notifications so existing notification centers see it
      let recipientsQuery = db.from("profiles").select("id");
      if (targetRole !== "all") {
        recipientsQuery = recipientsQuery.eq("role", targetRole);
      }
      const { data: targetProfiles } = await recipientsQuery;
      if (targetProfiles && targetProfiles.length > 0) {
        const rows = targetProfiles.map((p) => ({
          recipient_id: p.id,
          title: `[Announcement] ${title}`,
          message,
          notification_type: "announcement",
          is_read: false,
        }));
        await db.from("notifications").insert(rows);
      }

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "announcement.publish",
        entityType: "announcement",
        entityId: created.id,
        newValues: { title, target_role: targetRole, severity },
      });

      return NextResponse.json({
        success: true,
        message: "Announcement published.",
        announcement: created,
      });
    }

    if (body.mode === "all_lawyers" || body.mode === "all_users") {
      const targetQuery =
        body.mode === "all_lawyers"
          ? db.from("lawyers").select("user_id").not("user_id", "is", null)
          : db.from("profiles").select("id");

      const { data: targets, error: tErr } = await targetQuery;
      if (tErr) {
        return NextResponse.json({ error: tErr.message }, { status: 400 });
      }

      const ids = Array.from(
        new Set(
          (targets ?? [])
            .map((t) =>
              String(
                "user_id" in t ? t.user_id : (t as { id: string }).id
              )
            )
            .filter(isValidUuid)
        )
      );

      if (ids.length === 0) {
        return NextResponse.json(
          { error: "No eligible recipients found." },
          { status: 404 }
        );
      }

      const { error } = await db.from("notifications").insert(
        ids.map((id) => ({
          recipient_id: id,
          title,
          message,
          notification_type: sanitizeText(
            body.notification_type || "admin_broadcast",
            60
          ),
          is_read: false,
        }))
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: `notification.${body.mode}`,
        entityType: "notification",
        newValues: { title, recipient_count: ids.length },
      });

      return NextResponse.json({
        success: true,
        message: `Notification sent to ${ids.length} recipient(s).`,
      });
    }

    // Direct single-user notification
    if (!isValidUuid(body.recipient_id)) {
      return NextResponse.json(
        { error: "Please select a valid recipient." },
        { status: 400 }
      );
    }

    const { error } = await db.from("notifications").insert({
      recipient_id: body.recipient_id,
      title,
      message,
      notification_type: sanitizeText(
        body.notification_type || "admin_message",
        60
      ),
      is_read: false,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "notification.send_direct",
      entityType: "notification",
      entityId: body.recipient_id,
      newValues: { title },
    });

    return NextResponse.json({
      success: true,
      message: "Notification sent successfully.",
    });
  } catch (err) {
    console.error("Admin notifications POST error:", err);
    return NextResponse.json(
      { error: "Failed to send notification." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, user: currentAdmin } = auth;
  try {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      is_archived?: boolean;
    };
    if (!isValidUuid(body.id)) {
      return NextResponse.json(
        { error: "Invalid announcement ID." },
        { status: 400 }
      );
    }
    const { error } = await db
      .from("announcements")
      .update({ is_archived: Boolean(body.is_archived) })
      .eq("id", body.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: body.is_archived ? "announcement.archive" : "announcement.restore",
      entityType: "announcement",
      entityId: body.id,
    });
    return NextResponse.json({
      success: true,
      message: body.is_archived
        ? "Announcement archived."
        : "Announcement restored.",
    });
  } catch (err) {
    console.error("Announcements PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, user: currentAdmin } = auth;
  try {
    const body = (await request.json().catch(() => ({}))) as { id?: string };
    if (!isValidUuid(body.id)) {
      return NextResponse.json(
        { error: "Invalid announcement ID." },
        { status: 400 }
      );
    }
    const { error } = await db.from("announcements").delete().eq("id", body.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "announcement.delete",
      entityType: "announcement",
      entityId: body.id,
    });
    return NextResponse.json({
      success: true,
      message: "Announcement deleted.",
    });
  } catch (err) {
    console.error("Announcements DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete announcement." },
      { status: 500 }
    );
  }
}
