
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  RefreshCw,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

type Notification = {
  id: string;
  title: string;
  message: string;
  notification_type: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const supabase = createClient();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.href = "/login";
      return;
    }

    const { data, error: queryError } = await supabase
      .from("notifications")
      .select("id, title, message, notification_type, is_read, created_at")
      .eq("recipient_id", user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setNotifications([]);
    } else {
      setNotifications((data || []) as Notification[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function markAsRead(notificationId: string) {
    setError("");

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notificationId ? { ...item, is_read: true } : item
      )
    );
  }

  async function markAllAsRead() {
    setError("");

    const unreadIds = notifications
      .filter((item) => !item.is_read)
      .map((item) => item.id);

    if (unreadIds.length === 0) return;

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((item) => ({ ...item, is_read: true }))
    );
  }

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#120514] text-white px-5 py-8 md:px-10">
      {/* Dusk Berry & Neon Fuchsia Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#E879F9]/16 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#F472B6]/16 blur-[145px]" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        <div className="mb-8">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(232, 121, 249, 0.35)"
            bgColor="rgba(232, 121, 249, 0.12)"
            textColor="#F5D0FE"
          />
        </div>

        <div className="hg-fade-up flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-[#E879F9] text-sm font-semibold tracking-[0.25em] mb-2">
              CLIENT PORTAL
            </p>
            <h1 className="hg-gradient-text bg-gradient-to-r from-[#FAE8FF] via-[#E879F9] to-[#F472B6] bg-clip-text text-3xl md:text-4xl font-bold text-transparent">
              Notifications
            </h1>
            <p className="text-fuchsia-100/65 mt-2">
              Stay updated about your cases and consultations.
            </p>
          </div>

          <button
            onClick={loadNotifications}
            disabled={loading}
            className="hg-btn hg-btn-shimmer inline-flex items-center justify-center gap-2 rounded-xl border border-[#E879F9]/35 bg-[#E879F9]/15 px-5 py-3 hover:bg-[#E879F9]/25 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="hg-fade-up hg-delay-1 grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="hg-card rounded-2xl border border-[#E879F9]/20 bg-[#240B29]/75 p-5 backdrop-blur-xl">
            <p className="text-gray-400 text-sm">Total Notifications</p>
            <h2 className="text-3xl font-bold text-[#E879F9] mt-2">
              {notifications.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-gray-400 text-sm">Unread Notifications</p>
            <h2 className="text-3xl font-bold text-purple-300 mt-2">
              {unreadCount}
            </h2>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300 flex gap-2">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-gray-400">
            <RefreshCw className="animate-spin mx-auto mb-3" size={28} />
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-16 px-5 text-center">
            <Inbox size={45} className="mx-auto text-[#E879F9] mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              No Notifications Yet
            </h2>
            <p className="text-gray-400">
              New case and consultation updates will appear here.
            </p>
          </div>
        ) : (
          <>
            {unreadCount > 0 && (
              <div className="flex justify-end mb-4">
                <button
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-2 text-sm text-[#E879F9] hover:text-white transition"
                >
                  <CheckCheck size={17} />
                  Mark all as read
                </button>
              </div>
            )}

            <div className="space-y-4">
              {notifications.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 transition ${
                    item.is_read
                      ? "border-white/10 bg-white/[0.03]"
                      : "border-[#E879F9]/30 bg-[#701A75]/20"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-[#E879F9]/10 p-3">
                      <Bell size={21} className="text-[#E879F9]" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h2 className="font-semibold">{item.title}</h2>

                        {!item.is_read && (
                          <span className="rounded-full bg-[#E879F9]/15 px-2 py-1 text-[10px] uppercase tracking-wider text-[#E879F9]">
                            New
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-300 leading-6">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                        <div className="text-xs text-gray-500">
                          {new Date(item.created_at).toLocaleString()}
                          {item.notification_type &&
                            ` • ${item.notification_type}`}
                        </div>

                        {!item.is_read && (
                          <button
                            onClick={() => markAsRead(item.id)}
                            className="text-xs text-[#E879F9] hover:text-white transition"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <p className="text-xs text-gray-500 mt-8 text-center">
          Notifications are private and visible only to their intended
          recipient.
        </p>
      </div>
    </main>
  );
}
