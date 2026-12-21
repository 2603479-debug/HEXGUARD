"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  Loader2,
  User,
  Link as LinkIcon,
  MessageSquare,
  Phone,
  FileText,
  Scale,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  BookOpen,
  FileSearch,
  Users,
} from "lucide-react";

import { createClient } from "../../lib/supabase";
import Reveal from "../components/Reveal";
import BackToDashboard from "../components/BackToDashboard";
import ConsultationChatShortcut from "../components/ConsultationChatShortcut";

type LawyerApplicationStatus =
  | "not_submitted"
  | "pending"
  | "approved"
  | "rejected"
  | "unavailable";

const LAWYER_APPLICATION_STATUS: Record<
  LawyerApplicationStatus,
  { label: string; style: string; description: string }
> = {
  not_submitted: {
    label: "Not submitted",
    style: "border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#5EEAD4]",
    description: "Submit your professional credentials for administrator review.",
  },
  pending: {
    label: "Pending review",
    style: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    description: "Your application is awaiting independent credential verification.",
  },
  approved: {
    label: "Application approved",
    style: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    description: "If your lawyer account has been activated, sign in using Lawyer Login.",
  },
  rejected: {
    label: "Application rejected",
    style: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    description: "Contact support if you have questions about your application.",
  },
  unavailable: {
    label: "Status unavailable",
    style: "border-slate-400/30 bg-slate-400/10 text-slate-300",
    description: "Open your application to check its status or try again later.",
  },
};

type Report = {
  id: string;
  incident_type: string;
  description: string;
  internal_status: string | null;
  created_at: string | null;
  incident_date: string | null;
  platform: string | null;
};

