"use client";

import { useCallback, useEffect, useState } from "react";
import { Lock, RefreshCw, Search, ShieldCheck } from "lucide-react";
import type { AuditLogRecord } from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
  Pagination,
  TableSkeleton,
  formatDateTime,
} from "./AdminUI";

export default function AuditLogsSection({
  onToast,
}: {
  onToast: (type: "success" | "error", text: string) => void;
}) {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);

  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const pageSize = 20;

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        entityType,
        page: String(page),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load audit logs.");
      setLogs(json.logs ?? []);
      setTotal(json.total ?? 0);
      setMigrationRequired(Boolean(json.migrationRequired));
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }, [search, entityType, page, onToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-[#FBBF24]/30 bg-[#3D1028]/45 p-4 text-xs text-[#FEF3C7]">
        <Lock size={17} className="mt-0.5 shrink-0 text-[#FBBF24]" />
        <p className="leading-5">
          <strong>Immutable Audit Trail:</strong> Audit logs are append-only and
          cannot be edited or deleted through administrator controls. Database
          triggers in the migration also block <code>UPDATE</code> and{" "}
          <code>DELETE</code> directly.
        </p>
      </div>

      {migrationRequired && (
        <div className="rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-3.5 text-xs text-[#FECDD3]">
          Apply <code>supabase/migrations/20261221_hexguard_admin_portal.sql</code>{" "}
          to create the immutable <code>admin_audit_logs</code> table.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FB923C]"
          />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search admin email, action, record ID, reason..."
            className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-[#FB923C]"
          />
        </div>
        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-white"
        >
          <option value="all">All Entities</option>
          <option value="user">User</option>
          <option value="lawyer">Lawyer</option>
          <option value="case">Case</option>
          <option value="report">Report</option>
          <option value="notification">Notification</option>
          <option value="announcement">Announcement</option>
        </select>
        <button
          type="button"
          onClick={loadLogs}
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-white hover:border-[#FB923C]/50"
          aria-label="Refresh audit logs"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : logs.length === 0 ? (
          <AdminEmptyState
            icon={<ShieldCheck size={34} />}
            title="No audit events found"
            description="Sensitive administrative actions will automatically appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {logs.map((entry) => {
              const expanded = expandedId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs transition hover:border-[#FB923C]/35"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#FBBF24]">
                        {entry.action}
                      </span>
                      <AdminBadge value={entry.entity_type} />
                      {entry.entity_id && (
                        <span className="font-mono text-[10px] text-[#CBD5E1]/50">
                          {entry.entity_id.slice(0, 10)}…
                        </span>
                      )}
                    </div>
                    <span className="text-[#CBD5E1]/55">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>

                  <p className="mt-2 text-[#CBD5E1]">
                    By <strong className="text-[#F8FAFC]">{entry.admin_email || entry.admin_id || "Admin"}</strong>
                    {entry.reason ? ` — Reason: ${entry.reason}` : ""}
                  </p>

                  {(entry.previous_values || entry.new_values) && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expanded ? null : entry.id)
                      }
                      className="mt-2 text-[11px] font-semibold text-[#FB923C] hover:underline"
                    >
                      {expanded ? "Hide change payload" : "View previous / new values"}
                    </button>
                  )}

                  {expanded && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <pre className="overflow-x-auto rounded-lg bg-[#12060E] p-3 text-[10px] text-[#FDA4AF]">
                        {`Previous:\n${JSON.stringify(entry.previous_values, null, 2)}`}
                      </pre>
                      <pre className="overflow-x-auto rounded-lg bg-[#12060E] p-3 text-[10px] text-emerald-300">
                        {`Updated:\n${JSON.stringify(entry.new_values, null, 2)}`}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} />
      </div>
    </div>
  );
}
