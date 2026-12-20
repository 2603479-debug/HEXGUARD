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
    return NextResponse.json({ error: "Invalid case ID." }, { status: 400 });
  }

  const { db } = auth;
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source") === "cyber_reports" ? "cyber_reports" : "admin_cases";

  try {
    const [timelineRes, notesRes] = await Promise.all([
      db
        .from("case_activity_logs")
        .select(
          "id, case_id, report_id, actor_id, actor_role, action, previous_value, new_value, note, created_at"
        )
        .or(
          source === "cyber_reports"
            ? `report_id.eq.${id}`
            : `case_id.eq.${id},report_id.eq.${id}`
        )
        .order("created_at", { ascending: false }),
      db
        .from("legal_notes")
        .select("id, case_id, author_id, note, created_at")
        .eq("case_id", id)
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json({
      timeline: timelineRes.error ? [] : timelineRes.data ?? [],
      legalNotes: notesRes.error ? [] : notesRes.data ?? [],
    });
  } catch (err) {
    console.error("Case timeline GET error:", err);
    return NextResponse.json(
      { error: "Failed to load case timeline." },
      { status: 500 }
    );
  }
}
