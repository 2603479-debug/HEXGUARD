
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ArrowLeft,
  FolderOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  FileText,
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

export default function MyCasesPage() {
  const supabase = createClient();

  const [cases, setCases] = useState<CyberReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCases() {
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
      .from("cyber_reports")
      .select(
        "id, incident_type, description, incident_date, platform, internal_status, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setCases([]);
    } else {
      setCases((data || []) as CyberReport[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCases();
  }, []);

  function formatStatus(status: string | null) {
    if (!status) return "Submitted";

    return status
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function statusColor(status: string | null) {
    switch (status) {
      case "resolved":
        return "text-green-400 border-green-400/30 bg-green-400/10";
      case "in_progress":
        return "text-cyan-300 border-cyan-300/30 bg-cyan-300/10";
      case "under_review":
        return "text-purple-300 border-purple-300/30 bg-purple-300/10";
      default:
        return "text-yellow-300 border-yellow-300/30 bg-yellow-300/10";
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060818] text-white px-5 py-8 md:px-10">
      {/* Midnight Cobalt & Periwinkle Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#818CF8]/18 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#38BDF8]/15 blur-[145px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="mb-8">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(129, 140, 248, 0.35)"
            bgColor="rgba(129, 140, 248, 0.12)"
            textColor="#C7D2FE"
          />
        </div>

        <div className="hg-fade-up flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-[#818CF8] text-sm font-semibold tracking-[0.25em] mb-2">
              CLIENT PORTAL
            </p>
            <h1 className="hg-gradient-text bg-gradient-to-r from-[#E0E7FF] via-[#818CF8] to-[#38BDF8] bg-clip-text text-3xl md:text-4xl font-bold text-transparent">
              My Cases
            </h1>
            <p className="text-indigo-100/65 mt-2">
              View and track the complaints you have submitted.
            </p>
          </div>

          <button
            onClick={loadCases}
            disabled={loading}
            className="hg-btn hg-btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/15 hover:bg-[#818CF8]/25 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="hg-fade-up hg-delay-1 grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="hg-card rounded-2xl border border-[#818CF8]/20 bg-[#101433]/75 p-5 backdrop-blur-xl">
            <p className="text-gray-400 text-sm">Total Cases</p>
            <h2 className="text-3xl font-bold text-[#818CF8] mt-2">
              {cases.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-gray-400 text-sm">Active Cases</p>
            <h2 className="text-3xl font-bold text-purple-300 mt-2">
              {cases.filter(
                (item) =>
                  item.internal_status !== "resolved"
              ).length}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-gray-400 text-sm">Resolved Cases</p>
            <h2 className="text-3xl font-bold text-green-400 mt-2">
              {cases.filter(
                (item) =>
                  item.internal_status === "resolved"
              ).length}
            </h2>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300">
            <div className="flex items-center gap-2 mb-1">
              <AlertCircle size={18} />
              Could not load your cases
            </div>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-gray-400">
            <RefreshCw className="animate-spin mx-auto mb-3" size={28} />
            Loading your cases...
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] text-center py-16 px-5">
            <FolderOpen
              size={45}
              className="mx-auto text-[#818CF8] mb-4"
            />
            <h2 className="text-xl font-semibold mb-2">
              No Cases Found
            </h2>
            <p className="text-gray-400 mb-6">
              You have not submitted any complaints yet.
            </p>
            <Link
              href="/submit-complaint"
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 bg-[#312E81] border border-[#818CF8]/40 hover:bg-[#4338CA] transition"
            >
              <FileText size={18} />
              Submit a Complaint
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {cases.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 md:p-6 hover:border-[#818CF8]/30 transition"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-2">
                      CASE ID: {item.id.slice(0, 8).toUpperCase()}
                    </p>
                    <h2 className="text-xl font-semibold">
                      {item.incident_type}
                    </h2>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusColor(
                      item.internal_status
                    )}`}
                  >
                    {item.internal_status === "resolved" ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <Clock size={14} />
                    )}
                    {formatStatus(item.internal_status)}
                  </span>
                </div>

                <p className="text-gray-300 text-sm leading-7 whitespace-pre-wrap">
                  {item.description}
                </p>

                <div className="flex flex-wrap gap-x-6 gap-y-3 mt-5 pt-4 border-t border-white/10 text-sm text-gray-400">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={16} className="text-[#818CF8]" />
                    Submitted:{" "}
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>

                  {item.platform && (
                    <span>
                      Platform: {item.platform}
                    </span>
                  )}

                  {item.incident_date && (
                    <span>
                      Incident date:{" "}
                      {new Date(item.incident_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-500 mt-8 text-center">
          Case statuses shown here are internal HEX-GUARD tracking
          statuses. Submitting a report here does not automatically
          file an official complaint with NCCIA.
        </p>
      </div>
    </main>
  );
}
