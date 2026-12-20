import { NextResponse } from "next/server";
import {
  isMissingRelationOrColumnError,
  requireAdmin,
  sanitizeText,
} from "@/lib/admin-auth";

/**
 * Audit logs are strictly READ-ONLY through ordinary administrator controls.
 * No PUT, PATCH, or DELETE handlers are exposed.
 */
export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { db } = auth;
  const { searchParams } = new URL(request.url);
  const search = sanitizeText(searchParams.get("search") || "", 120).toLowerCase();
  const entityType = sanitizeText(searchParams.get("entityType") || "all", 40);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(10, parseInt(searchParams.get("pageSize") || "25", 10) || 25)
  );

  try {
    let query = db
      .from("admin_audit_logs")
      .select(
        "id, admin_id, admin_email, action, entity_type, entity_id, previous_values, new_values, reason, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (entityType !== "all") {
      query = query.eq("entity_type", entityType);
    }

    const { data, error } = await query;

    if (error) {
      if (isMissingRelationOrColumnError(error)) {
        return NextResponse.json({
          logs: [],
          total: 0,
          page,
          pageSize,
          migrationRequired: true,
        });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    let logs = data ?? [];
    if (search) {
      logs = logs.filter((entry) =>
        [
          entry.admin_email,
          entry.action,
          entry.entity_type,
          entry.entity_id,
          entry.reason,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(search))
      );
    }

    const total = logs.length;
    const start = (page - 1) * pageSize;

    return NextResponse.json({
      logs: logs.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      migrationRequired: false,
    });
  } catch (err) {
    console.error("Audit logs GET error:", err);
    return NextResponse.json(
      { error: "Failed to load audit logs." },
      { status: 500 }
    );
  }
}
