import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  isValidUuid,
  logAdminAudit,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";
import type { AdminLawyerRecord } from "@/lib/admin-types";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db } = auth;

  try {
    let rawLawyers: Array<Record<string, unknown>> = [];
    const extRes = await db
      .from("lawyers")
      .select(
        "id, user_id, full_name, specialization, city, bar_council, bar_registration_number, education, experience_years, introduction, verification_status, account_status, verification_docs_url, admin_notes, suspended_reason, created_at"
      )
      .order("created_at", { ascending: false });

    if (!extRes.error) {
      rawLawyers = (extRes.data ?? []) as Array<Record<string, unknown>>;
    } else if (isMissingRelationOrColumnError(extRes.error)) {
      const basicRes = await db
        .from("lawyers")
        .select(
          "id, user_id, full_name, specialization, city, bar_council, bar_registration_number, education, experience_years, introduction, verification_status, created_at"
        )
        .order("created_at", { ascending: false });
      rawLawyers = (basicRes.data ?? []) as Array<Record<string, unknown>>;
    }

    const { data: reports } = await db
      .from("cyber_reports")
      .select("id, assigned_lawyer_id, internal_status");

    const assignedMap = new Map<string, number>();
    const completedMap = new Map<string, number>();
    for (const r of reports ?? []) {
      const lid = r.assigned_lawyer_id ? String(r.assigned_lawyer_id) : null;
      if (!lid) continue;
      assignedMap.set(lid, (assignedMap.get(lid) ?? 0) + 1);
      const st = String(r.internal_status || "").toLowerCase();
      if (["resolved", "closed", "completed"].includes(st)) {
        completedMap.set(lid, (completedMap.get(lid) ?? 0) + 1);
      }
    }

    const lawyers: AdminLawyerRecord[] = rawLawyers.map((l) => {
      const id = String(l.id);
      return {
        id,
        user_id: l.user_id ? String(l.user_id) : null,
        full_name: String(l.full_name ?? "Unnamed Lawyer"),
        specialization: l.specialization ? String(l.specialization) : null,
        city: l.city ? String(l.city) : null,
        bar_council: l.bar_council ? String(l.bar_council) : null,
        bar_registration_number: l.bar_registration_number
          ? String(l.bar_registration_number)
          : null,
        education: l.education ? String(l.education) : null,
        experience_years:
          typeof l.experience_years === "number" ? l.experience_years : null,
        introduction: l.introduction ? String(l.introduction) : null,
        verification_status: l.verification_status
          ? String(l.verification_status)
          : "pending",
        account_status: l.account_status ? String(l.account_status) : "active",
        verification_docs_url: l.verification_docs_url
          ? String(l.verification_docs_url)
          : null,
        admin_notes: l.admin_notes ? String(l.admin_notes) : null,
        suspended_reason: l.suspended_reason
          ? String(l.suspended_reason)
          : null,
        created_at: l.created_at ? String(l.created_at) : null,
        assigned_cases_count: assignedMap.get(id) ?? 0,
        completed_cases_count: completedMap.get(id) ?? 0,
      };
    });

    return NextResponse.json({ lawyers });
  } catch (err) {
    console.error("Admin lawyers GET error:", err);
    return NextResponse.json(
      { error: "Failed to load lawyers." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db, adminClient, user: currentAdmin } = auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      verification_status?: "pending" | "approved" | "rejected";
      account_status?: "active" | "suspended";
      admin_notes?: string;
      reason?: string;
      reassign_to_lawyer_id?: string;
    };

    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: "Invalid lawyer ID." }, { status: 400 });
    }
    const reason = sanitizeText(body.reason || "", 500);

    const { data: lawyer } = await db
      .from("lawyers")
      .select("id, user_id, full_name, verification_status")
      .eq("id", body.id)
      .maybeSingle();

    if (!lawyer) {
      return NextResponse.json({ error: "Lawyer not found." }, { status: 404 });
    }

    // Optional: reassign all cases from this lawyer to another approved lawyer
    if (body.reassign_to_lawyer_id) {
      if (!isValidUuid(body.reassign_to_lawyer_id)) {
        return NextResponse.json(
          { error: "Invalid target lawyer ID." },
          { status: 400 }
        );
      }
      const { data: targetLawyer } = await db
        .from("lawyers")
        .select("id, full_name, verification_status")
        .eq("id", body.reassign_to_lawyer_id)
        .maybeSingle();

      if (!targetLawyer || targetLawyer.verification_status !== "approved") {
        return NextResponse.json(
          { error: "Target lawyer must be approved." },
          { status: 400 }
        );
      }

      await db
        .from("cyber_reports")
        .update({ assigned_lawyer_id: body.reassign_to_lawyer_id })
        .eq("assigned_lawyer_id", body.id);

      await db
        .from("admin_cases")
        .update({ assigned_lawyer_id: body.reassign_to_lawyer_id })
        .eq("assigned_lawyer_id", body.id);

      await logAdminAudit({
        db,
        admin: currentAdmin,
        request,
        action: "lawyer.reassign_cases",
        entityType: "lawyer",
        entityId: body.id,
        newValues: { reassigned_to: body.reassign_to_lawyer_id },
        reason: reason || `Reassigned cases to ${targetLawyer.full_name}`,
      });

      return NextResponse.json({
        success: true,
        message: `All assigned cases reassigned to ${targetLawyer.full_name}.`,
      });
    }

    const updates: Record<string, unknown> = {};
    if (body.verification_status) {
      updates.verification_status = body.verification_status;
    }
    if (body.account_status) {
      updates.account_status = body.account_status;
      updates.suspended_reason =
        body.account_status === "suspended" ? reason || null : null;
    }
    if (body.admin_notes !== undefined) {
      updates.admin_notes = sanitizeText(body.admin_notes, 4000);
    }

    const { error } = await db
      .from("lawyers")
      .update(updates)
      .eq("id", body.id);

    if (error) {
      if (isMissingRelationOrColumnError(error) && updates.verification_status) {
        const retry = await db
          .from("lawyers")
          .update({ verification_status: updates.verification_status })
          .eq("id", body.id);
        if (retry.error) {
          return NextResponse.json(
            { error: retry.error.message },
            { status: 400 }
          );
        }
      } else {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    // Sync profile role and auth status when verified/suspended
    if (lawyer.user_id) {
      if (body.verification_status === "approved") {
        await db
          .from("profiles")
          .update({ role: "lawyer" })
          .eq("id", lawyer.user_id);
      }
      if (body.account_status && adminClient) {
        await adminClient.auth.admin.updateUserById(String(lawyer.user_id), {
          ban_duration: body.account_status === "suspended" ? "720h" : "none",
        });
      }
      if (body.verification_status || body.account_status) {
        const statusMsg = body.verification_status
          ? `Your lawyer verification status is now "${body.verification_status}".`
          : `Your lawyer account has been ${body.account_status === "suspended" ? "suspended" : "reactivated"}.`;
        await db.from("notifications").insert({
          recipient_id: lawyer.user_id,
          title: "HexGuard Lawyer Account Update",
          message: `${statusMsg}${reason ? ` Note: ${reason}` : ""}`,
          notification_type: "admin_decision",
          is_read: false,
        });
      }
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: body.verification_status
        ? `lawyer.verify.${body.verification_status}`
        : body.account_status
          ? `lawyer.status.${body.account_status}`
          : "lawyer.update",
      entityType: "lawyer",
      entityId: body.id,
      previousValues: { verification_status: lawyer.verification_status },
      newValues: updates,
      reason: reason || "Updated by administrator",
    });

    return NextResponse.json({
      success: true,
      message: "Lawyer record updated successfully.",
    });
  } catch (err) {
    console.error("Admin lawyers PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update lawyer." },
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
      return NextResponse.json({ error: "Invalid lawyer ID." }, { status: 400 });
    }
    const reason = sanitizeText(body.reason || "", 500);
    if (!reason) {
      return NextResponse.json(
        { error: "A deletion reason is required." },
        { status: 400 }
      );
    }

    const { data: activeAssignments } = await db
      .from("cyber_reports")
      .select("id")
      .eq("assigned_lawyer_id", body.id)
      .not("internal_status", "in", "(resolved,closed,completed)")
      .limit(1);

    if (activeAssignments && activeAssignments.length > 0) {
      return NextResponse.json(
        {
          error:
            "This lawyer still has active assigned cases. Reassign them before removing the lawyer profile.",
        },
        { status: 409 }
      );
    }

    const { error } = await db.from("lawyers").delete().eq("id", body.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAudit({
      db,
      admin: currentAdmin,
      request,
      action: "lawyer.delete",
      entityType: "lawyer",
      entityId: body.id,
      reason,
    });

    return NextResponse.json({
      success: true,
      message: "Lawyer profile removed.",
    });
  } catch (err) {
    console.error("Admin lawyers DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete lawyer." },
      { status: 500 }
    );
  }
}