export default function DashboardPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportError, setReportError] = useState("");

  const [lawyerStatus, setLawyerStatus] =
    useState<LawyerApplicationStatus>("unavailable");

  const applicationStatus = LAWYER_APPLICATION_STATUS[lawyerStatus];

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        setEmail(user.email ?? "");

        // Read only the application associated with the authenticated account.
        // The displayed status never grants a role or changes verification.
        try {
          const { data: application, error: applicationError } = await supabase
            .from("lawyers")
            .select("id, verification_status")
            .eq("user_id", user.id)
            .maybeSingle();

          if (applicationError) {
            setLawyerStatus("unavailable");
          } else if (!application) {
            setLawyerStatus("not_submitted");
          } else if (
            application.verification_status === "pending" ||
            application.verification_status === "approved" ||
            application.verification_status === "rejected"
          ) {
            setLawyerStatus(application.verification_status);
          } else {
            setLawyerStatus("unavailable");
          }
        } catch {
          // Application status errors must not prevent complaint history loading.
          setLawyerStatus("unavailable");
        }

        const { data, error } = await supabase
          .from("cyber_reports")
          .select(
            "id, incident_type, description, internal_status, created_at, incident_date, platform"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Complaint loading error:", error);
          setReportError(
            "Unable to load your complaints. Please try again."
          );
          return;
        }

        setReports((data ?? []) as Report[]);
      } catch (err) {
        console.error("Dashboard error:", err);
        setReportError(
          "Something went wrong while loading your dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  function getStatus(status: string | null) {
    const value = (status || "pending").toLowerCase();

    if (["resolved", "closed", "completed"].includes(value)) {
      return {
        label: "Resolved",
        style: "border-green-400/30 bg-green-400/10 text-green-300",
      };
    }

    if (
      ["in progress", "in_progress", "under review", "under_review"].includes(
        value
      )
    ) {
      return {
        label: "In Progress",
        style: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300",
      };
    }

    return {
      label: "Pending Review",
      style: "border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]",
    };
  }

  function formatDate(date: string | null) {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const resolvedReports = reports.filter((report) =>
    ["resolved", "closed", "completed"].includes(
      (report.internal_status || "").toLowerCase()
    )
  ).length;

  const activeReports = reports.length - resolvedReports;

  const services = [
    {
      name: "Request Consultation",
      description: "Book a consultation with an approved lawyer and access your assigned consultation chats.",
      href: "/consultations",
      icon: Scale,
    },
    {
      name: "URL Security Checker",
      description:
        "Check suspicious website links and identify potential URL threats.",
      href: "/url-checker",
      icon: LinkIcon,
    },
    {
      name: "Message Detector",
      description:
        "Analyze suspicious messages and identify possible scam patterns.",
      href: "/message-detector",
      icon: MessageSquare,
    },
    {
      name: "Scam Call Checker",
      description:
        "Review suspicious call information and potential fraud attempts.",
      href: "/scam-call",
      icon: Phone,
    },
    {
      name: "Cyberbullying Support",
      description:
        "Explore guidance and support for online harassment and cyberbullying.",
      href: "/cyberbullying",
      icon: ShieldAlert,
    },
    {
      name: "Cybercrime Reports",
      description:
        "Submit and manage your cybercrime incident reports.",
      href: "/report",
      icon: FileText,
    },
    {
      name: "Legal Assistant",
      description:
        "Get guided cyber safety and legal reporting information.",
      href: "/legal-assistant",
      icon: Scale,
    },
    {
      name: "Cyber Law Library",
      description:
        "Explore Pakistan's cyber laws and relevant legal provisions.",
      href: "/cyber-laws",
      icon: BookOpen,
    },
    {
      name: "Cyber Law Case Matcher",
      description:
        "Explore potentially relevant legal provisions based on an incident description.",
      href: "/case-matcher",
      icon: ClipboardList,
    },
    {
      name: "Metadata Viewer",
      description:
        "Inspect image and document metadata and identify possible privacy risks.",
      href: "/metadata-viewer",
      icon: FileSearch,
    },
    {
      name: "Threat Intelligence",
      description:
        "Explore globally reported actively exploited vulnerabilities from the CISA Known Exploited Vulnerabilities catalog.",
      href: "/threat-intelligence",
      icon: ShieldAlert,
    },

    {
      name: "About HEX-GUARD",
      description:
        "Meet the HEX-RAIDER team, explore our mission, vision, and the purpose behind HEX-GUARD.",
      href: "/about",
      icon: Users,
    },
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#040B14] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#2DD4BF]" />
        <p className="ml-3 text-[#CCFBF1]/80">Loading dashboard...</p>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#040B14] px-5 py-8 text-white">
      {/* Ambient Aurora Navy & Mint Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-32 top-0 h-[28rem] w-[28rem] rounded-full bg-[#0D9488]/20 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 top-1/3 h-[26rem] w-[26rem] rounded-full bg-[#2563EB]/18 blur-[140px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#2DD4BF]/12 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">

        {/* Header */}
        <header className="hg-fade-down flex flex-wrap items-center justify-between gap-4 border-b border-[#2DD4BF]/15 pb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 p-2 shadow-lg shadow-[#2DD4BF]/10">
              <ShieldCheck className="h-8 w-8 text-[#2DD4BF]" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-wide">
                HEX-<span className="text-[#2DD4BF]">GUARD</span>
              </h1>
              <p className="text-[11px] tracking-widest text-[#60A5FA]/80">
                SAFETY DASHBOARD
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <BackToDashboard
              href="/"
              label="Client Portal"
              borderColor="rgba(96, 165, 250, 0.35)"
              bgColor="rgba(96, 165, 250, 0.1)"
              textColor="#93C5FD"
            />
            <button
              onClick={handleLogout}
              className="hg-btn hg-btn-shimmer flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2DD4BF] to-[#60A5FA] px-5 py-2.5 font-semibold text-[#040B14] shadow-lg shadow-[#2DD4BF]/20"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </header>

        {/* Welcome Section */}
        <section className="hg-fade-up hg-delay-1 mt-10">
          <div className="hg-card rounded-3xl border border-[#2DD4BF]/25 bg-gradient-to-br from-[#0A2533]/80 via-[#0A1929]/75 to-[#0D2137]/60 p-8 shadow-2xl shadow-black/30 backdrop-blur-xl hover:border-[#2DD4BF]/50">
            <div className="flex items-center gap-4">
              <div className="hg-icon-bob rounded-2xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/15 p-3">
                <User className="h-8 w-8 text-[#2DD4BF]" />
              </div>
              <div>
                <h2 className="hg-gradient-text bg-gradient-to-r from-[#CCFBF1] via-[#2DD4BF] to-[#60A5FA] bg-clip-text text-3xl font-bold text-transparent">
                  Welcome to HEX-GUARD!
                </h2>
                <p className="mt-2 text-slate-300">
                  Your digital safety dashboard.
                </p>
              </div>
            </div>

            <p className="mt-6 break-all text-sm font-medium text-[#5EEAD4]">
              Logged in as: {email}
            </p>
          </div>
        </section>

        <ConsultationChatShortcut side="client" />

        {/* Lawyer Application */}
        <Reveal className="mt-8" delay={40}>
          <section className="hg-card rounded-3xl border border-[#2DD4BF]/25 bg-gradient-to-br from-[#0A2533]/80 via-[#0A1929]/85 to-[#0D2137]/70 p-6 shadow-xl shadow-black/25 backdrop-blur-xl sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3">
                  <Scale className="h-8 w-8 text-amber-300" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    Lawyer Application
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                    {applicationStatus.description}
                  </p>
                </div>
              </div>
              <span
                role="status"
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${applicationStatus.style}`}
              >
                {applicationStatus.label}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5">
              <Link
                href="/lawyer-dashboard/profile"
                className="hg-btn hg-btn-shimmer inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2DD4BF] to-[#60A5FA] px-5 py-3 text-sm font-bold text-[#040B14] shadow-lg shadow-[#2DD4BF]/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5EEAD4]"
              >
                <Scale size={17} />
                {lawyerStatus === "not_submitted"
                  ? "Apply as a Lawyer"
                  : "Open Professional Profile"}
              </Link>
              <span className="text-xs leading-5 text-slate-400">
                Lawyer access requires administrator approval.
              </span>
            </div>
          </section>
        </Reveal>

        {/* Complaint Overview */}
        <Reveal className="mt-10" delay={60}>
          <h2 className="mb-5 text-2xl font-bold">
            My Complaint Overview
          </h2>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="hg-card rounded-2xl border border-[#2DD4BF]/25 bg-[#0A1929]/75 p-6 backdrop-blur-xl hover:border-[#2DD4BF]/60 hover:shadow-xl hover:shadow-[#2DD4BF]/10">
              <ClipboardList className="mb-4 h-8 w-8 text-[#2DD4BF]" />
              <p className="text-sm text-slate-400">Total Complaints</p>
              <p className="mt-2 text-3xl font-bold">{reports.length}</p>
            </div>

            <div className="hg-card rounded-2xl border border-amber-400/25 bg-[#0A1929]/75 p-6 backdrop-blur-xl hover:border-amber-400/60 hover:shadow-xl hover:shadow-amber-400/10">
              <Clock className="mb-4 h-8 w-8 text-amber-300" />
              <p className="text-sm text-slate-400">Active Complaints</p>
              <p className="mt-2 text-3xl font-bold">{activeReports}</p>
            </div>

            <div className="hg-card rounded-2xl border border-emerald-400/25 bg-[#0A1929]/75 p-6 backdrop-blur-xl hover:border-emerald-400/60 hover:shadow-xl hover:shadow-emerald-400/10">
              <CheckCircle2 className="mb-4 h-8 w-8 text-emerald-300" />
              <p className="text-sm text-slate-400">Resolved Complaints</p>
              <p className="mt-2 text-3xl font-bold">{resolvedReports}</p>
            </div>
          </div>
        </Reveal>

        {/* My Complaints */}
        <Reveal className="mt-12" delay={100}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">My Complaints</h2>

            <Link
              href="/report"
              className="hg-btn hg-btn-shimmer rounded-xl bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0D9488]/20"
            >
              + Submit New Complaint
            </Link>
          </div>

          {reportError && (
            <div className="rounded-xl border border-red-400/30 bg-red-400/10 p-5 text-sm text-red-300">
              <AlertCircle className="mr-2 inline h-5 w-5" />
              {reportError}
            </div>
          )}

          {!reportError && reports.length === 0 && (
            <div className="hg-card rounded-2xl border border-dashed border-[#2DD4BF]/25 bg-[#0A1929]/65 p-8 text-center backdrop-blur-xl">
              <FileText className="hg-icon-bob mx-auto mb-4 h-12 w-12 text-[#2DD4BF]" />
              <h3 className="text-lg font-bold">No complaints yet</h3>
              <p className="mt-2 text-sm text-slate-400">
                Your submitted complaints will appear here.
              </p>

              <Link
                href="/report"
                className="hg-btn hg-btn-shimmer mt-5 inline-block rounded-xl bg-[#2DD4BF] px-6 py-3 font-semibold text-[#040B14]"
              >
                Submit Your First Complaint
              </Link>
            </div>
          )}

          <div className="space-y-4">
            {reports.map((report) => {
              const status = getStatus(report.internal_status);

              return (
                <div
                  key={report.id}
                  className="hg-card rounded-2xl border border-white/10 bg-[#0A1929]/70 p-6 backdrop-blur-xl hover:border-[#2DD4BF]/45"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#2DD4BF]">
                        {report.incident_type}
                      </h3>

                      <p className="mt-2 text-xs text-slate-400">
                        Submitted: {formatDate(report.created_at)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.style}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
                    {report.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
                    {report.platform && (
                      <span>Platform: {report.platform}</span>
                    )}

                    {report.incident_date && (
                      <span>
                        Incident date: {formatDate(report.incident_date)}
                      </span>
                    )}
                  </div>

                  <p className="mt-4 break-all text-xs text-slate-500">
                    Complaint ID: {report.id}
                  </p>
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Cyber Safety Services */}
        <Reveal className="mt-12" delay={120}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="mb-2 text-sm font-semibold tracking-wider text-[#60A5FA]">
                HEX-GUARD TOOLS
              </p>
              <h2 className="text-2xl font-bold">
                Cyber Safety Services
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Explore our cybersecurity tools, services and learn more about our team.
              </p>
            </div>

            <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 text-sm font-semibold text-[#2DD4BF]">
              {services.length} Services
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => {
              const Icon = service.icon;
              const isAbout = service.name === "About HEX-GUARD";
              const colors = [
                { b: "hover:border-[#84CC16]/60", bg: "bg-[#84CC16]/12", t: "text-[#A3E635]" },
                { b: "hover:border-[#FB7185]/60", bg: "bg-[#FB7185]/12", t: "text-[#FB7185]" },
                { b: "hover:border-[#F59E0B]/60", bg: "bg-[#F59E0B]/12", t: "text-[#FBBF24]" },
                { b: "hover:border-[#F472B6]/60", bg: "bg-[#F472B6]/12", t: "text-[#F472B6]" },
                { b: "hover:border-[#EF4444]/60", bg: "bg-[#EF4444]/12", t: "text-[#F87171]" },
                { b: "hover:border-[#EAB308]/60", bg: "bg-[#EAB308]/12", t: "text-[#FACC15]" },
                { b: "hover:border-[#C084FC]/60", bg: "bg-[#C084FC]/12", t: "text-[#C084FC]" },
                { b: "hover:border-[#D99B73]/60", bg: "bg-[#D99B73]/12", t: "text-[#D99B73]" },
                { b: "hover:border-[#5EEAD4]/60", bg: "bg-[#5EEAD4]/12", t: "text-[#5EEAD4]" },
                { b: "hover:border-[#F43F5E]/60", bg: "bg-[#F43F5E]/12", t: "text-[#FB7185]" },
                { b: "hover:border-[#FB923C]/60", bg: "bg-[#FB923C]/12", t: "text-[#FB923C]" },
              ];
              const c = colors[index % colors.length];

              return (
                <Link
                  key={service.name}
                  href={service.href}
                  className={`hg-card hg-fade-up hg-delay-${(index % 8) + 1} group rounded-2xl border border-white/10 bg-[#0A1929]/70 p-6 backdrop-blur-xl ${c.b} hover:bg-[#0D2137]/80 hover:shadow-xl hover:shadow-black/30`}
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div className={`rounded-xl border border-white/10 p-3 transition duration-300 group-hover:scale-110 ${c.bg}`}>
                      <Icon className={`h-7 w-7 ${c.t}`} />
                    </div>

                    <span className="text-xs font-semibold tracking-wider text-slate-500">
                      {isAbout
                        ? "OUR TEAM"
                        : `TOOL ${String(index + 1).padStart(2, "0")}`}
                    </span>
                  </div>

                  <h3 className="font-bold transition group-hover:text-white">
                    {service.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {service.description}
                  </p>

                  <p className={`mt-5 text-sm font-semibold transition group-hover:translate-x-1 ${c.t}`}>
                    {isAbout
                      ? "Meet the team →"
                      : "Open Tool →"}
                  </p>
                </Link>
              );
            })}
          </div>
        </Reveal>

        {/* Footer */}
        <footer className="mt-16 border-t border-[#2DD4BF]/15 pt-6 text-center text-sm text-slate-400">
          HEX-GUARD — Your Digital Safety Companion
          <p className="mt-2 text-xs text-[#2DD4BF]">
            A project by HEX-RAIDER
          </p>
        </footer>

      </div>
    </main>
  );
}
