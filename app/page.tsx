
"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  FilePlus2,
  FolderOpen,
  CalendarDays,
  Bell,
  LogOut,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Link as LinkIcon,
  MessageSquare,
  Phone,
  ShieldAlert,
  FileText,
  Scale,
  BookOpen,
  ClipboardList,
  FileSearch,
} from "lucide-react";

import { createClient } from "@/lib/supabase";

type CyberReport = {
  id: string;
  incident_type: string;
  description: string;
  incident_date: string | null;
  platform: string | null;
  internal_status: string | null;
  created_at: string;
};

type Appointment = {
  id: string;
  appointment_date: string | null;
  status: string | null;
  consultation_reason: string | null;
};

type Notification = {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

const services = [
  {
    name: "URL Security Checker",
    description:
      "Check suspicious website links and identify potential URL threats.",
    href: "/url-checker",
    icon: LinkIcon,
    number: "01",
  },
  {
    name: "Message Detector",
    description:
      "Analyze suspicious messages and identify possible scam patterns.",
    href: "/message-detector",
    icon: MessageSquare,
    number: "02",
  },
  {
    name: "Scam Call Checker",
    description:
      "Review suspicious call information and potential fraud attempts.",
    href: "/scam-call",
    icon: Phone,
    number: "03",
  },
  {
    name: "Cyberbullying Support",
    description:
      "Explore guidance and support for online harassment and cyberbullying.",
    href: "/cyberbullying",
    icon: ShieldAlert,
    number: "04",
  },
  {
    name: "Cybercrime Reports",
    description:
      "Submit a cybercrime complaint and manage your submitted reports.",
    href: "/submit-complaint",
    icon: FileText,
    number: "05",
  },
  {
    name: "Legal Assistant",
    description:
      "Get guided cyber safety and legal reporting information.",
    href: "/legal-assistant",
    icon: Scale,
    number: "06",
  },
  {
    name: "Cyber Law Library",
    description:
      "Explore Pakistan's cyber laws and relevant legal provisions.",
    href: "/cyber-laws",
    icon: BookOpen,
    number: "07",
  },
  {
    name: "Cyber Law Case Matcher",
    description:
      "Explore potentially relevant legal provisions based on an incident description.",
    href: "/case-matcher",
    icon: ClipboardList,
    number: "08",
  },
  {
    name: "Metadata Viewer",
    description:
      "Inspect image and document metadata to identify possible privacy risks.",
    href: "/metadata-viewer",
    icon: FileSearch,
    number: "09",
  },
  {
    name: "Threat Intelligence",
    description:
      "Explore globally reported actively exploited vulnerabilities from the CISA Known Exploited Vulnerabilities catalog.",
    href: "/threat-intelligence",
    icon: ShieldAlert,
    number: "10",
  },
];

export default function ClientDashboard() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("Client");
  const [reports, setReports] = useState<CyberReport[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  async function loadDashboard() {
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

    const [
      profileResponse,
      reportsResponse,
      appointmentsResponse,
      notificationsResponse,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle(),

      supabase
        .from("cyber_reports")
        .select(
          "id, incident_type, description, incident_date, platform, internal_status, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("appointments")
        .select("id, appointment_date, status, consultation_reason")
        .eq("client_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("notifications")
        .select("id, title, message, is_read, created_at")
        .eq("recipient_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (profileResponse.error) {
      setError("Unable to load your profile.");
    } else {
      setUserName(
        profileResponse.data?.full_name ||
          user.email?.split("@")[0] ||
          "Client"
      );

      if (
        profileResponse.data?.role &&
        profileResponse.data.role !== "client"
      ) {
        setError("This dashboard is for client accounts.");
      }
    }

    if (reportsResponse.error) {
      setError((previous) =>
        previous
          ? `${previous} Unable to load your complaints.`
          : "Unable to load your complaints."
      );
    } else {
      setReports(reportsResponse.data || []);
    }

    if (appointmentsResponse.error) {
      setError((previous) =>
        previous
          ? `${previous} Unable to load appointments.`
          : "Unable to load appointments."
      );
    } else {
      setAppointments(appointmentsResponse.data || []);
    }

    if (notificationsResponse.error) {
      setError((previous) =>
        previous
          ? `${previous} Unable to load notifications.`
          : "Unable to load notifications."
      );
    } else {
      setNotifications(notificationsResponse.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const pendingReports = reports.filter((report) => {
    const status = (report.internal_status || "").toLowerCase();

    return !["closed", "resolved", "completed"].includes(status);
  });

  const unreadNotifications = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  function formatStatus(status: string | null) {
    if (!status) return "Pending review";

    return status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#040206] text-white">
        <div className="text-center">
          <RefreshCw
            className="mx-auto mb-4 animate-spin text-[#64E9F5]"
            size={35}
          />
          <p className="text-white/60">
            Loading your HEXGUARD dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#040206] text-white">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-[#3B0F6A]/30 blur-[140px]" />
        <div className="absolute -right-40 top-60 h-96 w-96 rounded-full bg-[#64E9F5]/10 blur-[140px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/10 bg-[#040206]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#64E9F5]/30 bg-[#64E9F5]/10">
              <ShieldCheck className="text-[#64E9F5]" size={27} />
            </div>

            <div>
              <h1 className="text-lg font-black tracking-[0.15em]">
                HEX<span className="text-[#64E9F5]">GUARD</span>
              </h1>
              <p className="text-[9px] tracking-widest text-white/40">
                CLIENT PORTAL
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/notifications"
              className="relative rounded-xl border border-white/10 bg-white/5 p-3 text-white/70 transition hover:border-[#64E9F5]/40 hover:text-[#64E9F5]"
              aria-label="Notifications"
            >
              <Bell size={19} />

              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#64E9F5] px-1 text-[10px] font-bold text-[#040206]">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 transition hover:border-red-400/40 hover:text-red-300"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-10">
        {/* Welcome */}
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-xs font-bold tracking-[0.25em] text-[#64E9F5]">
              YOUR PERSONAL SPACE
            </p>

            <h2 className="text-3xl font-black sm:text-4xl">
              Welcome back, {userName}
            </h2>

            <p className="mt-3 text-sm text-white/50">
              Manage your complaints, consultations and case progress.
            </p>
          </div>

          <Link
            href="/submit-complaint"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#64E9F5] px-5 py-4 font-bold text-[#040206] transition hover:bg-white"
          >
            <FilePlus2 size={19} />
            Submit Complaint
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-7 flex items-start gap-3 rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-4 text-sm text-yellow-200">
            <AlertCircle className="mt-0.5 shrink-0" size={19} />
            <p>{error}</p>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Complaints"
            value={reports.length}
            icon={<FolderOpen size={23} />}
          />

          <StatCard
            title="Active Cases"
            value={pendingReports.length}
            icon={<Clock size={23} />}
          />

          <StatCard
            title="Appointments"
            value={appointments.length}
            icon={<CalendarDays size={23} />}
          />

          <StatCard
            title="Unread Notifications"
            value={unreadNotifications}
            icon={<Bell size={23} />}
          />
        </div>

        {/* Main grid */}
        <div className="grid gap-7 lg:grid-cols-3">
          {/* Complaints */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl lg:col-span-2">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">My Complaints</h3>
                <p className="mt-1 text-sm text-white/40">
                  Your recently submitted cybercrime reports
                </p>
              </div>

              <Link
                href="/my-cases"
                className="flex items-center gap-1 text-sm text-[#64E9F5] hover:text-white"
              >
                View all <ArrowRight size={15} />
              </Link>
            </div>

            {reports.length === 0 ? (
              <EmptyState
                icon={<FolderOpen size={30} />}
                title="No complaints yet"
                description="Your submitted complaints will appear here."
              />
            ) : (
              <div className="space-y-3">
                {reports.slice(0, 5).map((report) => (
                  <div
                    key={report.id}
                    className="rounded-xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-semibold">
                          {report.incident_type}
                        </p>

                        <p className="mt-1 text-xs text-white/40">
                          {report.platform || "Platform not specified"} ·{" "}
                          {new Date(report.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <span className="w-fit rounded-full border border-[#64E9F5]/20 bg-[#64E9F5]/10 px-3 py-1.5 text-xs text-[#64E9F5]">
                        {formatStatus(report.internal_status)}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-white/50">
                      {report.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
            <h3 className="text-xl font-bold">Quick Actions</h3>

            <p className="mb-6 mt-1 text-sm text-white/40">
              Access your client services
            </p>

            <div className="space-y-3">
              <ActionLink
                href="/submit-complaint"
                icon={<FilePlus2 size={20} />}
                title="Submit a Complaint"
                description="Report a cybercrime incident"
              />

              <ActionLink
                href="/my-cases"
                icon={<FolderOpen size={20} />}
                title="Track My Cases"
                description="View case progress"
              />

              <ActionLink
                href="/consultations"
                icon={<CalendarDays size={20} />}
                title="Request Consultation"
                description="Connect with a lawyer"
              />

              <ActionLink
                href="/notifications"
                icon={<Bell size={20} />}
                title="Notifications"
                description="View your latest updates"
              />
            </div>
          </section>
        </div>

        {/* Cyber Safety Services */}
        <section className="mt-10">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.25em] text-[#64E9F5]">
                HEXGUARD PROTECTION CENTER
              </p>

              <h3 className="text-2xl font-black sm:text-3xl">
                Cyber Safety Services
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
                Explore security tools, cybercrime support and legal
                resources available through HEXGUARD.
              </p>
            </div>

            <span className="w-fit rounded-full border border-[#64E9F5]/30 bg-[#64E9F5]/10 px-4 py-2 text-sm font-semibold text-[#64E9F5]">
              {services.length} Available Tools
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <Link
                  key={service.name}
                  href={service.href}
                  className="group relative overflow-hidden rounded-2xl border border-[#3B0F6A]/80 bg-white/[0.035] p-6 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#64E9F5]/60 hover:bg-[#3B0F6A]/20"
                >
                  <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#3B0F6A]/30 blur-3xl transition group-hover:bg-[#64E9F5]/10" />

                  <div className="relative">
                    <div className="mb-5 flex items-center justify-between">
                      <div className="rounded-xl border border-[#64E9F5]/20 bg-[#3B0F6A]/40 p-3 transition group-hover:border-[#64E9F5]/50 group-hover:bg-[#3B0F6A]/70">
                        <Icon
                          size={27}
                          className="text-[#64E9F5]"
                        />
                      </div>

                      <span className="text-xs font-bold tracking-widest text-white/25">
                        TOOL {service.number}
                      </span>
                    </div>

                    <h4 className="text-base font-bold transition group-hover:text-[#64E9F5]">
                      {service.name}
                    </h4>

                    <p className="mt-3 min-h-[72px] text-sm leading-6 text-white/45">
                      {service.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className="text-sm font-semibold text-[#64E9F5]">
                        Open Tool
                      </span>

                      <ArrowRight
                        size={17}
                        className="text-[#64E9F5] transition group-hover:translate-x-1"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Appointments */}
        <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
          <div className="mb-6">
            <h3 className="text-xl font-bold">My Consultations</h3>

            <p className="mt-1 text-sm text-white/40">
              Your lawyer consultation requests and appointments
            </p>
          </div>

          {appointments.length === 0 ? (
            <EmptyState
              icon={<CalendarDays size={30} />}
              title="No appointments yet"
              description="Your consultation requests will appear here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {appointments.slice(0, 4).map((appointment) => (
                <div
                  key={appointment.id}
                  className="rounded-xl border border-white/10 bg-black/20 p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <CalendarDays
                      className="text-[#64E9F5]"
                      size={22}
                    />

                    <span className="rounded-full bg-[#3B0F6A]/40 px-3 py-1 text-xs text-[#64E9F5]">
                      {formatStatus(appointment.status)}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-semibold">
                    {appointment.appointment_date
                      ? new Date(
                          appointment.appointment_date
                        ).toLocaleString()
                      : "Date pending"}
                  </p>

                  <p className="mt-2 text-sm text-white/45">
                    {appointment.consultation_reason ||
                      "General consultation"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Notifications */}
        <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">Recent Notifications</h3>

              <p className="mt-1 text-sm text-white/40">
                Updates related to your account and cases
              </p>
            </div>
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              icon={<Bell size={28} />}
              title="No notifications"
              description="New case updates will appear here."
            />
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex gap-3 rounded-xl border border-white/10 bg-black/20 p-4"
                >
                  <div className="mt-1 text-[#64E9F5]">
                    {notification.is_read ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Bell size={20} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold">
                      {notification.title}
                    </p>

                    <p className="mt-1 text-sm leading-6 text-white/50">
                      {notification.message}
                    </p>

                    <p className="mt-2 text-xs text-white/30">
                      {new Date(
                        notification.created_at
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/30">
          HEXGUARD Client Portal · Cybersecurity Awareness & Legal Support
        </footer>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-white/50">{title}</p>
        <span className="text-[#64E9F5]">{icon}</span>
      </div>

      <p className="text-3xl font-black">{value}</p>
    </div>
  );
}

function ActionLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-4 transition hover:border-[#64E9F5]/40 hover:bg-[#3B0F6A]/20"
    >
      <span className="text-[#64E9F5]">{icon}</span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">
          {title}
        </span>

        <span className="mt-1 block text-xs text-white/40">
          {description}
        </span>
      </span>

      <ArrowRight
        size={16}
        className="shrink-0 text-white/40"
      />
    </Link>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 bg-black/10 px-5 py-10 text-center">
      <div className="mb-3 flex justify-center text-[#64E9F5]/70">
        {icon}
      </div>

      <p className="font-semibold">{title}</p>

      <p className="mt-2 text-sm text-white/40">
        {description}
      </p>
    </div>
  );
}
