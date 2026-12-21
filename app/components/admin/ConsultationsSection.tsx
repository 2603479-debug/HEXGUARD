"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";

type Appointment = {
  id: string;
  lawyer_id: string | null;
  client_name: string | null;
  lawyer_name: string | null;
  appointment_date: string | null;
  created_at: string | null;
  status: string | null;
};

type ConsultationData = {
  appointments: Appointment[];
  candidates: { id: string; full_name: string }[];
  candidatesTruncated: boolean;
  page: number;
  pageSize: number;
  filteredTotal: number;
  counts: { total: number; pending: number; confirmed: number; completed: number };
};

const FILTERS = ["all", "pending", "confirmed", "accepted", "completed", "rejected", "cancelled", "canceled"];
const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

function formatDate(value: string | null) {
  if (!value) return "Not specified";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Invalid date" : dateFormat.format(date);
}

function statusColor(status: string | null) {
  switch (status) {
    case "pending": return "border-amber-400/30 bg-amber-400/10 text-amber-200";
    case "confirmed":
    case "accepted":
    case "completed": return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
    case "rejected":
    case "canceled":
    case "cancelled": return "border-rose-400/30 bg-rose-400/10 text-rose-200";
    default: return "border-white/20 bg-white/5 text-slate-300";
  }
}

