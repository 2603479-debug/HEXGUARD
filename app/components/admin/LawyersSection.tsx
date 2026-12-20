"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  Scale,
  Search,
  Trash2,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import type { AdminLawyerRecord } from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
  AdminModal,
  ConfirmReasonModal,
  formatDate,
} from "./AdminUI";

export default function LawyersSection({
  lawyers,
  loading,
  onToast,
  onChanged,
}: {
  lawyers: AdminLawyerRecord[];
  loading: boolean;
  onToast: (type: "success" | "error", text: string) => void;
  onChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [saving, setSaving] = useState(false);

  const [reassignSource, setReassignSource] = useState<AdminLawyerRecord | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState("");

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onRun: (reason: string) => Promise<void>;
  } | null>(null);

  const approvedLawyers = lawyers.filter(
    (l) => l.verification_status === "approved" && l.account_status !== "suspended"
  );

  const filtered = lawyers.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      [l.full_name, l.specialization, l.city, l.bar_council, l.bar_registration_number]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    const matchesStatus =
      statusFilter === "all" ||
      (l.verification_status || "pending") === statusFilter;
    return matchesQ && matchesStatus;
  });

  async function patchLawyer(id: string, body: Record<string, unknown>, okMsg: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/lawyers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      onToast("success", okMsg);
      setConfirmState(null);
      setReassignSource(null);
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FB923C]"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, city, specialization, Bar Council..."
            className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-[#FB923C]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-white"
        >
          <option value="all">All Verification Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          icon={<Scale size={34} />}
          title="No lawyers found"
          description="Lawyer profiles submitted through the registration portal will appear here."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filtered.map((lawyer) => (
            <article
              key={lawyer.id}
              className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">
                    {lawyer.full_name}
                  </h3>
                  <p className="text-sm font-medium text-[#FB923C]">
                    {lawyer.specialization || "General Legal Practice"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1]/65">
                    {lawyer.city || "City not provided"} · Applied{" "}
                    {formatDate(lawyer.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <AdminBadge value={lawyer.verification_status || "pending"} />
                  {lawyer.account_status === "suspended" && (
                    <AdminBadge value="suspended" />
                  )}
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <p className="text-[#CBD5E1]/55">Bar Council</p>
                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                    {lawyer.bar_council || "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <p className="text-[#CBD5E1]/55">Registration #</p>
                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                    {lawyer.bar_registration_number || "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <p className="text-[#CBD5E1]/55">Education / Experience</p>
                  <p className="mt-0.5 font-medium text-[#F8FAFC]">
                    {lawyer.education || "—"}
                    {lawyer.experience_years !== null
                      ? ` · ${lawyer.experience_years} yrs`
                      : ""}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <p className="text-[#CBD5E1]/55">Workload</p>
                  <p className="mt-0.5 font-medium text-[#FBBF24]">
                    {lawyer.assigned_cases_count} assigned ·{" "}
                    {lawyer.completed_cases_count} completed
                  </p>
                </div>
              </div>

              {lawyer.introduction && (
                <p className="mt-4 line-clamp-3 text-xs leading-5 text-[#CBD5E1]/80">
                  {lawyer.introduction}
                </p>
              )}

              {lawyer.verification_docs_url && (
                <a
                  href={lawyer.verification_docs_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] underline"
                >
                  <ExternalLink size={13} /> Review Verification Documents
                </a>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                {lawyer.verification_status !== "approved" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: `Approve ${lawyer.full_name}`,
                        description:
                          "Confirm that you have independently verified this lawyer's credentials with the relevant Bar Council.",
                        confirmLabel: "Approve Lawyer",
                        onRun: (reason) =>
                          patchLawyer(
                            lawyer.id,
                            { verification_status: "approved", reason },
                            `${lawyer.full_name} approved.`
                          ),
                      })
                    }
                    className="hg-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-3.5 py-2 text-xs font-bold text-[#12060E]"
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                )}

                {lawyer.verification_status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: `Reject ${lawyer.full_name}`,
                        description:
                          "This lawyer will not appear in the verified directory or receive new case assignments.",
                        confirmLabel: "Reject Application",
                        danger: true,
                        onRun: (reason) =>
                          patchLawyer(
                            lawyer.id,
                            { verification_status: "rejected", reason },
                            `${lawyer.full_name} rejected.`
                          ),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-3.5 py-2 text-xs font-semibold text-[#FDA4AF]"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title:
                        lawyer.account_status === "suspended"
                          ? `Reactivate ${lawyer.full_name}`
                          : `Suspend ${lawyer.full_name}`,
                      description:
                        lawyer.account_status === "suspended"
                          ? "Restore this lawyer's active status on HexGuard."
                          : "Temporarily prevent this lawyer from accessing cases.",
                      confirmLabel:
                        lawyer.account_status === "suspended"
                          ? "Reactivate"
                          : "Suspend",
                      danger: lawyer.account_status !== "suspended",
                      onRun: (reason) =>
                        patchLawyer(
                          lawyer.id,
                          {
                            account_status:
                              lawyer.account_status === "suspended"
                                ? "active"
                                : "suspended",
                            reason,
                          },
                          "Lawyer status updated."
                        ),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  {lawyer.account_status === "suspended" ? (
                    <>
                      <UserCheck size={14} /> Reactivate
                    </>
                  ) : (
                    <>
                      <UserX size={14} /> Suspend
                    </>
                  )}
                </button>

                {lawyer.assigned_cases_count > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setReassignSource(lawyer);
                      setReassignTargetId("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-3 py-2 text-xs font-semibold text-[#FDE68A]"
                  >
                    <ArrowLeftRight size={14} /> Reassign Cases
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: `Remove ${lawyer.full_name}`,
                      description:
                        "Lawyers with active assigned cases cannot be removed until those cases are reassigned.",
                      confirmLabel: "Delete Profile",
                      danger: true,
                      onRun: async (reason) => {
                        setSaving(true);
                        try {
                          const res = await fetch("/api/admin/lawyers", {
                            method: "DELETE",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: lawyer.id, reason }),
                          });
                          const json = await res.json();
                          if (!res.ok)
                            throw new Error(json.error || "Delete failed.");
                          onToast("success", json.message);
                          setConfirmState(null);
                          onChanged();
                        } catch (err) {
                          onToast(
                            "error",
                            err instanceof Error ? err.message : "Delete failed."
                          );
                        } finally {
                          setSaving(false);
                        }
                      },
                    })
                  }
                  className="ml-auto inline-flex items-center gap-1 rounded-xl border border-[#F43F5E]/30 px-2.5 py-2 text-xs text-[#FDA4AF] hover:bg-[#F43F5E]/15"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reassign Cases Modal */}
      <AdminModal
        open={Boolean(reassignSource)}
        title={`Reassign Cases from ${reassignSource?.full_name || ""}`}
        subtitle="Move all currently assigned cases to another approved lawyer."
        onClose={() => setReassignSource(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <select
            value={reassignTargetId}
            onChange={(e) => setReassignTargetId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#190713] px-3.5 py-2.5 text-sm text-white"
          >
            <option value="">Choose target approved lawyer...</option>
            {approvedLawyers
              .filter((l) => l.id !== reassignSource?.id)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.full_name} ({l.assigned_cases_count} assigned)
                </option>
              ))}
          </select>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReassignSource(null)}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-[#CBD5E1]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!reassignTargetId || saving}
              onClick={() =>
                reassignSource &&
                patchLawyer(
                  reassignSource.id,
                  { reassign_to_lawyer_id: reassignTargetId },
                  "Cases reassigned successfully."
                )
              }
              className="rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-5 py-2 text-sm font-bold text-[#12060E] disabled:opacity-45"
            >
              Reassign All
            </button>
          </div>
        </div>
      </AdminModal>

      {confirmState && (
        <ConfirmReasonModal
          open
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          danger={confirmState.danger}
          loading={saving}
          onCancel={() => setConfirmState(null)}
          onConfirm={(r) => void confirmState.onRun(r)}
        />
      )}
    </div>
  );
}
