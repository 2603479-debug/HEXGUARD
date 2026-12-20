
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
import Reveal from "./components/Reveal";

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
      <main className="flex min-h-screen items-center justify-center bg-[#05040A] text-white">
        <div className="hg-scale-in text-center">
          <RefreshCw
            className="mx-auto mb-4 animate-spin text-[#38BDF8]"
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
    <main className="relative min-h-screen overflow-hidden bg-[#05040A] text-white">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-40" />
        <div className="hg-float absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full bg-[#A855F7]/22 blur-[145px]" />
        <div className="hg-float-slow absolute -right-40 top-60 h-[28rem] w-[28rem] rounded-full bg-[#38BDF8]/16 blur-[145px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#6366F1]/14 blur-[130px]" />
      </div>
      <div className="hg-scanline" />

      {/* Navigation */}
      <nav className="hg-fade-down relative z-10 border-b border-white/10 bg-[#05040A]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-gradient-to-br from-[#38BDF8]/15 to-[#A855F7]/15 shadow-lg shadow-[#38BDF8]/10 transition duration-300 group-hover:scale-105 group-hover:border-[#38BDF8]/70">
              <ShieldCheck className="text-[#38BDF8] transition group-hover:text-white" size={27} />
            </div>

            <div>
              <h1 className="text-lg font-black tracking-[0.15em]">
                HEX<span className="bg-gradient-to-r from-[#38BDF8] to-[#A855F7] bg-clip-text text-transparent">GUARD</span>
              </h1>
              <p className="text-[9px] tracking-widest text-white/45">
                CLIENT PORTAL
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="hg-btn hidden items-center gap-2 rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-4 py-2.5 text-sm font-semibold text-[#38BDF8] hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/20 sm:inline-flex"
            >
              Dashboard
              <ArrowRight size={15} />
            </Link>

            <Link
              href="/notifications"
              className="hg-btn relative rounded-xl border border-white/10 bg-white/5 p-3 text-white/70 hover:border-[#A855F7]/50 hover:text-[#E879F9]"
              aria-label="Notifications"
            >
              <Bell size={19} />

              {unreadNotifications > 0 && (
                <span className="hg-border-pulse absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#38BDF8] to-[#A855F7] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <button
              onClick={handleLogout}
              className="hg-btn flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-10">
        {/* Welcome */}
        <div className="hg-fade-up mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3.5 py-1 text-xs font-bold tracking-[0.22em] text-[#38BDF8]">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8] hg-border-pulse" />
              YOUR PERSONAL SPACE
            </p>

            <h2 className="hg-gradient-text bg-gradient-to-r from-white via-[#BAE6FD] to-[#D8B4FE] bg-clip-text text-3xl font-black text-transparent sm:text-4xl">
              Welcome back, {userName}
            </h2>

            <p className="mt-3 text-sm text-white/55">
              Manage your complaints, consultations and case progress.
            </p>
          </div>

          <Link
            href="/submit-complaint"
            className="hg-btn hg-btn-shimmer inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#818CF8] px-6 py-4 font-bold text-[#05040A] shadow-lg shadow-[#38BDF8]/25 hover:shadow-[#38BDF8]/40"
          >
            <FilePlus2 size={19} />
            Submit Complaint
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="hg-fade-up mb-7 flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-400/8 p-4 text-sm text-amber-200">
            <AlertCircle className="mt-0.5 shrink-0" size={19} />
            <p>{error}</p>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="hg-fade-up hg-delay-1">
            <StatCard
              title="Total Complaints"
              value={reports.length}
              icon={<FolderOpen size={23} />}
              accent="text-[#38BDF8] border-[#38BDF8]/25 hover:border-[#38BDF8]/60 hover:shadow-[#38BDF8]/15"
            />
          </div>

          <div className="hg-fade-up hg-delay-2">
            <StatCard
              title="Active Cases"
              value={pendingReports.length}
              icon={<Clock size={23} />}
              accent="text-[#FBBF24] border-[#FBBF24]/25 hover:border-[#FBBF24]/60 hover:shadow-[#FBBF24]/15"
            />
          </div>

          <div className="hg-fade-up hg-delay-3">
            <StatCard
              title="Appointments"
              value={appointments.length}
              icon={<CalendarDays size={23} />}
              accent="text-[#34D399] border-[#34D399]/25 hover:border-[#34D399]/60 hover:shadow-[#34D399]/15"
            />
          </div>

          <div className="hg-fade-up hg-delay-4">
            <StatCard
              title="Unread Notifications"
              value={unreadNotifications}
              icon={<Bell size={23} />}
              accent="text-[#C084FC] border-[#C084FC]/25 hover:border-[#C084FC]/60 hover:shadow-[#C084FC]/15"
            />
          </div>
        </div>

        {/* Main grid */}
        <Reveal className="grid gap-7 lg:grid-cols-3">
          {/* Complaints */}
          <section className="hg-card rounded-2xl border border-[#38BDF8]/15 bg-[#0F0B1E]/65 p-6 shadow-xl shadow-black/25 backdrop-blur-xl hover:border-[#38BDF8]/35 lg:col-span-2">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">My Complaints</h3>
                <p className="mt-1 text-sm text-white/45">
                  Your recently submitted cybercrime reports
                </p>
              </div>

              <Link
                href="/my-cases"
                className="group flex items-center gap-1 text-sm font-medium text-[#38BDF8] transition hover:text-white"
              >
                View all <ArrowRight size={15} className="transition group-hover:translate-x-1" />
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
                    className="rounded-xl border border-white/10 bg-black/25 p-4 transition duration-300 hover:border-[#38BDF8]/40 hover:bg-[#38BDF8]/[0.04]"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-semibold">
                          {report.incident_type}
                        </p>

                        <p className="mt-1 text-xs text-white/45">
                          {report.platform || "Platform not specified"} ·{" "}
                          {new Date(report.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <span className="w-fit rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-3 py-1.5 text-xs font-medium text-[#38BDF8]">
                        {formatStatus(report.internal_status)}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-white/55">
                      {report.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <section className="hg-card rounded-2xl border border-[#A855F7]/20 bg-[#0F0B1E]/65 p-6 shadow-xl shadow-black/25 backdrop-blur-xl hover:border-[#A855F7]/40">
            <h3 className="text-xl font-bold">Quick Actions</h3>

            <p className="mb-6 mt-1 text-sm text-white/45">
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
        </Reveal>

        {/* Cyber Safety Services */}
        <Reveal className="mt-10" delay={80}>
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.25em] text-[#A855F7]">
                HEXGUARD PROTECTION CENTER
              </p>

              <h3 className="text-2xl font-black sm:text-3xl">
                Cyber Safety Services
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
                Explore security tools, cybercrime support and legal
                resources available through HEXGUARD.
              </p>
            </div>

            <span className="w-fit rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-4 py-2 text-sm font-semibold text-[#38BDF8]">
              {services.length} Available Tools
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service, index) => {
              const Icon = service.icon;
              const delayClass = `hg-delay-${(index % 8) + 1}`;
              const cardTints = [
                "hover:border-[#84CC16]/60 hover:bg-[#84CC16]/[0.07] text-[#84CC16]",
                "hover:border-[#FB7185]/60 hover:bg-[#FB7185]/[0.07] text-[#FB7185]",
                "hover:border-[#F59E0B]/60 hover:bg-[#F59E0B]/[0.07] text-[#F59E0B]",
                "hover:border-[#F472B6]/60 hover:bg-[#F472B6]/[0.07] text-[#F472B6]",
                "hover:border-[#EF4444]/60 hover:bg-[#EF4444]/[0.07] text-[#EF4444]",
                "hover:border-[#EAB308]/60 hover:bg-[#EAB308]/[0.07] text-[#EAB308]",
                "hover:border-[#C084FC]/60 hover:bg-[#C084FC]/[0.07] text-[#C084FC]",
                "hover:border-[#D99B73]/60 hover:bg-[#D99B73]/[0.07] text-[#D99B73]",
                "hover:border-[#5EEAD4]/60 hover:bg-[#5EEAD4]/[0.07] text-[#5EEAD4]",
                "hover:border-[#F43F5E]/60 hover:bg-[#F43F5E]/[0.07] text-[#F43F5E]",
                "hover:border-[#60A5FA]/60 hover:bg-[#60A5FA]/[0.07] text-[#60A5FA]",
                "hover:border-[#FB923C]/60 hover:bg-[#FB923C]/[0.07] text-[#FB923C]",
              ];
              const tint = cardTints[index % cardTints.length];

              return (
                <Link
                  key={service.name}
                  href={service.href}
                  className={`hg-fade-up ${delayClass} hg-card group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0F0B1E]/65 p-6 backdrop-blur-xl ${tint.split(" ").slice(0, 2).join(" ")} hover:shadow-2xl hover:shadow-black/40`}
                >
                  <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#A855F7]/15 blur-3xl transition duration-500 group-hover:scale-125 group-hover:bg-[#38BDF8]/15" />

                  <div className="relative">
                    <div className="mb-5 flex items-center justify-between">
                      <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3 transition duration-300 group-hover:scale-110 group-hover:border-white/30">
                        <Icon
                          size={27}
                          className={tint.split(" ")[2]}
                        />
                      </div>

                      <span className="text-xs font-bold tracking-widest text-white/30">
                        TOOL {service.number}
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-white transition group-hover:text-white">
                      {service.name}
                    </h4>

                    <p className="mt-3 min-h-[72px] text-sm leading-6 text-white/50">
                      {service.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className={`text-sm font-semibold ${tint.split(" ")[2]}`}>
                        Open Tool
                      </span>

                      <ArrowRight
                        size={17}
                        className={`${tint.split(" ")[2]} transition duration-300 group-hover:translate-x-1.5`}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Reveal>

        {/* Appointments */}
        <Reveal className="mt-10">
          <section className="hg-card rounded-2xl border border-[#34D399]/15 bg-[#0F0B1E]/65 p-6 backdrop-blur-xl hover:border-[#34D399]/35">
            <div className="mb-6">
              <h3 className="text-xl font-bold">My Consultations</h3>

              <p className="mt-1 text-sm text-white/45">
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
                    className="rounded-xl border border-white/10 bg-black/25 p-5 transition duration-300 hover:border-[#34D399]/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <CalendarDays
                        className="text-[#34D399]"
                        size={22}
                      />

                      <span className="rounded-full border border-[#34D399]/25 bg-[#34D399]/10 px-3 py-1 text-xs text-[#34D399]">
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

                    <p className="mt-2 text-sm text-white/50">
                      {appointment.consultation_reason ||
                        "General consultation"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </Reveal>

        {/* Notifications */}
        <Reveal className="mt-7">
          <section className="hg-card rounded-2xl border border-[#C084FC]/15 bg-[#0F0B1E]/65 p-6 backdrop-blur-xl hover:border-[#C084FC]/35">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Recent Notifications</h3>

                <p className="mt-1 text-sm text-white/45">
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
                    className="flex gap-3 rounded-xl border border-white/10 bg-black/25 p-4 transition duration-300 hover:border-[#C084FC]/40"
                  >
                    <div className="mt-1 text-[#C084FC]">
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

                      <p className="mt-1 text-sm leading-6 text-white/55">
                        {notification.message}
                      </p>

                      <p className="mt-2 text-xs text-white/35">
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
        </Reveal>

        {/* Footer */}
        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/35">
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
  accent = "text-[#38BDF8] border-white/10 hover:border-[#38BDF8]/50",
}: {
  title: string;
  value: number;
  icon: ReactNode;
  accent?: string;
}) {
  return (
    <div className={`hg-card rounded-2xl border bg-[#0F0B1E]/65 p-6 backdrop-blur-xl hover:shadow-xl ${accent}`}>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-white/55">{title}</p>
        <span className="transition-transform duration-300">{icon}</span>
      </div>

      <p className="text-3xl font-black text-white">{value}</p>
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
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-4 transition duration-300 hover:translate-x-1 hover:border-[#A855F7]/50 hover:bg-[#A855F7]/10"
    >
      <span className="text-[#38BDF8] transition group-hover:scale-110 group-hover:text-[#D8B4FE]">{icon}</span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">
          {title}
        </span>

        <span className="mt-1 block text-xs text-white/45">
          {description}
        </span>
      </span>

      <ArrowRight
        size={16}
        className="shrink-0 text-white/40 transition group-hover:translate-x-1 group-hover:text-white"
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
    <div className="rounded-xl border border-dashed border-white/15 bg-black/15 px-5 py-10 text-center">
      <div className="hg-icon-bob mb-3 flex justify-center text-[#38BDF8]/75">
        {icon}
      </div>

      <p className="font-semibold">{title}</p>

      <p className="mt-2 text-sm text-white/45">
        {description}
      </p>
    </div>
  );
}
