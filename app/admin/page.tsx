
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

export default function AdminDashboard() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadLawyers = useCallback(async () => {
    const { data, error } = await supabase
      .from("lawyers")
      .select(
        "id, user_id, full_name, specialization, city, bar_council, bar_registration_number, education, experience_years, introduction, verification_status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load applications: " + error.message);
      return;
    }

    setLawyers((data || []) as Lawyer[]);
    setMessage("");
  }, [supabase]);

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
      await loadLawyers();
      setLoading(false);
    }

    initialize();
  }, [router, supabase, loadLawyers]);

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
      setMessage("Update failed: " + error.message);
    } else {
      setMessage(
        status === "approved"
          ? "Application approved."
          : "Application rejected."
      );

      await loadLawyers();
    }

    setUpdatingId(null);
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
      description: "Internal cybercrime incident records.",
      detail: "Private incident-record management is not connected yet.",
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

        {/* Management navigation */}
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

        {/* Live lawyer statistics */}
        <section id="lawyers" className="mb-10 scroll-mt-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">
                Lawyer Verification
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Live application statistics from Supabase.
              </p>
            </div>

            <button
              onClick={loadLawyers}
              className="flex items-center gap-2 rounded-xl border border-[#64E9F5]/30 px-4 py-2 text-[#64E9F5] hover:bg-[#3B0F6A]/30"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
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

          {message && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#64E9F5]/30 bg-[#3B0F6A]/20 p-4 text-sm"
            >
              {message}
            </div>
          )}

          {lawyers.length === 0 ? (
            <div className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-10 text-center">
              <Scale
                size={40}
                className="mx-auto mb-4 text-[#64E9F5]"
              />
              <h3 className="text-xl font-semibold">
                No lawyer applications yet
              </h3>
              <p className="mt-2 text-gray-400">
                Applications submitted through the lawyer profile
                page will appear here.
              </p>
            </div>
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

                    <span className="rounded-full border border-[#64E9F5]/30 bg-[#64E9F5]/10 px-3 py-1 text-xs text-[#64E9F5]">
                      {lawyer.verification_status || "pending"}
                    </span>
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

        {/* Reports */}
        <PlaceholderSection
          id="reports"
          title="Incident Reports"
          description="Internal records of cybercrime incidents."
          icon={<FileText size={25} />}
          items={[
            "Private incident records",
            "Restricted access to sensitive victim information",
            "Specific authorization and audit trail for evidence access",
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
            Access to victim evidence must be restricted by specific
            permissions and recorded in an audit trail. Administrators
            should only access information necessary for their assigned
            duties. This dashboard does not currently implement those
            evidence-access controls.
          </p>
        </section>

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-gray-500">
          HEX-GUARD Administration — Restricted Access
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
