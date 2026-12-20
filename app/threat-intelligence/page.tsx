
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import type { ReactNode } from "react";
import {
  ShieldAlert,
  RefreshCw,
  Search,
  ExternalLink,
  AlertTriangle,
  Database,
  Globe2,
  CalendarDays,
  ShieldCheck,
  Radio,
  ArrowLeft,
} from "lucide-react";

interface Threat {
  id: string;
  title: string;
  vendor: string;
  product: string;
  dateAdded: string;
  description: string;
  requiredAction: string;
  dueDate: string;
  ransomware: boolean;
  notes: string;
  category: string;
  source: string;
  sourceUrl: string;
}

interface ThreatResponse {
  success: boolean;
  feedName?: string;
  source?: string;
  sourceUrl?: string;
  catalogVersion?: string | null;
  dateReleased?: string | null;
  totalAvailable?: number;
  totalReturned?: number;
  lastUpdated?: string;
  geographicScope?: string;
  notice?: string;
  vulnerabilities?: Threat[];
  message?: string;
}

export default function ThreatIntelligencePage() {
  const [threats, setThreats] = useState<Threat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [ransomwareOnly, setRansomwareOnly] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [catalogVersion, setCatalogVersion] = useState("");
  const [dateReleased, setDateReleased] = useState("");
  const [notice, setNotice] = useState("");

  const fetchThreats = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/threat-intelligence", {
        cache: "no-store",
      });

      const data: ThreatResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load threat intelligence."
        );
      }

      if (!Array.isArray(data.vulnerabilities)) {
        throw new Error("The API returned an invalid vulnerability list.");
      }

      setThreats(data.vulnerabilities);
      setLastUpdated(data.lastUpdated || "");
      setTotalAvailable(data.totalAvailable || 0);
      setCatalogVersion(data.catalogVersion || "Not provided");
      setDateReleased(data.dateReleased || "");
      setNotice(data.notice || "");
    } catch (err) {
      console.error("Threat intelligence error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchThreats();
  }, [fetchThreats]);

  const filteredThreats = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return threats.filter((threat) => {
      const matchesSearch =
        !searchText ||
        threat.id?.toLowerCase().includes(searchText) ||
        threat.title?.toLowerCase().includes(searchText) ||
        threat.vendor?.toLowerCase().includes(searchText) ||
        threat.product?.toLowerCase().includes(searchText) ||
        threat.description?.toLowerCase().includes(searchText);

      const matchesRansomware =
        !ransomwareOnly || threat.ransomware;

      return matchesSearch && matchesRansomware;
    });
  }, [threats, search, ransomwareOnly]);

  const ransomwareCount = useMemo(
    () => threats.filter((threat) => threat.ransomware).length,
    [threats]
  );

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090B10] text-white">
      {/* Tactical Charcoal & Neon Scarlet/Ice Background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#F43F5E]/18 blur-[130px]" />
        <div className="hg-float-slow absolute -right-40 top-40 h-[26rem] w-[26rem] rounded-full bg-[#38BDF8]/15 blur-[130px]" />
      </div>
      <div className="hg-scanline" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {/* Navigation */}
        <div className="hg-fade-down mb-8 flex flex-wrap items-center justify-between gap-4">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(244, 63, 94, 0.35)"
            bgColor="rgba(244, 63, 94, 0.1)"
            textColor="#FDA4AF"
          />

          <button
            onClick={() => void fetchThreats()}
            disabled={loading}
            className="hg-btn hg-btn-shimmer inline-flex items-center gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-4 py-2.5 text-sm font-medium text-[#7DD3FC] hover:bg-[#38BDF8]/22 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Data
          </button>
        </div>

        {/* Header */}
        <section className="hg-fade-up hg-delay-1 mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#FDA4AF]">
            <Radio size={14} className="hg-border-pulse" />
            Live Threat Feed
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="hg-icon-bob flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#F43F5E]/35 bg-[#F43F5E]/15 shadow-lg shadow-[#F43F5E]/20">
              <ShieldAlert size={34} className="text-[#F43F5E]" />
            </div>

            <div>
              <h1 className="hg-gradient-text bg-gradient-to-r from-[#FFE4E6] via-[#F43F5E] to-[#38BDF8] bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
                Threat Intelligence
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300/80 sm:text-base">
                Monitor vulnerabilities listed in the CISA Known
                Exploited Vulnerabilities Catalog.
              </p>
            </div>
          </div>
        </section>

        {/* Error message */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <AlertTriangle className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-semibold">
                Unable to load threat data
              </p>
              <p className="mt-1 text-sm">{error}</p>
              <button
                onClick={() => void fetchThreats()}
                className="mt-3 text-sm font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Statistics */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Loaded Vulnerabilities"
            value={threats.length}
            icon={<Database size={21} />}
          />

          <StatCard
            title="Catalog Entries"
            value={totalAvailable.toLocaleString()}
            icon={<ShieldCheck size={21} />}
          />

          <StatCard
            title="Ransomware Associated"
            value={ransomwareCount}
            icon={<AlertTriangle size={21} />}
          />

          <StatCard
            title="Data Coverage"
            value="Global"
            icon={<Globe2 size={21} />}
          />
        </section>

        {/* Intelligence source */}
        <section className="mb-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Intelligence Source
              </p>

              <h2 className="mt-1 font-semibold text-white">
                CISA Known Exploited Vulnerabilities Catalog
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Catalog version: {catalogVersion || "Loading..."}
              </p>

              {dateReleased && (
                <p className="mt-1 text-xs text-gray-500">
                  Release date: {dateReleased}
                </p>
              )}
            </div>

            <a
              href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-[#38BDF8] hover:underline"
            >
              Official CISA Catalog
              <ExternalLink size={15} />
            </a>
          </div>

          {lastUpdated && (
            <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
              <CalendarDays size={14} />
              Retrieved: {new Date(lastUpdated).toLocaleString()}
            </div>
          )}
        </section>

        {/* Search and filters */}
        <section className="mb-6">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search CVE, vendor, product or vulnerability..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-rose-400/50"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={ransomwareOnly}
                onChange={(event) =>
                  setRansomwareOnly(event.target.checked)
                }
                className="h-4 w-4 accent-cyan-400"
              />
              Ransomware-associated only
            </label>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Showing {filteredThreats.length} of {threats.length} loaded
            records.
          </p>
        </section>

        {/* Vulnerability records */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Latest Vulnerability Records
            </h2>

            <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-400">
              CISA Feed
            </span>
          </div>

          {loading && threats.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-center">
              <RefreshCw
                size={30}
                className="mx-auto animate-spin text-[#38BDF8]"
              />
              <p className="mt-4 text-sm text-gray-400">
                Retrieving threat intelligence...
              </p>
            </div>
          ) : filteredThreats.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-center">
              <Search
                size={30}
                className="mx-auto text-gray-500"
              />
              <p className="mt-4 font-semibold">
                No matching vulnerabilities found
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Try another search term or change your filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {filteredThreats.map((threat) => (
                <article
                  key={threat.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl transition hover:border-rose-400/30 hover:bg-white/[0.06]"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-1.5 font-mono text-xs font-bold text-[#38BDF8]">
                      {threat.id}
                    </span>

                    {threat.ransomware ? (
                      <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
                        Ransomware Associated
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-400">
                        Exploited Vulnerability
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold leading-7 text-white">
                    {threat.title}
                  </h3>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <InfoItem
                      label="Vendor"
                      value={threat.vendor || "Not specified"}
                    />
                    <InfoItem
                      label="Product"
                      value={threat.product || "Not specified"}
                    />
                    <InfoItem
                      label="Date Added"
                      value={threat.dateAdded || "Not specified"}
                    />
                    <InfoItem
                      label="Remediation Due"
                      value={threat.dueDate || "Not specified"}
                    />
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Description
                    </p>
                    <p className="text-sm leading-6 text-gray-300">
                      {threat.description || "No description available."}
                    </p>
                  </div>

                  <div className="mt-4 rounded-xl border border-purple-400/20 bg-purple-500/10 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                      Required Action
                    </p>
                    <p className="text-sm leading-6 text-gray-300">
                      {threat.requiredAction ||
                        "Consult the official CISA record."}
                    </p>
                  </div>

                  {threat.notes && (
                    <p className="mt-4 text-xs leading-5 text-gray-500">
                      Notes: {threat.notes}
                    </p>
                  )}

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <a
                      href={threat.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:underline"
                    >
                      View Official CVE Record
                      <ExternalLink size={15} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Important notice */}
        <section className="mt-9 rounded-2xl border border-yellow-500/20 bg-yellow-500/[0.06] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={21}
              className="mt-0.5 shrink-0 text-yellow-400"
            />

            <div>
              <h3 className="font-semibold text-yellow-300">
                Important Intelligence Notice
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">
                {notice ||
                  "This catalog contains global vulnerability information. It does not establish that an attack has occurred in Pakistan."}
                {" "}
                HEXGUARD presents this information for cybersecurity
                awareness and educational purposes. Verify remediation
                guidance with the official source.
              </p>
            </div>
          </div>
        </section>

        <footer className="mt-10 border-t border-white/10 py-6 text-center text-xs text-gray-600">
          HEXGUARD Threat Intelligence • Data provided by CISA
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
  value: string | number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <span className="text-[#38BDF8]">{icon}</span>
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-200">
        {value}
      </p>
    </div>
  );
}
