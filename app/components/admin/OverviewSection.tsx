"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserX,
  Users,
} from "lucide-react";
import type { OverviewStats } from "@/lib/admin-types";
import { AdminBadge, AdminStatCard, formatDateTime } from "./AdminUI";

export type AdminTab =
  | "overview"
  | "users"
  | "cases"
  | "reports"
  | "lawyers"
  | "notifications"
  | "audit";

export default function OverviewSection({
  stats,
  onNavigate,
}: {
  stats: OverviewStats;
  onNavigate: (tab: AdminTab) => void;
}) {
  const maxTrend = Math.max(
    1,
    ...stats.activityTrend.flatMap((d) => [d.reports, d.cases])
  );
  const maxCat = Math.max(1, ...stats.reportsByCategory.map((c) => c.count));
  const totalStatus = stats.casesByStatus.reduce((sum, s) => sum + s.count, 0);

  const missingMigrations = Object.entries(stats.migrationsApplied)
    .filter(([, applied]) => !applied)
    .map(([name]) => name);

  return (
    <div className="space-y-7">
      {/* Honest configuration notices (no fake data!) */}
      {(!stats.serviceRoleConfigured || missingMigrations.length > 0) && (
        <div className="hg-fade-up rounded-2xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-4 text-sm text-[#FEF3C7]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 shrink-0 text-[#FBBF24]" size={18} />
            <div className="space-y-1">
              <p className="font-semibold">Administrator setup notes</p>
              {!stats.serviceRoleConfigured && (
                <p className="text-xs leading-5 text-[#FEF3C7]/85">
                  <code>SUPABASE_SERVICE_ROLE_KEY</code> is not configured in
                  server env yet. Add it on the server (never{" "}
                  <code>NEXT_PUBLIC_</code>) to enable listing all Supabase Auth
                  users, permanent deletions, bans, and secure role updates.
                </p>
              )}
              {missingMigrations.length > 0 && (
                <p className="text-xs leading-5 text-[#FEF3C7]/85">
                  SQL migration pending for:{" "}
                  <strong>{missingMigrations.join(", ")}</strong>. Apply{" "}
                  <code>
                    supabase/migrations/20261221_hexguard_admin_portal.sql
                  </code>{" "}
                  in your Supabase SQL Editor when ready.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Registered Users"
          value={stats.totalUsers}
          icon={<Users size={20} />}
          accent="orange"
          sublabel="From Auth & profiles"
          onClick={() => onNavigate("users")}
        />
        <AdminStatCard
          label="Registered Lawyers"
          value={stats.totalLawyers}
          icon={<Scale size={20} />}
          accent="gold"
          sublabel={`${stats.pendingLawyerRequests} pending verification`}
          onClick={() => onNavigate("lawyers")}
        />
        <AdminStatCard
          label="Active Cases"
          value={stats.activeCases}
          icon={<Briefcase size={20} />}
          accent="rose"
          sublabel={`${stats.pendingCases} pending · ${stats.resolvedCases} resolved`}
          onClick={() => onNavigate("cases")}
        />
        <AdminStatCard
          label="Cybercrime Reports"
          value={stats.totalReports}
          icon={<FileText size={20} />}
          accent="orange"
          sublabel={`${stats.flaggedReports} flagged`}
          onClick={() => onNavigate("reports")}
        />
        <AdminStatCard
          label="Pending Cases"
          value={stats.pendingCases}
          icon={<Clock size={20} />}
          accent="gold"
          onClick={() => onNavigate("cases")}
        />
        <AdminStatCard
          label="Resolved Cases"
          value={stats.resolvedCases}
          icon={<CheckCircle2 size={20} />}
          accent="emerald"
          onClick={() => onNavigate("cases")}
        />
        <AdminStatCard
          label="Suspended / Blocked"
          value={stats.suspendedAccounts + stats.blockedAccounts}
          icon={<UserX size={20} />}
          accent="rose"
          sublabel={`${stats.suspendedAccounts} suspended · ${stats.blockedAccounts} blocked`}
          onClick={() => onNavigate("users")}
        />
        <AdminStatCard
          label="Pending Lawyers"
          value={stats.pendingLawyerRequests}
          icon={<ShieldAlert size={20} />}
          accent="gold"
          sublabel="Awaiting Bar Council review"
          onClick={() => onNavigate("lawyers")}
        />
      </div>

      {/* Quick Actions */}
      <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-5 backdrop-blur-xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#FBBF24]">
          Quick Actions
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Review Lawyers", tab: "lawyers" as AdminTab, icon: Scale },
            { label: "Investigate Cases", tab: "cases" as AdminTab, icon: Briefcase },
            { label: "Triage Reports", tab: "reports" as AdminTab, icon: FileText },
            { label: "Publish Announcement", tab: "notifications" as AdminTab, icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="hg-btn flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm font-semibold text-[#F8FAFC] hover:border-[#FB923C]/50 hover:bg-[#3D1028]/65"
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={17} className="text-[#FB923C]" />
                  {item.label}
                </span>
                <ArrowRight size={15} className="text-[#FBBF24]" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 7-Day Activity Bar Chart */}
        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl lg:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                7-Day Submission Trend
              </h3>
              <p className="text-xs text-[#CBD5E1]/70">
                Real reports and cases created over the past week
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#CBD5E1]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB923C]" />
                Reports
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
                Cases
              </span>
            </div>
          </div>

          <div className="flex h-48 items-end justify-between gap-3 pt-4">
            {stats.activityTrend.map((day) => (
              <div
                key={day.label}
                className="group flex flex-1 flex-col items-center gap-2"
              >
                <div className="flex h-36 w-full items-end justify-center gap-1.5">
                  <div
                    title={`${day.reports} report(s)`}
                    className="w-full max-w-[18px] rounded-t-md bg-gradient-to-t from-[#F43F5E] to-[#FB923C] transition-all duration-500 group-hover:brightness-125"
                    style={{
                      height: `${Math.max(day.reports > 0 ? 10 : 4, (day.reports / maxTrend) * 100)}%`,
                    }}
                  />
                  <div
                    title={`${day.cases} case(s)`}
                    className="w-full max-w-[18px] rounded-t-md bg-gradient-to-t from-[#FB923C] to-[#FBBF24] transition-all duration-500 group-hover:brightness-125"
                    style={{
                      height: `${Math.max(day.cases > 0 ? 10 : 4, (day.cases / maxTrend) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#CBD5E1]/75">
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Case Status Breakdown */}
        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl">
          <h3 className="text-base font-bold text-[#F8FAFC]">
            Cases by Status
          </h3>
          <p className="mb-5 text-xs text-[#CBD5E1]/70">
            {totalStatus} total tracked record(s)
          </p>
          <div className="space-y-3">
            {stats.casesByStatus.map((item) => {
              const pct =
                totalStatus > 0 ? Math.round((item.count / totalStatus) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">{item.label}</span>
                    <span className="font-semibold text-[#F8FAFC]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Breakdown & Recent Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F8FAFC]">
              Reports by Category
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("reports")}
              className="text-xs font-semibold text-[#FB923C] hover:text-[#FBBF24]"
            >
              View all →
            </button>
          </div>

          {stats.reportsByCategory.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#CBD5E1]/60">
              No cybercrime reports recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.reportsByCategory.map((cat) => (
                <div key={cat.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="truncate pr-2 text-[#CBD5E1]">
                      {cat.label}
                    </span>
                    <span className="font-semibold text-[#FBBF24]">
                      {cat.count}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F43F5E] via-[#FB923C] to-[#FBBF24] transition-all duration-700"
                      style={{ width: `${(cat.count / maxCat) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Admin Activity */}
        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
              <Activity size={17} className="text-[#FB923C]" />
              Recent Admin Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("audit")}
              className="text-xs font-semibold text-[#FB923C] hover:text-[#FBBF24]"
            >
              Audit log →
            </button>
          </div>

          {stats.recentAuditLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#CBD5E1]/60">
              {stats.migrationsApplied.auditLogs
                ? "No administrative actions recorded yet."
                : "Apply the SQL migration to activate immutable audit logging."}
            </p>
          ) : (
            <div className="space-y-3">
              {stats.recentAuditLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#FBBF24]">
                      {log.action}
                    </span>
                    <span className="text-[#CBD5E1]/55">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#CBD5E1]/80">
                    {log.admin_email || "Admin"} · {log.entity_type}
                    {log.reason ? ` — ${log.reason}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Cases & Reports */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F8FAFC]">Recent Cases</h3>
            <button
              type="button"
              onClick={() => onNavigate("cases")}
              className="text-xs font-semibold text-[#FB923C] hover:text-[#FBBF24]"
            >
              Manage →
            </button>
          </div>
          {stats.recentCases.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#CBD5E1]/60">
              No cases available.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.recentCases.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                      {c.title}
                    </p>
                    <p className="text-xs text-[#CBD5E1]/60">
                      {c.case_number || c.category} ·{" "}
                      {formatDateTime(c.created_at)}
                    </p>
                  </div>
                  <AdminBadge value={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hg-card rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F8FAFC]">
              Recent Reports
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("reports")}
              className="text-xs font-semibold text-[#FB923C] hover:text-[#FBBF24]"
            >
              Manage →
            </button>
          </div>
          {stats.recentReports.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#CBD5E1]/60">
              No reports submitted yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.recentReports.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                      {r.incident_type}
                    </p>
                    <p className="text-xs text-[#CBD5E1]/60">
                      {r.complainant_name || "Client"} ·{" "}
                      {formatDateTime(r.created_at)}
                    </p>
                  </div>
                  <AdminBadge value={r.internal_status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
