import { NextResponse } from "next/server";
import { isValidUuid, requireAdmin } from "@/lib/admin-auth";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  const { db, adminClient } = auth;

  try {
    const [{ data: profile }, reportsRes, appointmentsRes, lawyerRes] =
      await Promise.all([
        db.from("profiles").select("*").eq("id", id).maybeSingle(),
        db
          .from("cyber_reports")
          .select(
            "id, incident_type, description, platform, internal_status, incident_date, created_at, assigned_lawyer_id"
          )
          .eq("user_id", id)
          .order("created_at", { ascending: false }),
        db
          .from("appointments")
          .select("id, appointment_date, status, consultation_reason")
          .eq("client_id", id)
          .order("created_at", { ascending: false }),
        db
          .from("lawyers")
          .select(
            "id, full_name, specialization, city, bar_council, bar_registration_number, verification_status"
          )
          .eq("user_id", id)
          .maybeSingle(),
      ]);

    const casesRes = await db
      .from("admin_cases")
      .select("id, case_number, title, category, status, priority, created_at")
      .eq("user_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    let authUser: {
      email?: string | null;
      created_at?: string | null;
      last_sign_in_at?: string | null;
      email_confirmed_at?: string | null;
      app_metadata?: Record<string, unknown>;
    } | null = null;

    if (adminClient) {
      const { data } = await adminClient.auth.admin.getUserById(id);
      if (data?.user) {
        authUser = {
          email: data.user.email,
          created_at: data.user.created_at,
          last_sign_in_at: data.user.last_sign_in_at,
          email_confirmed_at: data.user.email_confirmed_at,
          app_metadata: data.user.app_metadata,
        };
      }
    }

    return NextResponse.json({
      profile: profile ?? null,
      authUser,
      reports: reportsRes.data ?? [],
      cases: casesRes.error ? [] : casesRes.data ?? [],
      appointments: appointmentsRes.data ?? [],
      lawyerProfile: lawyerRes.data ?? null,
    });
  } catch (err) {
    console.error("Admin user detail error:", err);
    return NextResponse.json(
      { error: "Failed to load user details." },
      { status: 500 }
    );
  }
}
