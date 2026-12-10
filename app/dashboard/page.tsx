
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
  MailSearch,
} from "lucide-react";

import { createClient } from "../../lib/supabase";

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
      style: "border-[#64E9F5]/30 bg-[#64E9F5]/10 text-[#64E9F5]",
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
      name: "Email Header Analyzer",
      description:
        "Inspect sender identity, Reply-To mismatches, SPF, DKIM, DMARC results, and suspicious email routing.",
      href: "/email-header-analyzer",
      icon: MailSearch,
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
      <main className="flex min-h-screen items-center justify-center bg-[#040206] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#64E9F5]" />
        <p className="ml-3">Loading dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-10 w-10 text-[#64E9F5]" />
            <h1 className="text-2xl font-extrabold">HEX-GUARD</h1>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-[#64E9F5] px-5 py-3 font-semibold text-[#040206] transition hover:bg-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </header>

        {/* Welcome Section */}
        <section className="mt-10">
          <div className="rounded-3xl border border-[#3B0F6A] bg-gradient-to-br from-[#3B0F6A]/40 to-white/[0.03] p-8 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <User className="h-8 w-8 text-[#64E9F5]" />
              <div>
                <h2 className="text-3xl font-bold">
                  Welcome to HEX-GUARD!
                </h2>
                <p className="mt-2 text-gray-300">
                  Your digital safety dashboard.
                </p>
              </div>
            </div>

            <p className="mt-6 break-all text-sm text-[#64E9F5]">
              Logged in as: {email}
            </p>
          </div>
        </section>

        {/* Complaint Overview */}
        <section className="mt-10">
          <h2 className="mb-5 text-2xl font-bold">
            My Complaint Overview
          </h2>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6">
              <ClipboardList className="mb-4 h-8 w-8 text-[#64E9F5]" />
              <p className="text-sm text-gray-400">Total Complaints</p>
              <p className="mt-2 text-3xl font-bold">{reports.length}</p>
            </div>

            <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6">
              <Clock className="mb-4 h-8 w-8 text-yellow-300" />
              <p className="text-sm text-gray-400">Active Complaints</p>
              <p className="mt-2 text-3xl font-bold">{activeReports}</p>
            </div>

            <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6">
              <CheckCircle2 className="mb-4 h-8 w-8 text-green-300" />
              <p className="text-sm text-gray-400">Resolved Complaints</p>
              <p className="mt-2 text-3xl font-bold">{resolvedReports}</p>
            </div>
          </div>
        </section>

        {/* My Complaints */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">My Complaints</h2>

            <Link
              href="/report"
              className="rounded-xl bg-[#3B0F6A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#50158b]"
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
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
              <FileText className="mx-auto mb-4 h-12 w-12 text-[#64E9F5]" />
              <h3 className="text-lg font-bold">No complaints yet</h3>
              <p className="mt-2 text-sm text-gray-400">
                Your submitted complaints will appear here.
              </p>

              <Link
                href="/report"
                className="mt-5 inline-block rounded-xl bg-[#64E9F5] px-6 py-3 font-semibold text-[#040206] transition hover:bg-white"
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
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-[#64E9F5]/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#64E9F5]">
                        {report.incident_type}
                      </h3>

                      <p className="mt-2 text-xs text-gray-400">
                        Submitted: {formatDate(report.created_at)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.style}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-gray-300">
                    {report.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-400">
                    {report.platform && (
                      <span>Platform: {report.platform}</span>
                    )}

                    {report.incident_date && (
                      <span>
                        Incident date: {formatDate(report.incident_date)}
                      </span>
                    )}
                  </div>

                  <p className="mt-4 break-all text-xs text-gray-500">
                    Complaint ID: {report.id}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cyber Safety Services */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="mb-2 text-sm font-semibold tracking-wider text-[#64E9F5]">
                HEX-GUARD TOOLS
              </p>
              <h2 className="text-2xl font-bold">
                Cyber Safety Services
              </h2>
              <p className="mt-2 text-sm text-gray-400">
                Explore our cybersecurity tools, services and learn more about our team.
              </p>
            </div>

            <span className="rounded-full border border-[#64E9F5]/30 bg-[#64E9F5]/10 px-4 py-2 text-sm font-semibold text-[#64E9F5]">
              {services.length} Services
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => {
              const Icon = service.icon;
              const isAbout = service.name === "About HEX-GUARD";

              return (
                <Link
                  key={service.name}
                  href={service.href}
                  className="group rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#64E9F5]/60 hover:bg-[#3B0F6A]/20"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-[#64E9F5]/20 bg-[#3B0F6A]/40 p-3">
                      <Icon className="h-7 w-7 text-[#64E9F5]" />
                    </div>

                    <span className="text-xs text-gray-500">
                      {isAbout
                        ? "OUR TEAM"
                        : `TOOL ${String(index + 1).padStart(2, "0")}`}
                    </span>
                  </div>

                  <h3 className="font-bold transition group-hover:text-[#64E9F5]">
                    {service.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    {service.description}
                  </p>

                  <p className="mt-5 text-sm font-semibold text-[#64E9F5]">
                    {isAbout
                      ? "Meet the team →"
                      : "Open Tool →"}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-sm text-gray-400">
          HEX-GUARD — Your Digital Safety Companion
          <p className="mt-2 text-xs text-[#64E9F5]">
            A project by HEX-RAIDER
          </p>
        </footer>

      </div>
    </main>
  );
}
