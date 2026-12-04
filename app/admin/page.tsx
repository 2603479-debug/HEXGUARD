
"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  Scale,
  FileText,
  MessageSquareWarning,
  BookOpen,
  Activity,
  LockKeyhole,
  Settings,
  ClipboardList,
  UserCheck,
} from "lucide-react";

import { createClient } from "../../lib/supabase";

type Lawyer = {
  id: string;
  user_id: string | null;
  full_name: string;
  specialization: string | null;
  city: string | null;
  bar_council: string | null;
  bar_registration_number: string | null;
  education: string | null;
  experience_years: number | null;
  introduction: string | null;
  verification_status: string | null;
  created_at: string | null;
};

type CyberReport = {
  id: string;
  user_id: string;
  incident_type: string;
  description: string;
  incident_date: string | null;
  platform: string | null;
  internal_status: string | null;
  created_at: string | null;
  assigned_lawyer_id: string | null;
};

export default function AdminDashboard() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(false);

  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [reports, setReports] = useState<CyberReport[]>([]);

  const [selectedLawyers, setSelectedLawyers] = useState<
    Record<string, string>
  >({});

  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // Load lawyer applications
  const loadLawyers = useCallback(async () => {
    const { data, error } = await supabase
      .from("lawyers")
      .select(
        "id, user_id, full_name, specialization, city, bar_council, bar_registration_number, education, experience_years, introduction, verification_status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load lawyer applications: " + error.message);
      return;
    }

    setLawyers((data || []) as Lawyer[]);
  }, [supabase]);

  // Load cybercrime reports
  const loadReports = useCallback(async () => {
    const { data, error } = await supabase
      .from("cyber_reports")
      .select(
        "id, user_id, incident_type, description, incident_date, platform, internal_status, created_at, assigned_lawyer_id"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load cybercrime reports: " + error.message);
      return;
    }

    const loadedReports = (data || []) as CyberReport[];
    setReports(loadedReports);

    // Keep existing assignments selected in the dropdowns.
    setSelectedLawyers((previous) => {
      const updated = { ...previous };

      loadedReports.forEach((report) => {
        if (report.assigned_lawyer_id) {
          updated[report.id] = report.assigned_lawyer_id;
        }
      });

      return updated;
    });
  }, [supabase]);

  const refreshDashboard = useCallback(async () => {
    setMessage("");
    await Promise.all([loadLawyers(), loadReports()]);
  }, [loadLawyers, loadReports]);

  // Check administrator access
  useEffect(() => {
    async function initialize() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/login");
        return;
      }

      if (user.app_metadata?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      setAdmin(true);

      await Promise.all([loadLawyers(), loadReports()]);

      setLoading(false);
    }

    initialize();
  }, [router, supabase, loadLawyers, loadReports]);

  // Approve or reject lawyer applications
  async function updateStatus(
    lawyerId: string,
    status: "approved" | "rejected"
  ) {
    const confirmation = window.confirm(
      status === "approved"
        ? "Have you independently verified this lawyer's credentials with the relevant Bar Council?"
        : "Are you sure you want to reject this application?"
    );

    if (!confirmation) return;

    setUpdatingId(lawyerId);
    setMessage("");

    const { error } = await supabase
      .from("lawyers")
      .update({ verification_status: status })
      .eq("id", lawyerId);

    if (error) {
      setMessage("Lawyer update failed: " + error.message);
    } else {
      setMessage(
        status === "approved"
          ? "Lawyer application approved."
          : "Lawyer application rejected."
      );

      await loadLawyers();
    }

    setUpdatingId(null);
  }

  // Assign an approved lawyer to a cybercrime report
  async function assignLawyer(reportId: string) {
    const lawyerId = selectedLawyers[reportId];

    if (!lawyerId) {
      setMessage("Please select a lawyer before assigning the case.");
      return;
    }

    const selectedLawyer = lawyers.find(
      (lawyer) =>
        lawyer.id === lawyerId &&
        lawyer.verification_status === "approved"
    );

    if (!selectedLawyer) {
      setMessage("Only approved lawyers can be assigned to cases.");
      return;
    }

    const confirmation = window.confirm(
      `Assign this case to ${selectedLawyer.full_name}?`
    );

    if (!confirmation) return;

    setAssigningId(reportId);
    setMessage("");

    const { error } = await supabase.rpc("admin_assign_case", {
      p_case_id: reportId,
      p_lawyer_id: lawyerId,
    });

    if (error) {
      setMessage("Case assignment failed: " + error.message);
    } else {
      setMessage(
        `Case successfully assigned to ${selectedLawyer.full_name}.`
      );

      await loadReports();
    }

    setAssigningId(null);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#040206] text-[#64E9F5] flex items-center justify-center">
        Checking administrator access...
      </main>
    );
  }

  if (!admin) return null;

  const pending = lawyers.filter(
    (lawyer) => lawyer.verification_status === "pending"
  );

  const approved = lawyers.filter(
    (lawyer) => lawyer.verification_status === "approved"
  );

  const rejected = lawyers.filter(
    (lawyer) => lawyer.verification_status === "rejected"
  );

  const assignedReports = reports.filter(
    (report) => report.assigned_lawyer_id !== null
  );

  const unassignedReports = reports.filter(
    (report) => !report.assigned_lawyer_id
  );

  const sections = [
    {
      title: "Users",
      description: "Registered accounts and account management.",
      detail: "User listing and account suspension are not connected yet.",
      icon: Users,
      href: "#users",
    },
    {
      title: "Lawyers",
      description: "Review professional applications.",
      detail: `${pending.length} applications currently pending review.`,
      icon: Scale,
      href: "#lawyers",
    },
    {
      title: "Reports",
      description: "Manage cybercrime incident records.",
      detail: `${reports.length} reports currently recorded.`,
      icon: FileText,
      href: "#reports",
    },
    {
      title: "Moderation",
      description: "Review community submissions and reported numbers.",
      detail: "Moderation tools are not connected yet.",
      icon: MessageSquareWarning,
      href: "#moderation",
    },
    {
      title: "Awareness Articles",
      description: "Manage cybersecurity awareness content.",
      detail: "Article management is not connected yet.",
      icon: BookOpen,
      href: "#articles",
    },
    {
      title: "Activity Logs",
      description: "Review administrative activity and audit history.",
      detail: "Audit logging is not connected yet.",
      icon: Activity,
      href: "#activity",
    },
  ];

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-10 text-white">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#64E9F5]/30 bg-[#3B0F6A]/40 p-3">
              <ShieldCheck size={30} className="text-[#64E9F5]" />
            </div>

            <div>
              <h1 className="text-2xl font-bold">HEX-GUARD</h1>
              <p className="text-sm text-gray-400">
                Administrator Dashboard
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2 text-red-300 transition hover:bg-red-500/20"
          >
            <LogOut size={17} />
            Logout
          </button>
        </header>

        {/* Introduction */}
        <section className="mb-9">
          <p className="mb-2 text-sm text-[#64E9F5]">
            ADMINISTRATION
          </p>

          <h2 className="text-3xl font-bold">
            Platform Management
          </h2>

          <p className="mt-2 text-gray-400">
            Manage platform operations, professional verification,
            and community safety.
          </p>
        </section>

        {/* Navigation cards */}
        <section className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <a
                key={section.title}
                href={section.href}
                className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-5 transition hover:-translate-y-1 hover:border-[#64E9F5]/60 hover:bg-[#3B0F6A]/20"
              >
                <Icon size={27} className="mb-4 text-[#64E9F5]" />

                <h3 className="font-bold">{section.title}</h3>

                <p className="mt-2 text-sm text-gray-400">
                  {section.description}
                </p>

                <p className="mt-3 text-xs text-[#64E9F5]">
                  {section.detail}
                </p>
              </a>
            );
          })}
        </section>

        {/* Global message */}
        {message && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-[#64E9F5]/30 bg-[#3B0F6A]/20 p-4 text-sm text-gray-200"
          >
            {message}
          </div>
        )}

        {/* Refresh */}
        <div className="mb-8 flex justify-end">
          <button
            onClick={refreshDashboard}
            className="flex items-center gap-2 rounded-xl border border-[#64E9F5]/30 px-4 py-2 text-[#64E9F5] hover:bg-[#3B0F6A]/30"
          >
            <RefreshCw size={16} />
            Refresh Dashboard
          </button>
        </div>

        {/* Lawyer verification */}
        <section id="lawyers" className="mb-12 scroll-mt-6">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">
              Lawyer Verification
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Review professional applications and verify credentials.
            </p>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Applications"
              value={lawyers.length}
              icon={<Users size={25} />}
            />
            <StatCard
              title="Pending"
              value={pending.length}
              icon={<Clock size={25} />}
            />
            <StatCard
              title="Approved"
              value={approved.length}
              icon={<CheckCircle size={25} />}
            />
            <StatCard
              title="Rejected"
              value={rejected.length}
              icon={<XCircle size={25} />}
            />
          </div>

          {lawyers.length === 0 ? (
            <EmptyState
              icon={<Scale size={40} />}
              title="No lawyer applications yet"
              description="Applications submitted through the lawyer profile page will appear here."
            />
          ) : (
            <div className="space-y-5">
              {lawyers.map((lawyer) => (
                <article
                  key={lawyer.id}
                  className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-5 md:p-7"
                >
                  <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold">
                        {lawyer.full_name}
                      </h3>

                      <p className="mt-1 text-[#64E9F5]">
                        {lawyer.specialization ||
                          "Specialization not provided"}
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        {lawyer.city || "City not provided"}
                      </p>
                    </div>

                    <StatusBadge
                      status={lawyer.verification_status || "pending"}
                    />
                  </div>

                  <div className="grid gap-4 text-sm sm:grid-cols-2">
                    <Detail
                      label="Bar Council"
                      value={lawyer.bar_council}
                    />
                    <Detail
                      label="Registration Number"
                      value={lawyer.bar_registration_number}
                    />
                    <Detail
                      label="Education"
                      value={lawyer.education}
                    />
                    <Detail
                      label="Experience"
                      value={
                        lawyer.experience_years === null
                          ? null
                          : `${lawyer.experience_years} years`
                      }
                    />
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 text-xs text-gray-400">
                      Professional Introduction
                    </p>

                    <p className="whitespace-pre-wrap text-sm text-gray-300">
                      {lawyer.introduction ||
                        "No introduction provided"}
                    </p>
                  </div>

                  <p className="mt-4 break-all text-xs text-gray-500">
                    Application ID: {lawyer.id}
                  </p>

                  {lawyer.verification_status === "pending" && (
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        disabled={updatingId === lawyer.id}
                        onClick={() =>
                          updateStatus(lawyer.id, "approved")
                        }
                        className="flex items-center gap-2 rounded-xl bg-[#64E9F5] px-5 py-3 font-semibold text-[#040206] disabled:opacity-50"
                      >
                        <CheckCircle size={17} />
                        {updatingId === lawyer.id
                          ? "Updating..."
                          : "Approve"}
                      </button>

                      <button
                        disabled={updatingId === lawyer.id}
                        onClick={() =>
                          updateStatus(lawyer.id, "rejected")
                        }
                        className="flex items-center gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-5 py-3 text-red-300 disabled:opacity-50"
                      >
                        <XCircle size={17} />
                        Reject
                      </button>
                    </div>
                  )}

                  <p className="mt-4 text-xs text-gray-500">
                    Only approve after independently verifying the
                    lawyer's credentials with the relevant Bar Council.
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Cybercrime case management */}
        <section id="reports" className="mb-12 scroll-mt-6">
          <div className="mb-5">
            <p className="mb-2 text-sm text-[#64E9F5]">
              CASE MANAGEMENT
            </p>

            <h2 className="text-2xl font-bold">
              Cybercrime Reports
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Review submitted reports and assign them to approved lawyers.
            </p>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Reports"
              value={reports.length}
              icon={<ClipboardList size={25} />}
            />

            <StatCard
              title="Unassigned Reports"
              value={unassignedReports.length}
              icon={<Clock size={25} />}
            />

            <StatCard
              title="Assigned Reports"
              value={assignedReports.length}
              icon={<UserCheck size={25} />}
            />
          </div>

          {reports.length === 0 ? (
            <EmptyState
              icon={<FileText size={40} />}
              title="No cybercrime reports found"
              description="Reports submitted through the client complaint form will appear here."
            />
          ) : (
            <div className="space-y-5">
              {reports.map((report) => {
                const currentLawyer = lawyers.find(
                  (lawyer) =>
                    lawyer.id === report.assigned_lawyer_id
                );

                return (
                  <article
                    key={report.id}
                    className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-5 md:p-7"
                  >
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold">
                          {report.incident_type}
                        </h3>

                        <p className="mt-1 text-sm text-gray-400">
                          Submitted:{" "}
                          {formatDate(report.created_at)}
                        </p>
                      </div>

                      <StatusBadge
                        status={report.internal_status || "submitted"}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Detail
                        label="Platform"
                        value={report.platform}
                      />

                      <Detail
                        label="Incident Date"
                        value={formatDate(report.incident_date)}
                      />
                    </div>

                    <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
                      <p className="mb-2 text-xs text-gray-500">
                        Incident Description
                      </p>

                      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                        {report.description}
                      </p>
                    </div>

                    <p className="mt-4 break-all text-xs text-gray-500">
                      Report ID: {report.id}
                    </p>

                    <div className="mt-6 rounded-xl border border-[#64E9F5]/20 bg-[#3B0F6A]/15 p-4">
                      <h4 className="mb-3 font-semibold text-[#64E9F5]">
                        Lawyer Assignment
                      </h4>

                      {approved.length === 0 ? (
                        <p className="text-sm text-yellow-300">
                          No approved lawyers are available. Approve a
                          lawyer application before assigning this report.
                        </p>
                      ) : (
                        <>
                          <label
                            htmlFor={`lawyer-${report.id}`}
                            className="mb-2 block text-sm text-gray-300"
                          >
                            Select an approved lawyer
                          </label>

                          <select
                            id={`lawyer-${report.id}`}
                            value={selectedLawyers[report.id] || ""}
                            onChange={(event) =>
                              setSelectedLawyers((previous) => ({
                                ...previous,
                                [report.id]: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-[#64E9F5]/30 bg-[#040206] px-4 py-3 text-sm text-white outline-none focus:border-[#64E9F5]"
                          >
                            <option value="">
                              Choose a lawyer
                            </option>

                            {approved.map((lawyer) => (
                              <option
                                key={lawyer.id}
                                value={lawyer.id}
                              >
                                {lawyer.full_name}
                                {lawyer.specialization
                                  ? ` — ${lawyer.specialization}`
                                  : ""}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => assignLawyer(report.id)}
                            disabled={
                              assigningId === report.id ||
                              !selectedLawyers[report.id]
                            }
                            className="mt-4 flex items-center gap-2 rounded-xl bg-[#64E9F5] px-5 py-3 font-semibold text-[#040206] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <UserCheck size={17} />

                            {assigningId === report.id
                              ? "Assigning..."
                              : report.assigned_lawyer_id
                                ? "Update Assignment"
                                : "Assign Lawyer"}
                          </button>
                        </>
                      )}

                      {report.assigned_lawyer_id && (
                        <div className="mt-4 border-t border-white/10 pt-4">
                          <p className="text-xs text-gray-400">
                            Currently assigned to
                          </p>

                          <p className="mt-1 font-semibold text-[#64E9F5]">
                            {currentLawyer?.full_name ||
                              "Assigned lawyer (profile unavailable)"}
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Users */}
        <PlaceholderSection
          id="users"
          title="User Management"
          description="Registered accounts and account safety."
          icon={<Users size={25} />}
          items={[
            "View registered user accounts",
            "Review account-related abuse reports",
            "Design a secure account suspension process",
          ]}
        />

        {/* Moderation */}
        <PlaceholderSection
          id="moderation"
          title="Community Moderation"
          description="Review community content and reported phone numbers."
          icon={<MessageSquareWarning size={25} />}
          items={[
            "Review inappropriate community submissions",
            "Moderate reported phone numbers before publication",
            "Prevent unverified public accusations",
          ]}
        />

        {/* Awareness articles */}
        <PlaceholderSection
          id="articles"
          title="Awareness Articles"
          description="Educational content for platform users."
          icon={<BookOpen size={25} />}
          items={[
            "Create cybersecurity awareness articles",
            "Edit and update published material",
            "Review content before publication",
          ]}
        />

        {/* Activity logs */}
        <PlaceholderSection
          id="activity"
          title="Platform Activity Logs"
          description="Administrative actions and platform audit history."
          icon={<Activity size={25} />}
          items={[
            "Record administrative approval and rejection actions",
            "Track account management activity",
            "Record access to sensitive records",
          ]}
        />

        {/* Security note */}
        <section className="mt-10 rounded-2xl border border-[#64E9F5]/30 bg-[#3B0F6A]/20 p-6">
          <div className="mb-3 flex items-center gap-3">
            <LockKeyhole className="text-[#64E9F5]" size={25} />
            <h3 className="text-lg font-bold">
              Administrator Security and Privacy
            </h3>
          </div>

          <p className="text-sm leading-7 text-gray-300">
            Case assignment is restricted through a database function
            that checks the authenticated administrator role and verifies
            the selected lawyer's approval status. Access to victim
            evidence must remain separately restricted and audited.
          </p>
        </section>

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-gray-500">
          HEX-GUARD Administration — Restricted Access
        </footer>
      </div>
    </main>
  );
}

function formatDate(value: string | null) {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase().replaceAll("_", " ");

  const isApproved =
    normalized === "approved" ||
    normalized === "resolved" ||
    normalized === "completed";

  const isRejected =
    normalized === "rejected" ||
    normalized === "closed";

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs capitalize ${
        isApproved
          ? "border-green-400/30 bg-green-500/10 text-green-300"
          : isRejected
            ? "border-red-400/30 bg-red-500/10 text-red-300"
            : "border-yellow-400/30 bg-yellow-500/10 text-yellow-300"
      }`}
    >
      {normalized}
    </span>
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
    <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-5">
      <div className="mb-3 text-[#64E9F5]">{icon}</div>
      <p className="text-3xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-gray-400">{title}</p>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <p className="mb-1 text-xs text-gray-500">{label}</p>
      <p className="break-words text-gray-200">
        {value || "Not provided"}
      </p>
    </div>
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
    <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-10 text-center">
      <div className="mb-4 flex justify-center text-[#64E9F5]">
        {icon}
      </div>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-gray-400">{description}</p>
    </div>
  );
}

function PlaceholderSection({
  id,
  title,
  description,
  icon,
  items,
}: {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  items: string[];
}) {
  return (
    <section
      id={id}
      className="mb-8 scroll-mt-6 rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6"
    >
      <div className="mb-3 flex items-center gap-3">
        <div className="text-[#64E9F5]">{icon}</div>
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-sm text-gray-400">{description}</p>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2 text-xs text-yellow-300">
        <Settings size={15} />
        Not connected yet — planned functionality
      </div>

      <ul className="space-y-2 text-sm text-gray-300">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-[#64E9F5]">•</span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
