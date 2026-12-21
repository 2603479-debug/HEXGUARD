"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  CalendarDays,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import type { AdminLawyerRecord, OverviewStats } from "@/lib/admin-types";
import BackToDashboard from "../components/BackToDashboard";
import OverviewSection, {
  type AdminTab,
} from "../components/admin/OverviewSection";
import UsersSection from "../components/admin/UsersSection";
import CasesSection from "../components/admin/CasesSection";
import ReportsSection from "../components/admin/ReportsSection";
import LawyersSection from "../components/admin/LawyersSection";
import NotificationsSection from "../components/admin/NotificationsSection";
import AuditLogsSection from "../components/admin/AuditLogsSection";

import ConsultationsSection from "../components/admin/ConsultationsSection";

type DashboardTab = AdminTab | "consultations";

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "cases", label: "Cases", icon: Briefcase },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "lawyers", label: "Lawyers", icon: Scale },
  { id: "consultations", label: "Consultations", icon: CalendarDays },
  { id: "notifications", label: "Announcements", icon: Bell },
  { id: "audit", label: "Audit Logs", icon: Activity },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>("");

  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [lawyers, setLawyers] = useState<AdminLawyerRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [consultationRefresh, setConsultationRefresh] = useState(0);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  const loadOverviewAndLawyers = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ovRes, lwRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/lawyers"),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.replace("/login");
        return;
      }

      if (ovRes.ok) {
        setStats((await ovRes.json()) as OverviewStats);
      }
      if (lwRes.ok) {
        const lwJson = await lwRes.json();
        setLawyers((lwJson.lawyers ?? []) as AdminLawyerRecord[]);
      }
    } catch {
      showToast("error", "Unable to refresh dashboard data.");
    } finally {
      setRefreshing(false);
    }
  }, [router, showToast]);

  // Strict server-verified administrator access check
  useEffect(() => {
    async function verifyAccess() {
      try {
        const res = await fetch("/api/auth/verify-role");
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        if (!json.authenticated) {
          router.replace("/login");
          return;
        }
        if (json.role !== "admin") {
          router.replace(json.redirectTo || "/dashboard");
          return;
        }
        setAdminEmail(json.email || "Administrator");
        setAuthorized(true);
        await loadOverviewAndLawyers();
      } catch {
        router.replace("/login");
      } finally {
        setCheckingAuth(false);
      }
    }
    verifyAccess();
  }, [router, loadOverviewAndLawyers]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#12060E] text-[#F8FAFC]">
        <Loader2 className="h-8 w-8 animate-spin text-[#FB923C]" />
        <p className="text-sm text-[#CBD5E1]">
          Verifying administrator authorization on the server...
        </p>
      </main>
    );
  }

  if (!authorized) return null;

  const activeNav = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#12060E] text-[#F8FAFC]">
      {/* Cosmic Wine & Sunset Gold Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-[#3D1028]/70 blur-[140px]" />
        <div className="hg-float-slow absolute -right-40 top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#FB923C]/16 blur-[145px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-[#F43F5E]/12 blur-[140px]" />
      </div>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#FB923C]/20 bg-[#180712]/95 backdrop-blur-2xl transition-all duration-300 ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileMenuOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FBBF24]/40 bg-gradient-to-br from-[#3D1028] to-[#FB923C]/25 shadow-lg shadow-[#FB923C]/15">
              <ShieldCheck className="text-[#FBBF24]" size={22} />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-black tracking-[0.18em]">
                  HEX<span className="text-[#FB923C]">GUARD</span>
                </p>
                <p className="text-[10px] font-semibold tracking-widest text-[#FBBF24]/80">
                  ADMIN PORTAL
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-[#CBD5E1] lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount =
              item.id === "lawyers"
                ? stats?.pendingLawyerRequests || 0
                : item.id === "reports"
                  ? stats?.flaggedReports || 0
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border border-[#FB923C]/45 bg-gradient-to-r from-[#3D1028] via-[#FB923C]/20 to-transparent text-[#FEF3C7] shadow-lg shadow-[#FB923C]/10"
                    : "border border-transparent text-[#CBD5E1]/80 hover:bg-white/5 hover:text-[#F8FAFC]"
                }`}
              >
                <Icon
                  size={18}
                  className={
                    active
                      ? "shrink-0 text-[#FBBF24]"
                      : "shrink-0 text-[#CBD5E1]/70 group-hover:text-[#FB923C]"
                  }
                />
                {!sidebarCollapsed && (
                  <>
                    <span className="flex-1 truncate text-left">
                      {item.label}
                    </span>
                    {badgeCount > 0 && (
                      <span className="rounded-full bg-[#F43F5E] px-2 py-0.5 text-[10px] font-bold text-white">
                        {badgeCount}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          {!sidebarCollapsed && (
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px]">
              <p className="font-semibold text-[#FBBF24]">Authorized Admin</p>
              <p className="truncate text-[#CBD5E1]/70">{adminEmail}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs text-[#CBD5E1] transition hover:border-[#FB923C]/40 hover:text-white lg:flex"
          >
            {sidebarCollapsed ? (
              <ChevronRight size={15} />
            ) : (
              <>
                <ChevronLeft size={15} /> Collapse
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/12 py-2.5 text-xs font-semibold text-[#FDA4AF] transition hover:bg-[#F43F5E]/22"
          >
            <LogOut size={15} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex min-h-screen flex-col transition-all duration-300 ${
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#FB923C]/15 bg-[#12060E]/85 px-5 py-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-white/15 p-2 text-[#F8FAFC] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div>
              <h1 className="hg-gradient-text bg-gradient-to-r from-[#F8FAFC] via-[#FBBF24] to-[#FB923C] bg-clip-text text-xl font-black text-transparent sm:text-2xl">
                {activeNav.label}
              </h1>
              <p className="text-xs text-[#CBD5E1]/70">
                HexGuard Restricted Administration Center
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <BackToDashboard
              href="/dashboard"
              label="User Dashboard"
              borderColor="rgba(251, 146, 60, 0.35)"
              bgColor="rgba(61, 16, 40, 0.65)"
              textColor="#FDBA74"
            />
            <button
              type="button"
              onClick={() => {
                setConsultationRefresh((value) => value + 1);
                void loadOverviewAndLawyers();
              }}
              disabled={refreshing}
              className="hg-btn inline-flex items-center gap-2 rounded-full border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-4 py-2 text-xs font-semibold text-[#FDE68A] hover:bg-[#FBBF24]/20 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            className={`hg-fade-down fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm font-medium shadow-2xl backdrop-blur-xl ${
              toast.type === "success"
                ? "border-emerald-400/40 bg-[#0B221A]/95 text-emerald-200"
                : "border-[#F43F5E]/45 bg-[#2A0914]/95 text-[#FECDD3]"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
            ) : (
              <ShieldAlert size={18} className="shrink-0 text-[#F43F5E]" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Active Module Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-7 sm:px-8">
          {activeTab === "overview" && stats && (
            <OverviewSection stats={stats} onNavigate={setActiveTab} />
          )}
          {activeTab === "overview" && !stats && (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#FB923C]" />
            </div>
          )}
          {activeTab === "users" && (
            <UsersSection
              onToast={showToast}
              onChanged={loadOverviewAndLawyers}
            />
          )}
          {activeTab === "cases" && (
            <CasesSection
              lawyers={lawyers}
              onToast={showToast}
              onChanged={loadOverviewAndLawyers}
            />
          )}
          {activeTab === "reports" && (
            <ReportsSection
              lawyers={lawyers}
              onToast={showToast}
              onChanged={loadOverviewAndLawyers}
            />
          )}
          {activeTab === "lawyers" && (
            <LawyersSection
              lawyers={lawyers}
              loading={refreshing && lawyers.length === 0}
              onToast={showToast}
              onChanged={loadOverviewAndLawyers}
            />
          )}
          {activeTab === "consultations" && (
            <ConsultationsSection refreshVersion={consultationRefresh} />
          )}
          {activeTab === "notifications" && (
            <NotificationsSection onToast={showToast} />
          )}
          {activeTab === "audit" && <AuditLogsSection onToast={showToast} />}
        </main>

        <footer className="border-t border-white/10 px-6 py-4 text-center text-xs text-[#CBD5E1]/50">
          HEXGUARD Administration Portal · Server-Verified RBAC · Immutable Audit Trail
        </footer>
      </div>
    </div>
  );
}
