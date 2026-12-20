"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Briefcase,
  Download,
  Eye,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import type {
  AdminCaseRecord,
  AdminLawyerRecord,
  CaseActivityLog,
  CaseStatus,
  PriorityLevel,
} from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
  AdminModal,
  ConfirmReasonModal,
  Pagination,
  TableSkeleton,
  downloadJson,
  formatDate,
  formatDateTime,
} from "./AdminUI";

const CASE_STATUSES: CaseStatus[] = [
  "pending",
  "under_review",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
];

const PRIORITIES: PriorityLevel[] = ["low", "medium", "high", "critical"];

export default function CasesSection({
  lawyers,
  onToast,
  onChanged,
}: {
  lawyers: AdminLawyerRecord[];
  onToast: (type: "success" | "error", text: string) => void;
  onChanged: () => void;
}) {
  const [cases, setCases] = useState<AdminCaseRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [archivedFilter, setArchivedFilter] = useState("active");

  const [activeCase, setActiveCase] = useState<AdminCaseRecord | null>(null);
  const [timeline, setTimeline] = useState<CaseActivityLog[]>([]);
  const [legalNotes, setLegalNotes] = useState<
    Array<{ id: string; note: string; created_at: string }>
  >([]);
  const [editStatus, setEditStatus] = useState<CaseStatus>("pending");
  const [editPriority, setEditPriority] = useState<PriorityLevel>("medium");
  const [editLawyerId, setEditLawyerId] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editHold, setEditHold] = useState(false);
  const [editReason, setEditReason] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<AdminCaseRecord | null>(null);

  const pageSize = 12;
  const approvedLawyers = lawyers.filter(
    (l) => l.verification_status === "approved" && l.account_status !== "suspended"
  );

  const loadCases = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        status: statusFilter,
        priority: priorityFilter,
        archived: archivedFilter,
        page: String(page),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/admin/cases?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load cases.");
      setCases(json.cases ?? []);
      setTotal(json.total ?? 0);
      setMigrationRequired(Boolean(json.migrationRequired));
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load cases."
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, archivedFilter, page, onToast]);

  useEffect(() => {
    loadCases();
  }, [loadCases]);

  async function openInvestigation(c: AdminCaseRecord) {
    setActiveCase(c);
    setEditStatus(c.status);
    setEditPriority(c.priority);
    setEditLawyerId(c.assigned_lawyer_id || "");
    setEditNotes(c.confidential_notes || "");
    setEditHold(c.legal_hold);
    setEditReason("");
    setTimeline([]);
    setLegalNotes([]);

    try {
      const res = await fetch(
        `/api/admin/cases/${c.id}/timeline?source=${c.source}`
      );
      if (res.ok) {
        const json = await res.json();
        setTimeline(json.timeline ?? []);
        setLegalNotes(json.legalNotes ?? []);
      }
    } catch {
      // Non-fatal
    }
  }

  async function saveInvestigationChanges() {
    if (!activeCase) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeCase.id,
          source: activeCase.source,
          status: editStatus,
          priority: editPriority,
          assigned_lawyer_id: editLawyerId || null,
          confidential_notes: editNotes,
          legal_hold: editHold,
          reason: editReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save case.");
      onToast("success", json.message || "Case updated.");
      setActiveCase(null);
      await loadCases();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(c: AdminCaseRecord) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: c.id,
          source: c.source,
          is_archived: !c.is_archived,
          reason: !c.is_archived ? "Archived by administrator" : "Reopened by administrator",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed.");
      onToast(
        "success",
        !c.is_archived ? "Case archived." : "Case reopened."
      );
      await loadCases();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Action failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCase(reason: string) {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cases", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: confirmDelete.id, reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      onToast("success", json.message);
      setConfirmDelete(null);
      await loadCases();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  }

  function exportCaseSummary(c: AdminCaseRecord) {
    downloadJson(
      `hexguard-case-${c.case_number || c.id.slice(0, 8)}.json`,
      {
        caseNumber: c.case_number,
        title: c.title,
        category: c.category,
        status: c.status,
        priority: c.priority,
        platform: c.platform,
        incidentDate: c.incident_date,
        complainant: { name: c.complainant_name, email: c.complainant_email },
        assignedLawyer: c.assigned_lawyer_name,
        legalHold: c.legal_hold,
        description: c.description,
        timeline,
        exportedAt: new Date().toISOString(),
      }
    );
    onToast("success", "Case summary exported.");
  }

  return (
    <div className="space-y-5">
      {migrationRequired && (
        <div className="rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-3.5 text-xs text-[#FEF3C7]">
          Displaying live cases directly from <code>cyber_reports</code>. Run{" "}
          <code>supabase/migrations/20261221_hexguard_admin_portal.sql</code> to
          unlock formal <code>admin_cases</code>, confidential notes, legal
          holds, priorities, and full activity timelines.
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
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
              placeholder="Search case #, title, complainant, lawyer..."
              className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC] outline-none"
          >
            <option value="all">All Statuses</option>
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC] outline-none"
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={archivedFilter}
              onChange={(e) => {
                setArchivedFilter(e.target.value);
                setPage(1);
              }}
              className="flex-1 rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC] outline-none"
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="all">All</option>
            </select>
            <button
              type="button"
              onClick={loadCases}
              className="rounded-xl border border-white/15 bg-white/5 px-3 text-[#F8FAFC] hover:border-[#FB923C]/50"
              aria-label="Refresh cases"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* Cases Table */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : cases.length === 0 ? (
          <AdminEmptyState
            icon={<Briefcase size={34} />}
            title="No cases match your filters"
            description="Convert valid cybercrime reports into cases or adjust your filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#CBD5E1]/70">
                  <th className="py-3 pr-4">Case</th>
                  <th className="py-3 pr-4">Complainant</th>
                  <th className="py-3 pr-4">Assigned Lawyer</th>
                  <th className="py-3 pr-4">Priority</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Submitted</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {cases.map((c) => (
                  <tr key={c.id} className="transition hover:bg-[#3D1028]/35">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#F8FAFC]">
                          {c.title}
                        </span>
                        {c.legal_hold && (
                          <span
                            title="Legal hold active"
                            className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2 py-0.5 text-[10px] text-[#FDA4AF]"
                          >
                            <Lock size={10} /> HOLD
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#CBD5E1]/65">
                        {c.case_number || c.id.slice(0, 8)} · {c.platform || "N/A"}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs">
                      <p className="font-medium text-[#F8FAFC]">
                        {c.complainant_name || "Client"}
                      </p>
                      <p className="text-[#CBD5E1]/60">
                        {c.complainant_email || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#FDE68A]">
                      {c.assigned_lawyer_name || (
                        <span className="text-[#CBD5E1]/50">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={c.priority} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={c.status} />
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#CBD5E1]/75">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openInvestigation(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FB923C]/35 bg-[#FB923C]/12 px-2.5 py-1.5 text-xs font-semibold text-[#FDBA74] hover:bg-[#FB923C]/20"
                        >
                          <Eye size={13} /> Investigate
                        </button>
                        <button
                          type="button"
                          title="Export case summary"
                          onClick={() => exportCaseSummary(c)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:text-[#FBBF24]"
                        >
                          <Download size={14} />
                        </button>
                        {c.source === "admin_cases" && (
                          <>
                            <button
                              type="button"
                              title={c.is_archived ? "Reopen" : "Archive"}
                              onClick={() => toggleArchive(c)}
                              className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:text-white"
                            >
                              {c.is_archived ? (
                                <RotateCcw size={14} />
                              ) : (
                                <Archive size={14} />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Delete case"
                              onClick={() => setConfirmDelete(c)}
                              className="rounded-lg border border-[#F43F5E]/30 p-1.5 text-[#FDA4AF] hover:bg-[#F43F5E]/15"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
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

      {/* Case Investigation Modal */}
      <AdminModal
        open={Boolean(activeCase)}
        title={`Case Investigation: ${activeCase?.case_number || ""}`}
        subtitle={activeCase?.title}
        onClose={() => setActiveCase(null)}
        maxWidth="max-w-4xl"
      >
        {activeCase && (
          <div className="space-y-6 text-sm">
            {/* Complainant & Case Metadata */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                  Complainant Details
                </p>
                <p className="font-semibold text-[#F8FAFC]">
                  {activeCase.complainant_name || "Unknown Client"}
                </p>
                <p className="text-xs text-[#CBD5E1]/75">
                  {activeCase.complainant_email || "Email unavailable"}
                </p>
                <p className="mt-2 break-all text-[11px] text-[#CBD5E1]/50">
                  User ID: {activeCase.user_id || "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                  Case Metadata
                </p>
                <p className="text-xs text-[#CBD5E1]">
                  Category: <strong className="text-[#F8FAFC]">{activeCase.category}</strong>
                </p>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Platform: <strong className="text-[#F8FAFC]">{activeCase.platform || "N/A"}</strong>
                </p>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Incident Date:{" "}
                  <strong className="text-[#F8FAFC]">
                    {formatDate(activeCase.incident_date)}
                  </strong>
                </p>
              </div>
            </div>

            {/* Description & Evidence */}
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                Incident Description
              </p>
              <p className="whitespace-pre-wrap break-words leading-6 text-[#CBD5E1]">
                {activeCase.description}
              </p>

              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                  Attached Evidence ({activeCase.evidence_urls.length})
                </p>
                {activeCase.evidence_urls.length === 0 ? (
                  <p className="text-xs text-[#CBD5E1]/60">
                    No attached evidence files recorded for this case.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {activeCase.evidence_urls.map((url, idx) => (
                      <li key={idx}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#FBBF24] underline hover:text-white"
                        >
                          Evidence File #{idx + 1}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Administrative Decision Controls */}
            <div className="rounded-2xl border border-[#FB923C]/25 bg-[#3D1028]/35 p-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                Administrative Decisions
              </p>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#CBD5E1]">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CaseStatus)}
                    className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
                  >
                    {CASE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#CBD5E1]">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#CBD5E1]">
                    Assigned Lawyer
                  </label>
                  <select
                    value={editLawyerId}
                    onChange={(e) => setEditLawyerId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
                  >
                    <option value="">Unassigned</option>
                    {approvedLawyers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">
                  Confidential Administrative Notes
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={3}
                  placeholder="Visible to administrators only..."
                  className="w-full rounded-xl border border-white/15 bg-[#12060E]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#FDA4AF]">
                  <input
                    type="checkbox"
                    checked={editHold}
                    onChange={(e) => setEditHold(e.target.checked)}
                    className="accent-[#F43F5E]"
                  />
                  <Lock size={13} />
                  Preserve under Legal Hold (blocks deletion)
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#CBD5E1]">
                  Reason / Decision Summary (sent to complainant if status changes)
                </label>
                <input
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Optional note recorded in timeline & audit log"
                  className="w-full rounded-xl border border-white/15 bg-[#12060E]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => exportCaseSummary(activeCase)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  Export Summary
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveInvestigationChanges}
                  className="hg-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-5 py-2 text-sm font-bold text-[#12060E] disabled:opacity-50"
                >
                  <Save size={15} />
                  {saving ? "Saving..." : "Save Decisions"}
                </button>
              </div>
            </div>

            {/* Timeline & Lawyer Notes */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                  Case Activity Timeline
                </p>
                {timeline.length === 0 ? (
                  <p className="text-xs text-[#CBD5E1]/60">
                    No activity timeline entries recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {timeline.map((t) => (
                      <div key={t.id} className="border-l-2 border-[#FB923C]/50 pl-3 text-xs">
                        <p className="font-semibold text-[#F8FAFC]">{t.action}</p>
                        {t.note && <p className="text-[#CBD5E1]/80">{t.note}</p>}
                        <p className="text-[11px] text-[#CBD5E1]/50">
                          {formatDateTime(t.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                  Lawyer Legal Notes ({legalNotes.length})
                </p>
                {legalNotes.length === 0 ? (
                  <p className="text-xs text-[#CBD5E1]/60">
                    No lawyer notes added yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {legalNotes.map((n) => (
                      <div key={n.id} className="rounded-lg bg-white/5 p-2.5 text-xs">
                        <p className="whitespace-pre-wrap text-[#CBD5E1]">{n.note}</p>
                        <p className="mt-1 text-[10px] text-[#CBD5E1]/50">
                          {formatDateTime(n.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      {confirmDelete && (
        <ConfirmReasonModal
          open={Boolean(confirmDelete)}
          title={`Delete Case ${confirmDelete.case_number || ""}`}
          description="Cases under legal hold cannot be deleted. Soft-deleted cases are archived and removed from the active queue."
          confirmLabel="Delete Case"
          danger
          loading={saving}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={(r) => void handleDeleteCase(r)}
        />
      )}
    </div>
  );
}
