"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Scale,
  Search,
  XCircle,
} from "lucide-react";
import type { AdminLawyerRecord } from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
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

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onRun: (reason: string) => Promise<void>;
  } | null>(null);

  const filtered = lawyers.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      [l.full_name, l.specialization, l.city, l.bar_council, l.bar_registration_number]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    const matchesStatus =
      statusFilter === "all" ||
      l.verification_status === statusFilter;
    return matchesQ && matchesStatus;
  });

  async function reviewLawyer(
    lawyer: AdminLawyerRecord,
    decision: "approved" | "rejected",
    reason: string
  ) {
    if (saving) return;
    const reviewReason = reason.trim();
    if (reviewReason.length < 5 || reviewReason.length > 500) {
      onToast("error", "Enter a review reason of 5 to 500 characters.");
      return;
    }

    // Send the exact reviewed record, including null values. The database
    // compares this snapshot with the locked application before changing it.
    const reviewed_details = {
      user_id: lawyer.user_id,
      full_name: lawyer.full_name,
      bar_council: lawyer.bar_council,
      bar_registration_number: lawyer.bar_registration_number,
      education: lawyer.education,
      specialization: lawyer.specialization,
      city: lawyer.city,
      experience_years: lawyer.experience_years,
      introduction: lawyer.introduction,
      verification_docs_url: lawyer.verification_docs_url,
    };

    setSaving(true);
    try {
      const res = await fetch("/api/admin/lawyers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: lawyer.id,
          verification_status: decision,
          reason: reviewReason,
          reviewed_details,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.success !== true) {
        throw new Error(json.error || "Verification decision failed.");
      }
      onToast("success", json.message || "Verification decision saved.");
      setConfirmState(null);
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
                  <AdminBadge value={lawyer.verification_status || "unknown"} />  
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
                <p className="mt-4 whitespace-pre-wrap break-words text-xs leading-5 text-[#CBD5E1]/80">
                  {lawyer.introduction}
                </p>
              )}

              {lawyer.verification_docs_url?.startsWith("https://") && (
                <a
                  href={lawyer.verification_docs_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] underline"
                >
                  <ExternalLink size={13} /> Review Verification Documents        
                </a>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                {lawyer.verification_status === "pending" &&
                lawyer.account_status === "active" &&
                lawyer.user_id ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        setConfirmState({
                          title: `Approve ${lawyer.full_name}`,
                          description:
                            "Confirm that you independently verified these credentials with the relevant Bar Council. Enter the reason and verification reference. Do not approve a fictional or unverified lawyer.",
                          confirmLabel: "Approve Lawyer",
                          onRun: (reason) =>
                            reviewLawyer(lawyer, "approved", reason),
                        })
                      }
                      className="hg-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-3.5 py-2 text-xs font-bold text-[#12060E] disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        setConfirmState({
                          title: `Reject ${lawyer.full_name}`,
                          description:
                            "Reject this pending application. The applicant will retain the client role. Enter a reason for your decision.",
                          confirmLabel: "Reject Application",
                          danger: true,
                          onRun: (reason) =>
                            reviewLawyer(lawyer, "rejected", reason),
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-3.5 py-2 text-xs font-semibold text-[#FDA4AF] disabled:opacity-50"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#CBD5E1]/65">
                    Only active, pending applications can be reviewed here.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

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
