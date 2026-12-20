"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Flag,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AdminLawyerRecord,
  AdminReportRecord,
  PriorityLevel,
} from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
  AdminModal,
  ConfirmReasonModal,
  Pagination,
  TableSkeleton,
  downloadCsv,
  formatDate,
} from "./AdminUI";

export default function ReportsSection({
  lawyers,
  onToast,
  onChanged,
}: {
  lawyers: AdminLawyerRecord[];
  onToast: (type: "success" | "error", text: string) => void;
  onChanged: () => void;
}) {
  const [reports, setReports] = useState<AdminReportRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [extendedAvailable, setExtendedAvailable] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [archived, setArchived] = useState("active");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedReport, setSelectedReport] = useState<AdminReportRecord | null>(null);
  const [editStatus, setEditStatus] = useState("submitted");
  const [editSeverity, setEditSeverity] = useState<PriorityLevel>("medium");
  const [editNotes, setEditNotes] = useState("");
  const [editFlagged, setEditFlagged] = useState(false);
  const [editFlagReason, setEditFlagReason] = useState("");
  const [editDuplicate, setEditDuplicate] = useState(false);
  const [editHold, setEditHold] = useState(false);
  const [assignLawyerId, setAssignLawyerId] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<AdminReportRecord | null>(null);
  const pageSize = 12;

  const approvedLawyers = lawyers.filter(
    (l) => l.verification_status === "approved" && l.account_status !== "suspended"
  );

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        category,
        status,
        severity,
        archived,
        flagged: String(flaggedOnly),
        dateFrom,
        dateTo,
        page: String(page),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/admin/reports?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load reports.");
      setReports(json.reports ?? []);
      setCategories(json.categories ?? []);
      setTotal(json.total ?? 0);
      setExtendedAvailable(Boolean(json.extendedAvailable));
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load reports."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category, status, severity, archived, flaggedOnly, dateFrom, dateTo, page, onToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  function openReport(r: AdminReportRecord) {
    setSelectedReport(r);
    setEditStatus(r.internal_status || "submitted");
    setEditSeverity(r.severity || "medium");
    setEditNotes(r.admin_notes || "");
    setEditFlagged(r.is_flagged);
    setEditFlagReason(r.flag_reason || "");
    setEditDuplicate(r.is_duplicate);
    setEditHold(r.legal_hold);
    setAssignLawyerId(r.assigned_lawyer_id || "");
  }

  async function patchReport(id: string, body: Record<string, unknown>, okMsg: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Report update failed.");
      onToast("success", okMsg);
      setSelectedReport(null);
      await loadReports();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function convertToCase(r: AdminReportRecord) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: r.id,
          priority: r.severity,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Conversion failed.");
      onToast("success", json.message || "Report converted into formal case.");
      await loadReports();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(reason: string) {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: confirmDelete.id, reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      onToast("success", json.message);
      setConfirmDelete(null);
      await loadReports();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    downloadCsv(
      `hexguard-reports-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "ID",
        "Category",
        "Complainant",
        "Platform",
        "Severity",
        "Status",
        "Flagged",
        "Duplicate",
        "Archived",
        "Submitted",
      ],
      reports.map((r) => [
        r.id,
        r.incident_type,
        r.complainant_name || r.user_id,
        r.platform,
        r.severity,
        r.internal_status,
        r.is_flagged,
        r.is_duplicate,
        r.is_archived,
        r.created_at,
      ])
    );
    onToast("success", `Exported ${reports.length} report(s) to CSV.`);
  }

  return (
    <div className="space-y-5">
      {!extendedAvailable && (
        <div className="rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-3.5 text-xs text-[#FEF3C7]">
          Run <code>supabase/migrations/20261221_hexguard_admin_portal.sql</code>{" "}
          to enable report severity, flagging, duplicate detection, archival,
          comments, legal holds, and report-to-case conversion.
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl space-y-3">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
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
              placeholder="Search report ID, description, user..."
              className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC]"
          >
            <option value="all">All Severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC]"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadReports}
              className="flex flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white hover:border-[#FB923C]/50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-3 py-2.5 text-xs font-semibold text-[#FDE68A]"
            >
              <Download size={14} /> CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
          <select
            value={archived}
            onChange={(e) => {
              setArchived(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-white/15 bg-[#190713] px-2.5 py-1 text-xs text-white"
          >
            <option value="active">Active Reports</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={flaggedOnly}
              onChange={(e) => {
                setFlaggedOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#F43F5E]"
            />
            Flagged / Duplicate only
          </label>
          <label className="flex items-center gap-1.5">
            From:
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/15 bg-black/30 px-2 py-1 text-xs text-white"
            />
          </label>
          <label className="flex items-center gap-1.5">
            To:
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/15 bg-black/30 px-2 py-1 text-xs text-white"
            />
          </label>
        </div>
      </div>

      {/* Reports Table */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : reports.length === 0 ? (
          <AdminEmptyState
            icon={<FileText size={34} />}
            title="No cybercrime reports found"
            description="No submitted reports match your active filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#CBD5E1]/70">
                  <th className="py-3 pr-4">Report</th>
                  <th className="py-3 pr-4">Complainant</th>
                  <th className="py-3 pr-4">Severity</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Lawyer</th>
                  <th className="py-3 pr-4">Submitted</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {reports.map((r) => (
                  <tr key={r.id} className="transition hover:bg-[#3D1028]/35">
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#F8FAFC]">
                          {r.incident_type}
                        </span>
                        {r.is_flagged && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2 py-0.5 text-[10px] text-[#FDA4AF]">
                            <Flag size={9} /> Flagged
                          </span>
                        )}
                        {r.is_duplicate && (
                          <span className="rounded-full border border-[#FBBF24]/35 bg-[#FBBF24]/15 px-2 py-0.5 text-[10px] text-[#FDE68A]">
                            Duplicate
                          </span>
                        )}
                        {r.legal_hold && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2 py-0.5 text-[10px] text-[#FDA4AF]">
                            <Lock size={9} /> Hold
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#CBD5E1]/60">
                        {r.platform || "No platform"} · {r.id.slice(0, 8)}…
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs">
                      <p className="text-[#F8FAFC]">
                        {r.complainant_name || "Client"}
                      </p>
                      <p className="text-[#CBD5E1]/60">
                        {r.complainant_email || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={r.severity} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={r.internal_status} />
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#FDE68A]">
                      {r.assigned_lawyer_name || (
                        <span className="text-[#CBD5E1]/45">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#CBD5E1]/75">
                      {formatDate(r.created_at)}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          title="View Details / Edit Status"
                          onClick={() => openReport(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FB923C]/35 bg-[#FB923C]/12 px-2.5 py-1.5 text-xs font-semibold text-[#FDBA74] hover:bg-[#FB923C]/20"
                        >
                          <Eye size={13} /> Details
                        </button>
                        {!r.converted_case_id && (
                          <button
                            type="button"
                            title="Convert to formal case"
                            onClick={() => convertToCase(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-2 py-1.5 text-xs font-semibold text-[#FDE68A] hover:bg-[#FBBF24]/20"
                          >
                            <ArrowUpRight size={13} /> Case
                          </button>
                        )}
                        <button
                          type="button"
                          title={r.is_archived ? "Restore" : "Archive"}
                          onClick={() =>
                            patchReport(
                              r.id,
                              { is_archived: !r.is_archived },
                              r.is_archived ? "Report restored." : "Report archived."
                            )
                          }
                          className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:text-white"
                        >
                          {r.is_archived ? (
                            <RotateCcw size={14} />
                          ) : (
                            <Archive size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Delete report"
                          onClick={() => setConfirmDelete(r)}
                          className="rounded-lg border border-[#F43F5E]/30 p-1.5 text-[#FDA4AF] hover:bg-[#F43F5E]/15"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} />
      </div>

      {/* Report Details & Triage Modal */}
      <AdminModal
        open={Boolean(selectedReport)}
        title={selectedReport?.incident_type || "Report Details"}
        subtitle={`Report ID: ${selectedReport?.id}`}
        onClose={() => setSelectedReport(null)}
        maxWidth="max-w-3xl"
      >
        {selectedReport && (
          <div className="space-y-5 text-sm">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                Complete Incident Description
              </p>
              <p className="whitespace-pre-wrap break-words leading-6 text-[#CBD5E1]">
                {selectedReport.description}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white"
                >
                  <option value="submitted">Submitted</option>
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">Severity</label>
                <select
                  value={editSeverity}
                  onChange={(e) => setEditSeverity(e.target.value as PriorityLevel)}
                  className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">
                  Assign Lawyer
                </label>
                <select
                  value={assignLawyerId}
                  onChange={(e) => setAssignLawyerId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Unchanged / None</option>
                  {approvedLawyers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#CBD5E1]">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={editFlagged}
                  onChange={(e) => setEditFlagged(e.target.checked)}
                  className="accent-[#F43F5E]"
                />
                Flag as suspicious
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={editDuplicate}
                  onChange={(e) => setEditDuplicate(e.target.checked)}
                  className="accent-[#FBBF24]"
                />
                Mark as duplicate
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[#FDA4AF]">
                <input
                  type="checkbox"
                  checked={editHold}
                  onChange={(e) => setEditHold(e.target.checked)}
                  className="accent-[#F43F5E]"
                />
                Legal Hold
              </label>
            </div>

            {editFlagged && (
              <input
                value={editFlagReason}
                onChange={(e) => setEditFlagReason(e.target.value)}
                placeholder="Reason for flagging this report..."
                className="w-full rounded-xl border border-[#F43F5E]/35 bg-black/30 px-3.5 py-2.5 text-sm text-white"
              />
            )}

            <div>
              <label className="mb-1 block text-xs text-[#CBD5E1]">
                Administrative Comments
              </label>
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchReport(
                      selectedReport.id,
                      { mark_reviewed: true },
                      "Report marked as reviewed."
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-3 py-2 text-xs font-semibold text-[#FDE68A]"
                >
                  <CheckCircle2 size={14} /> Mark Reviewed
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchReport(
                      selectedReport.id,
                      { internal_status: "approved", mark_reviewed: true },
                      "Report approved."
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-300"
                >
                  <CheckCircle2 size={14} /> Approve
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchReport(
                      selectedReport.id,
                      { internal_status: "rejected", mark_reviewed: true },
                      "Report rejected."
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-3 py-2 text-xs font-semibold text-[#FDA4AF]"
                >
                  <XCircle size={14} /> Reject
                </button>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  patchReport(
                    selectedReport.id,
                    {
                      internal_status: editStatus,
                      severity: editSeverity,
                      admin_notes: editNotes,
                      is_flagged: editFlagged,
                      flag_reason: editFlagReason,
                      is_duplicate: editDuplicate,
                      legal_hold: editHold,
                      assigned_lawyer_id: assignLawyerId || undefined,
                    },
                    "Report changes saved."
                  )
                }
                className="hg-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-5 py-2 text-sm font-bold text-[#12060E]"
              >
                <Save size={15} /> Save
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      {confirmDelete && (
        <ConfirmReasonModal
          open={Boolean(confirmDelete)}
          title="Delete Cybercrime Report"
          description="Deleting a report removes it permanently. Reports protected under a legal hold cannot be deleted."
          confirmLabel="Delete Report"
          danger
          loading={saving}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={(r) => void deleteReport(r)}
        />
      )}
    </div>
  );
}