export default function ConsultationsSection({ refreshVersion }: { refreshVersion: number }) {
  const [data, setData] = useState<ConsultationData | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [lawyerId, setLawyerId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [reload, setReload] = useState(0);

  function startAssignment(row: Appointment) {
    setSelected(row);
    setLawyerId("");
    setReason("");
    setActionMessage("");
    setActionError("");
  }

  async function assignLawyer() {
    if (!selected || saving || !lawyerId || !reason.trim() ||
        reason.trim().length > 500 || selected.status !== "pending") return;
    setSaving(true);
    setActionError("");
    setActionMessage("");
    try {
      const response = await fetch("/api/admin/consultations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointment_id: selected.id,
          lawyer_id: lawyerId,
          expected_lawyer_id: selected.lawyer_id,
          reason: reason.trim(),
        }),
      });
      const body = await response.json();
      if (!response.ok || body.success !== true) {
        throw new Error(body.error || "Assignment failed.");
      }
      setSelected(null);
      setReason("");
      setLawyerId("");
      setActionMessage(body.message || "Lawyer assigned successfully.");
      setReload((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to assign lawyer. Refresh before retrying.");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(page), status });
        const response = await fetch(`/api/admin/consultations?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Unable to load consultations.");
        if (!controller.signal.aborted) setData(body as ConsultationData);
      } catch (err) {
        if (!controller.signal.aborted) {
          setData(null);
          setError(err instanceof Error ? err.message : "Unable to load consultations.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, status, refreshVersion, reload]);

  const query = search.trim().toLowerCase();
  const visible = (data?.appointments ?? []).filter((row) =>
    !query || [row.client_name, row.lawyer_name].some((name) => name?.toLowerCase().includes(query))
  );
  const lastPage = Math.max(1, Math.ceil((data?.filteredTotal ?? 0) / (data?.pageSize ?? 50)));
  const metrics = [
    { title: "Total requests", value: data?.counts.total },
    { title: "Pending", value: data?.counts.pending },
    { title: "Confirmed", value: data?.counts.confirmed },
    { title: "Completed", value: data?.counts.completed },
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-start gap-3">
        <CalendarDays className="mt-1 shrink-0 text-[#FBBF24]" size={25} />
        <div>
          <h2 className="text-xl font-bold">Consultation requests</h2>
          <p className="mt-1 text-sm text-slate-300">Manage pending lawyer assignments. Dates and times are in Pakistan Standard Time.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.title} className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-5">
            <p className="text-xs font-semibold text-slate-300">{metric.title}</p>
            <p className="mt-2 text-3xl font-black text-[#FDE68A]">
              {loading ? "..." : metric.value ?? "—"}
            </p>
          </div>
        ))}
      </div>

      {actionMessage && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">{actionMessage}</p>}
      {selected && (
        <form onSubmit={(event) => { event.preventDefault(); void assignLawyer(); }}
          className="space-y-4 rounded-2xl border border-[#FB923C]/40 bg-[#240B1A]/90 p-5">
          <div>
            <h3 className="text-lg font-bold text-[#FDE68A]">{selected.lawyer_id ? "Assign / open chat" : "Assign lawyer and open chat"}</h3>
            <p className="mt-1 text-sm text-slate-300">Client: {selected.client_name || "Unknown client"} · {formatDate(selected.appointment_date)}</p>
            <p className="mt-1 text-sm text-slate-300">Current lawyer: {selected.lawyer_name || "Not assigned"}</p>
          </div>
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Choose an approved lawyer
            <select required disabled={saving || loading} value={lawyerId} onChange={(e) => setLawyerId(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#12060E] p-3 text-sm text-white">
              <option value="">Select a lawyer</option>
              {(data?.candidates ?? []).map((lawyer) => (
                <option key={lawyer.id} value={lawyer.id}>{lawyer.full_name}{lawyer.id === selected.lawyer_id ? " (current lawyer)" : ""}</option>
              ))}
            </select>
          </label>
          {!loading && !(data?.candidates ?? []).length &&
            <p className="text-sm text-amber-200">No approved, active lawyer profiles found.</p>}
          {data?.candidatesTruncated && <p className="text-xs text-amber-200">Only the first 200 approved listings are available in this selector.</p>}
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Administrative reason
            <textarea required disabled={saving} maxLength={500} rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for assignment (do not include private case details)"
              className="rounded-xl border border-white/15 bg-[#12060E] p-3 text-sm text-white" />
          </label>
          <p className="text-xs text-slate-300">Confirming assignment opens a private consultation chat. Choose the current lawyer to activate a chat for an existing assignment. Reassigning creates a new room. The appointment remains pending.</p>
          {actionError && <p role="alert" className="text-sm text-rose-200">{actionError}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit"
              disabled={saving || loading || !lawyerId || !reason.trim() || !(data?.candidates ?? []).some((lawyer) => lawyer.id === lawyerId)}
              className="rounded-xl bg-[#FBBF24] px-4 py-2.5 text-sm font-bold text-[#12060E] hover:bg-[#FDE68A] disabled:opacity-50">
              {saving ? "Saving..." : "Confirm assignment and open chat"}
            </button>
            <button type="button" disabled={saving} onClick={() => { setSelected(null); setActionError(""); }}
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70">
        <div className="flex flex-wrap items-end gap-3 border-b border-white/10 p-4">
          <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-xs font-semibold text-slate-300">
            Search names on this page
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Client or lawyer name"
              className="rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]" />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-300">
            Status (all requests)
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-xl border border-white/15 bg-[#12060E] px-3 py-2.5 text-sm capitalize text-white">
              {FILTERS.map((value) => <option key={value} value={value}>{value === "all" ? "All statuses" : value}</option>)}
            </select>
          </label>
        </div>

        {loading ? (
          <div role="status" className="flex items-center justify-center gap-2 p-12 text-sm text-slate-300">
            <Loader2 size={20} className="animate-spin text-[#FB923C]" /> Loading consultation requests...
          </div>
        ) : error ? (
          <p role="alert" className="p-6 text-sm text-rose-200">{error} Use Refresh to try again.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-white/10 bg-black/20 text-xs uppercase tracking-wide text-slate-300">
                  <tr>{["Client", "Lawyer", "Appointment", "Status", "Requested on", "Action"].map((label) =>
                    <th key={label} scope="col" className="px-5 py-4">{label}</th>
                  )}</tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {visible.map((row) => (
                    <tr key={row.id} className="hover:bg-white/5">
                      <td className="px-5 py-4 font-medium">{row.client_name || "Unknown client"}</td>
                      <td className="px-5 py-4">{row.lawyer_name || "Unknown lawyer"}</td>
                      <td className="px-5 py-4 text-slate-300">{formatDate(row.appointment_date)}</td>
                      <td className="px-5 py-4"><span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusColor(row.status)}`}>{row.status ?? "Not specified"}</span></td>
                      <td className="px-5 py-4 text-slate-300">{formatDate(row.created_at)}</td>
                      <td className="px-5 py-4">
                        {row.status === "pending" ? (
                          <button type="button" disabled={saving} onClick={() => startAssignment(row)}
                            className="whitespace-nowrap rounded-lg border border-[#FB923C]/40 px-3 py-2 text-xs font-semibold text-[#FDE68A] hover:bg-[#FB923C]/15 disabled:opacity-50">
                            {row.lawyer_id ? "Assign / chat" : "Assign"}
                          </button>
                        ) : <span className="text-xs text-slate-400">—</span>}
                      </td>
                    </tr>
                  ))}
                  {!visible.length && (
                    <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-300">No matching consultation requests.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-4 text-xs text-slate-300">
              <span>Page {page} · {data?.filteredTotal ?? 0} filtered requests · {visible.length} shown</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-white/15 px-3 py-2 hover:bg-white/10 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-white/15 px-3 py-2 hover:bg-white/10 disabled:opacity-40">Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
