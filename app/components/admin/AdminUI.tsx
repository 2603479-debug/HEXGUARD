"use client";

import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from "lucide-react";

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  // Mitigate CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
) {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminBadge({ value }: { value: string | null | undefined }) {
  const raw = (value || "unknown").toLowerCase().replaceAll("_", " ");
  let classes =
    "border-white/15 bg-white/5 text-slate-200";

  if (
    [
      "active",
      "approved",
      "resolved",
      "completed",
      "success",
      "low",
    ].includes(raw)
  ) {
    classes = "border-emerald-400/35 bg-emerald-500/12 text-emerald-300";
  } else if (
    ["pending", "submitted", "under review", "medium", "warning"].includes(raw)
  ) {
    classes = "border-[#FBBF24]/35 bg-[#FBBF24]/12 text-[#FDE68A]";
  } else if (["in progress", "high", "info"].includes(raw)) {
    classes = "border-[#FB923C]/35 bg-[#FB923C]/12 text-[#FDBA74]";
  } else if (
    [
      "rejected",
      "blocked",
      "suspended",
      "critical",
      "soft deleted",
      "deleted",
      "flagged",
    ].includes(raw)
  ) {
    classes = "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]";
  } else if (["closed", "archived"].includes(raw)) {
    classes = "border-slate-400/30 bg-slate-500/12 text-slate-300";
  } else if (raw === "admin") {
    classes = "border-[#FBBF24]/45 bg-gradient-to-r from-[#FB923C]/20 to-[#F43F5E]/20 text-[#FEF08A]";
  } else if (raw === "lawyer") {
    classes = "border-[#FB923C]/35 bg-[#3D1028]/80 text-[#FDBA74]";
  }

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${classes}`}
    >
      {raw}
    </span>
  );
}

export function AdminStatCard({
  label,
  value,
  icon,
  accent = "orange",
  sublabel,
  onClick,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  accent?: "orange" | "gold" | "rose" | "emerald";
  sublabel?: string;
  onClick?: () => void;
}) {
  const accentMap = {
    orange: "border-[#FB923C]/25 hover:border-[#FB923C]/55 text-[#FB923C]",
    gold: "border-[#FBBF24]/25 hover:border-[#FBBF24]/55 text-[#FBBF24]",
    rose: "border-[#F43F5E]/25 hover:border-[#F43F5E]/55 text-[#F43F5E]",
    emerald: "border-emerald-400/25 hover:border-emerald-400/55 text-emerald-400",
  };
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`hg-card group w-full rounded-2xl border bg-[#240B1A]/70 p-5 text-left shadow-lg shadow-black/25 backdrop-blur-xl ${accentMap[accent]} ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-[#CBD5E1]/75">
          {label}
        </span>
        <span className="rounded-xl border border-white/10 bg-white/[0.06] p-2 transition group-hover:scale-110">
          {icon}
        </span>
      </div>
      <p className="text-3xl font-black text-[#F8FAFC]">{value}</p>
      {sublabel && (
        <p className="mt-1.5 text-xs text-[#CBD5E1]/65">{sublabel}</p>
      )}
    </Tag>
  );
}

export function AdminModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = "max-w-2xl",
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`hg-scale-in flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-3xl border border-[#FB923C]/30 bg-[#1A0814] shadow-2xl shadow-black/60`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-[#3D1028]/45 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-[#F8FAFC]">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#CBD5E1]/75">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] transition hover:border-[#F43F5E]/50 hover:bg-[#F43F5E]/15 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmReasonModal({
  open,
  title,
  description,
  confirmLabel,
  danger = false,
  requireReason = true,
  requirePhrase,
  loading = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  requireReason?: boolean;
  requirePhrase?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string, phrase: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [phrase, setPhrase] = useState("");

  if (!open) return null;

  const canConfirm =
    !loading &&
    (!requireReason || reason.trim().length > 0) &&
    (!requirePhrase || phrase.trim() === requirePhrase);

  return (
    <AdminModal
      open={open}
      title={title}
      onClose={() => {
        setReason("");
        setPhrase("");
        onCancel();
      }}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div
          className={`flex gap-3 rounded-2xl border p-4 text-sm ${
            danger
              ? "border-[#F43F5E]/40 bg-[#F43F5E]/12 text-[#FECDD3]"
              : "border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FEF3C7]"
          }`}
        >
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <p className="leading-6">{description}</p>
        </div>

        {requireReason && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
              Reason (recorded in immutable audit log) *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Document why this administrative action is being taken..."
              className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
            />
          </div>
        )}

        {requirePhrase && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#FDA4AF]">
              Type &quot;{requirePhrase}&quot; to confirm *
            </label>
            <input
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              placeholder={requirePhrase}
              className="w-full rounded-xl border border-[#F43F5E]/40 bg-black/35 px-3.5 py-2.5 text-sm text-[#F8FAFC] outline-none focus:border-[#F43F5E]"
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setReason("");
              setPhrase("");
              onCancel();
            }}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-[#CBD5E1] transition hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              onConfirm(reason.trim(), phrase.trim());
              setReason("");
              setPhrase("");
            }}
            className={`hg-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45 ${
              danger
                ? "bg-[#F43F5E] text-white hover:bg-[#FB7185]"
                : "bg-gradient-to-r from-[#FB923C] to-[#FBBF24] text-[#12060E]"
            }`}
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </AdminModal>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-[#CBD5E1]">
      <span>
        Showing{" "}
        <strong className="text-[#F8FAFC]">
          {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}
        </strong>{" "}
        of <strong className="text-[#F8FAFC]">{total}</strong>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 transition hover:border-[#FB923C]/50 hover:text-white disabled:opacity-40"
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <span className="px-2">
          Page <strong className="text-[#FBBF24]">{page}</strong> / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 transition hover:border-[#FB923C]/50 hover:text-white disabled:opacity-40"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 animate-pulse rounded-xl border border-white/5 bg-white/[0.05]"
        />
      ))}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#FB923C]/25 bg-black/20 px-6 py-12 text-center">
      <div className="hg-icon-bob mb-3 flex justify-center text-[#FB923C]/80">
        {icon}
      </div>
      <p className="text-base font-semibold text-[#F8FAFC]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#CBD5E1]/65">
        {description}
      </p>
    </div>
  );
}
