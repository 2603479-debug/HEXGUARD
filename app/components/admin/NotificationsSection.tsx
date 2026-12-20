"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Bell,
  Megaphone,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import type {
  AdminNotificationRecord,
  AnnouncementRecord,
} from "@/lib/admin-types";
import { AdminBadge, TableSkeleton, formatDateTime } from "./AdminUI";

export default function NotificationsSection({
  onToast,
}: {
  onToast: (type: "success" | "error", text: string) => void;
}) {
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [recipients, setRecipients] = useState<
    Array<{ id: string; full_name: string; role: string }>
  >([]);
  const [annMigrationRequired, setAnnMigrationRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [mode, setMode] = useState<
    "announcement" | "direct" | "all_lawyers" | "all_users"
  >("announcement");
  const [recipientId, setRecipientId] = useState("");
  const [targetRole, setTargetRole] = useState<"all" | "client" | "lawyer">("all");
  const [severity, setSeverity] = useState<"info" | "warning" | "critical" | "success">("info");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load notifications.");
      setNotifications(json.notifications ?? []);
      setAnnouncements(json.announcements ?? []);
      setRecipients(json.recipients ?? []);
      setAnnMigrationRequired(Boolean(json.announcementsMigrationRequired));
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          recipient_id: mode === "direct" ? recipientId : undefined,
          target_role: mode === "announcement" ? targetRole : undefined,
          severity,
          title: title.trim(),
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Send failed.");
      onToast("success", json.message || "Sent successfully.");
      setTitle("");
      setMessage("");
      await loadData();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Send failed.");
    } finally {
      setSending(false);
    }
  }

  async function archiveAnnouncement(id: string, next: boolean) {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_archived: next }),
    });
    const json = await res.json();
    if (res.ok) {
      onToast("success", json.message);
      await loadData();
    } else {
      onToast("error", json.error || "Update failed.");
    }
  }

  async function deleteAnnouncement(id: string) {
    const res = await fetch("/api/admin/notifications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const json = await res.json();
    if (res.ok) {
      onToast("success", json.message);
      await loadData();
    } else {
      onToast("error", json.error || "Delete failed.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="space-y-4 rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-6 backdrop-blur-xl lg:col-span-2 h-fit"
      >
        <div className="flex items-center gap-2.5">
          <Megaphone size={20} className="text-[#FB923C]" />
          <h3 className="text-lg font-bold text-[#F8FAFC]">
            Compose Message
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "announcement", label: "Announcement" },
            { id: "direct", label: "Single User" },
            { id: "all_lawyers", label: "All Lawyers" },
            { id: "all_users", label: "All Users" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setMode(opt.id as typeof mode)
              }
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                mode === opt.id
                  ? "border-[#FB923C] bg-[#FB923C]/20 text-[#FEF3C7]"
                  : "border-white/10 bg-black/25 text-[#CBD5E1] hover:border-white/25"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {mode === "direct" && (
          <select
            required
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-white"
          >
            <option value="">Select recipient...</option>
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.full_name} ({r.role})
              </option>
            ))}
          </select>
        )}

        {mode === "announcement" && (
          <div className="grid grid-cols-2 gap-2">
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as typeof targetRole)}
              className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-xs text-white"
            >
              <option value="all">Audience: Everyone</option>
              <option value="client">Audience: Clients</option>
              <option value="lawyer">Audience: Lawyers</option>
            </select>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as typeof severity)}
              className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-xs text-white"
            >
              <option value="info">Severity: Info</option>
              <option value="success">Severity: Success</option>
              <option value="warning">Severity: Warning</option>
              <option value="critical">Severity: Critical</option>
            </select>
          </div>
        )}

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title / Subject"
          className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
        />

        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your notification or platform announcement..."
          className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
        />

        <button
          type="submit"
          disabled={sending}
          className="hg-btn hg-btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-5 py-3 text-sm font-bold text-[#12060E] disabled:opacity-50"
        >
          <Send size={15} />
          {sending ? "Sending..." : "Send / Publish"}
        </button>
      </form>

      {/* Announcements & History */}
      <div className="space-y-6 lg:col-span-3">
        <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-5 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F8FAFC]">
              Published Announcements
            </h3>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg border border-white/15 p-1.5 text-[#CBD5E1] hover:text-white"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          {annMigrationRequired && (
            <p className="mb-3 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3 text-xs text-[#FEF3C7]">
              Apply the SQL migration to create the <code>announcements</code>{" "}
              table. Direct & bulk notifications work immediately.
            </p>
          )}

          {loading ? (
            <TableSkeleton rows={3} />
          ) : announcements.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#CBD5E1]/60">
              No announcements published yet.
            </p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[#F8FAFC]">{a.title}</p>
                        <AdminBadge value={a.severity} />
                        {a.is_archived && <AdminBadge value="archived" />}
                      </div>
                      <p className="mt-1 text-xs text-[#CBD5E1]/75">{a.message}</p>
                      <p className="mt-2 text-[11px] text-[#CBD5E1]/50">
                        Target: {a.target_role} · {formatDateTime(a.created_at)}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        title={a.is_archived ? "Restore" : "Archive"}
                        onClick={() => archiveAnnouncement(a.id, !a.is_archived)}
                        className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:text-white"
                      >
                        <Archive size={13} />
                      </button>
                      <button
                        type="button"
                        title="Delete announcement"
                        onClick={() => deleteAnnouncement(a.id)}
                        className="rounded-lg border border-[#F43F5E]/30 p-1.5 text-[#FDA4AF] hover:bg-[#F43F5E]/15"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-5 backdrop-blur-xl">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
            <Bell size={16} className="text-[#FBBF24]" />
            Notification History ({notifications.length})
          </h3>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#CBD5E1]/60">
              No notifications recorded yet.
            </p>
          ) : (
            <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F8FAFC]">{n.title}</span>
                    <span className="text-[11px] text-[#CBD5E1]/50">
                      {formatDateTime(n.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#CBD5E1]/75">{n.message}</p>
                  <p className="mt-1.5 text-[10px] text-[#FBBF24]">
                    To: {n.recipient_name || n.recipient_id.slice(0, 8)} ·{" "}
                    {n.notification_type || "system"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
