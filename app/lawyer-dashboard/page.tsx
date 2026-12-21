
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import ConsultationChatShortcut from "../components/ConsultationChatShortcut";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Scale,
  ShieldCheck,
  FileText,
  CalendarDays,
  LogOut,
  UserRound,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BriefcaseBusiness,
  ArrowRight,
  RefreshCw,
  LockKeyhole,
  Save,
  MessageSquare,
} from "lucide-react";

import { createClient } from "../../lib/supabase";
import BackToDashboard from "../components/BackToDashboard";

type Lawyer = {
  id: string;
  full_name: string;
  specialization: string | null;
  city: string | null;
  verification_status: string | null;
  experience_years: number | null;
};

type Case = {
  id: string;
  incident_type: string;
  description: string;
  internal_status: string | null;
  created_at: string | null;
  platform: string | null;
};

type Appointment = {
  id: string;
  appointment_date: string | null;
  status: string | null;
  consultation_reason: string | null;
};

type LegalNote = {
  id: string;
  case_id: string;
  author_id: string;
  note: string;
  created_at: string;
};

const CASE_STATUSES = [
  { value: "in_progress", label: "In Progress" },
  { value: "under_review", label: "Under Review" },
  { value: "resolved", label: "Resolved" },
];

export default function LawyerDashboard() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");

  const [lawyer, setLawyer] = useState<Lawyer | null>(null);
  const [cases, setCases] = useState<Case[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [legalNotes, setLegalNotes] = useState<LegalNote[]>([]);

  const [caseError, setCaseError] = useState("");
  const [appointmentError, setAppointmentError] = useState("");
  const [noteError, setNoteError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedStatuses, setSelectedStatuses] = useState<
    Record<string, string>
  >({});

  const [noteInputs, setNoteInputs] = useState<
    Record<string, string>
  >({});

  const [updatingCaseId, setUpdatingCaseId] = useState<string | null>(
    null
  );

  const [savingNoteCaseId, setSavingNoteCaseId] = useState<
    string | null
  >(null);

  const loadNotes = useCallback(
    async (caseIds: string[]) => {
      if (caseIds.length === 0) {
        setLegalNotes([]);
        return;
      }

      const { data, error } = await supabase
        .from("legal_notes")
        .select("id, case_id, author_id, note, created_at")
        .in("case_id", caseIds)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Legal notes error:", error.message);
        setNoteError("Unable to load private legal notes.");
        return;
      }

      setLegalNotes((data ?? []) as LegalNote[]);
      setNoteError("");
    },
    [supabase]
  );

  const loadCases = useCallback(
    async (lawyerId: string) => {
      const { data, error } = await supabase
        .from("cyber_reports")
        .select(
          "id, incident_type, description, internal_status, created_at, platform"
        )
        .eq("assigned_lawyer_id", lawyerId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Assigned cases error:", error.message);
        setCaseError("Unable to load assigned cases.");
        return;
      }

      const loadedCases = (data ?? []) as Case[];
      setCases(loadedCases);
      setCaseError("");

      setSelectedStatuses((previous) => {
        const updated = { ...previous };

        loadedCases.forEach((item) => {
          updated[item.id] = item.internal_status || "submitted";
        });

        return updated;
      });

      await loadNotes(loadedCases.map((item) => item.id));
    },
    [supabase, loadNotes]
  );

  const loadAppointments = useCallback(async (lawyerId: string) => {
    const { data, error } = await supabase
      .from("appointments")
      .select("id, appointment_date, status, consultation_reason")
      .eq("lawyer_id", lawyerId)
      .order("appointment_date", { ascending: false });

    if (error) {
      console.error("Appointments error:", error.message);
      setAppointmentError("Unable to load appointments.");
      return;
    }

    setAppointments((data ?? []) as Appointment[]);
    setAppointmentError("");
  }, [supabase]);

  const refreshDashboard = useCallback(async () => {
    if (!lawyer) return;

    setMessage("");
    await Promise.all([
      loadCases(lawyer.id),
      loadAppointments(lawyer.id),
    ]);
  }, [lawyer, loadCases, loadAppointments]);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        if (cancelled) return;

        setEmail(user.email ?? "");
        setUserId(user.id);

        const { data: lawyerData, error: lawyerError } = await supabase
          .from("lawyers")
          .select(
            "id, full_name, specialization, city, verification_status, experience_years"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (lawyerError) {
          console.error("Lawyer profile error:", lawyerError.message);
          setCaseError("Unable to load your lawyer profile.");
          return;
        }

        if (!lawyerData) {
          setLawyer(null);
          return;
        }

        if (cancelled) return;

        const currentLawyer = lawyerData as Lawyer;
        setLawyer(currentLawyer);

        await Promise.all([
          loadCases(currentLawyer.id),
          loadAppointments(currentLawyer.id),
        ]);
      } catch (error) {
        console.error("Dashboard loading error:", error);
        setCaseError("Something went wrong while loading the dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router, supabase, loadCases, loadAppointments]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function updateCaseStatus(caseId: string) {
    const newStatus = selectedStatuses[caseId];

    if (!newStatus || !CASE_STATUSES.some((s) => s.value === newStatus)) {
      setMessage("Please select a valid case status.");
      return;
    }

    setUpdatingCaseId(caseId);
    setMessage("");

    const { error } = await supabase.rpc("lawyer_update_case_status", {
      p_case_id: caseId,
      p_status: newStatus,
    });

    if (error) {
      console.error("Status update error:", error.message);
      setMessage("Status update failed: " + error.message);
    } else {
      setMessage("Case status updated successfully.");
      if (lawyer) await loadCases(lawyer.id);
    }

    setUpdatingCaseId(null);
  }

  async function addLegalNote(event: FormEvent<HTMLFormElement>, caseId: string) {
    event.preventDefault();

    const note = (noteInputs[caseId] || "").trim();

    if (!note) {
      setMessage("Please enter a legal note.");
      return;
    }

    if (!userId) {
      setMessage("Your login session could not be verified.");
      return;
    }

    setSavingNoteCaseId(caseId);
    setMessage("");

    const { error } = await supabase.from("legal_notes").insert({
      case_id: caseId,
      author_id: userId,
      note,
    });

    if (error) {
      console.error("Legal note error:", error.message);
      setMessage("Could not save legal note: " + error.message);
    } else {
      setMessage("Private legal note saved successfully.");

      setNoteInputs((previous) => ({
        ...previous,
        [caseId]: "",
      }));

      await loadNotes(cases.map((item) => item.id));
    }

    setSavingNoteCaseId(null);
  }

  function getCaseStatus(status: string | null) {
    const value = (status || "submitted").toLowerCase();

    if (["resolved", "closed", "completed"].includes(value)) {
      return {
        label: "Resolved",
        style: "border-green-400/30 bg-green-400/10 text-green-300",
      };
    }

    if (value === "under_review" || value === "under review") {
      return {
        label: "Under Review",
        style: "border-purple-400/30 bg-purple-400/10 text-purple-300",
      };
    }

    if (value === "in_progress" || value === "in progress") {
      return {
        label: "In Progress",
        style: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300",
      };
    }

    return {
      label: "Pending Review",
      style: "border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FBBF24]",
    };
  }

  function formatDate(date: string | null) {
    if (!date) return "Date not provided";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Date not provided";

    return parsed.toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatDateTime(date: string | null) {
    if (!date) return "Date not scheduled";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Date not scheduled";

    return parsed.toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const resolvedCases = cases.filter((item) =>
    ["resolved", "closed", "completed"].includes(
      (item.internal_status || "").toLowerCase()
    )
  ).length;

  const activeCases = cases.length - resolvedCases;

  const pendingAppointments = appointments.filter((item) =>
    ["pending", "requested"].includes((item.status || "").toLowerCase())
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0E0806] text-[#FBBF24]">
        <Loader2 className="mr-3 animate-spin" />
        Loading lawyer dashboard...
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0E0806] px-6 py-10 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-10 h-[28rem] w-[28rem] rounded-full bg-[#FBBF24]/15 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 top-1/2 h-[26rem] w-[26rem] rounded-full bg-[#F87171]/14 blur-[145px]" />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl">

        {/* Header */}
        <header className="hg-fade-down mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#FBBF24]/15 pb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/12 p-3 shadow-lg shadow-[#FBBF24]/10">
              <Scale className="text-[#FBBF24]" size={30} />
            </div>

            <div>
              <h1 className="hg-gradient-text bg-gradient-to-r from-[#FEF3C7] via-[#FBBF24] to-[#F87171] bg-clip-text text-2xl font-bold text-transparent">
                HEX-GUARD
              </h1>
              <p className="text-sm text-[#FDE68A]/70">Lawyer Dashboard</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <BackToDashboard
              href="/dashboard"
              label="Client Dashboard"
              borderColor="rgba(251, 191, 36, 0.3)"
              bgColor="rgba(251, 191, 36, 0.08)"
              textColor="#FCD34D"
            />
            {lawyer && (
              <button
                onClick={refreshDashboard}
                className="hg-btn flex items-center gap-2 rounded-xl border border-[#FBBF24]/30 bg-[#1E110D]/70 px-4 py-2 text-[#FBBF24] hover:bg-[#FBBF24]/15"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            )}

            <button
              onClick={logout}
              className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2 text-red-300 transition hover:bg-red-500/20"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        {/* Welcome */}
        <section className="mb-8">
          <p className="mb-2 text-sm text-[#FBBF24]">LAWYER PORTAL</p>

          <h2 className="mb-2 text-3xl font-bold">
            Welcome, {lawyer?.full_name || "Lawyer"}
          </h2>

          <p className="break-all text-gray-400">{email}</p>
        </section>

        {message && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-[#FBBF24]/30 bg-[#4A2511]/20 p-4 text-sm text-gray-200"
          >
            {message}
          </div>
        )}

        {!lawyer ? (
          <section className="rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-7">
            <AlertCircle className="mb-4 text-yellow-300" size={32} />

            <h3 className="text-xl font-bold text-yellow-200">
              Lawyer profile not found
            </h3>

            <p className="mt-2 text-sm leading-6 text-gray-300">
              Your account does not have a lawyer profile linked to it.
              Submit your professional profile before accessing lawyer
              services.
            </p>

            <Link
              href="/lawyer-dashboard/profile"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FBBF24] px-5 py-3 font-semibold text-[#0E0806]"
            >
              Submit Professional Profile
              <ArrowRight size={17} />
            </Link>
          </section>
        ) : (
          <>
            {/* Verification and Profile */}
            <section className="mb-8 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-[#4A2511] bg-white/[0.04] p-6">
                <div className="mb-4 flex items-center gap-3">
                  <ShieldCheck className="text-[#FBBF24]" size={26} />
                  <h3 className="text-xl font-semibold">
                    Verification Status
                  </h3>
                </div>

                <p className="text-2xl font-bold capitalize text-yellow-300">
                  {lawyer.verification_status || "Not submitted"}
                </p>

                <p className="mt-3 text-sm text-gray-400">
                  Your professional credentials must be reviewed by
                  HEX-GUARD administration before your profile is
                  publicly listed.
                </p>
              </div>

              <div className="rounded-2xl border border-[#4A2511] bg-white/[0.04] p-6">
                <div className="mb-4 flex items-center gap-3">
                  <UserRound className="text-[#FBBF24]" size={26} />
                  <h3 className="text-xl font-semibold">Profile</h3>
                </div>

                <p className="text-gray-200">{lawyer.full_name}</p>

                <p className="mt-2 text-sm text-gray-400">
                  {lawyer.specialization || "Specialization not added"}
                </p>

                <p className="text-sm text-gray-400">
                  {lawyer.city || "City not added"}
                </p>

                <p className="mt-2 text-sm text-gray-400">
                  {lawyer.experience_years !== null
                    ? `${lawyer.experience_years} years of experience`
                    : "Experience not provided"}
                </p>

                <Link
                  href="/lawyer-dashboard/profile"
                  className="mt-4 inline-flex items-center gap-2 text-sm text-[#FBBF24] hover:underline"
                >
                  Manage Profile <ArrowRight size={15} />
                </Link>
              </div>
            </section>

            {/* Case Statistics */}
            <section className="mb-10">
              <h2 className="mb-5 text-2xl font-bold">Case Overview</h2>

              <div className="grid gap-5 sm:grid-cols-3">
                <StatCard
                  title="Total Assigned Cases"
                  value={cases.length}
                  icon={<BriefcaseBusiness size={28} />}
                />

                <StatCard
                  title="Active Cases"
                  value={activeCases}
                  icon={<Clock size={28} />}
                />

                <StatCard
                  title="Resolved Cases"
                  value={resolvedCases}
                  icon={<CheckCircle2 size={28} />}
                />
              </div>
            </section>

            {/* Assigned Cases */}
            <section className="mb-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">Assigned Cases</h2>

                <span className="text-sm text-gray-400">
                  {cases.length} assigned
                </span>
              </div>

              {caseError && (
                <p className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300">
                  {caseError}
                </p>
              )}

              {!caseError && cases.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <FileText
                    className="mx-auto mb-4 text-[#FBBF24]"
                    size={40}
                  />

                  <h3 className="text-lg font-semibold">
                    No cases assigned yet
                  </h3>

                  <p className="mt-2 text-sm text-gray-400">
                    Complaints assigned to your lawyer profile will appear
                    here.
                  </p>
                </div>
              )}

              <div className="space-y-5">
                {cases.map((item) => {
                  const status = getCaseStatus(item.internal_status);
                  const notesForCase = legalNotes.filter(
                    (note) => note.case_id === item.id
                  );

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[#4A2511]/70 bg-white/[0.04] p-6 transition hover:border-[#FBBF24]/40"
                    >
                      {/* Case information */}
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-bold text-[#FBBF24]">
                            {item.incident_type}
                          </h3>

                          <p className="mt-2 text-xs text-gray-400">
                            Submitted: {formatDate(item.created_at)}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-3 py-1 text-xs ${status.style}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="mt-4">
                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                          {item.description}
                        </p>

                        {item.platform && (
                          <p className="mt-3 text-xs text-gray-400">
                            Platform: {item.platform}
                          </p>
                        )}
                      </div>

                      <p className="mt-4 break-all text-xs text-gray-500">
                        Case ID: {item.id}
                      </p>

                      {/* Status update */}
                      <div className="mt-6 rounded-xl border border-[#FBBF24]/20 bg-[#4A2511]/15 p-4">
                        <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#FBBF24]">
                          <RefreshCw size={17} />
                          Update Case Status
                        </h4>

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <select
                            value={
                              selectedStatuses[item.id] || "in_progress"
                            }
                            onChange={(event) =>
                              setSelectedStatuses((previous) => ({
                                ...previous,
                                [item.id]: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-[#FBBF24]/30 bg-[#0E0806] px-4 py-3 text-sm text-white outline-none focus:border-[#FBBF24]"
                          >
                            {CASE_STATUSES.map((option) => (
                              <option
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => updateCaseStatus(item.id)}
                            disabled={updatingCaseId === item.id}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#FBBF24] px-5 py-3 font-semibold text-[#0E0806] disabled:opacity-50"
                          >
                            {updatingCaseId === item.id ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={17} />
                            )}

                            {updatingCaseId === item.id
                              ? "Updating..."
                              : "Save Status"}
                          </button>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          Select the current progress of this assigned case.
                        </p>
                      </div>

                      {/* Private legal notes */}
                      <div className="mt-5 rounded-xl border border-purple-400/20 bg-black/30 p-4">
                        <div className="mb-4 flex items-center gap-2">
                          <LockKeyhole
                            className="text-[#FBBF24]"
                            size={19}
                          />

                          <h4 className="font-semibold">
                            Private Legal Notes
                          </h4>
                        </div>

                        <p className="mb-4 text-xs leading-5 text-gray-400">
                          These notes are intended for the assigned lawyer.
                          They are not displayed in the client's dashboard.
                        </p>

                        {noteError && (
                          <p className="mb-3 text-sm text-red-300">
                            {noteError}
                          </p>
                        )}

                        <form
                          onSubmit={(event) =>
                            addLegalNote(event, item.id)
                          }
                        >
                          <textarea
                            value={noteInputs[item.id] || ""}
                            onChange={(event) =>
                              setNoteInputs((previous) => ({
                                ...previous,
                                [item.id]: event.target.value,
                              }))
                            }
                            rows={3}
                            maxLength={5000}
                            placeholder="Write your private case observations, legal research, or follow-up notes..."
                            className="w-full resize-y rounded-xl border border-white/10 bg-[#0E0806] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-[#FBBF24]/60"
                          />

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs text-gray-500">
                              {(noteInputs[item.id] || "").length}/5000
                              characters
                            </span>

                            <button
                              type="submit"
                              disabled={
                                savingNoteCaseId === item.id ||
                                !(noteInputs[item.id] || "").trim()
                              }
                              className="flex items-center gap-2 rounded-xl border border-[#FBBF24]/30 bg-[#4A2511]/40 px-4 py-2 text-sm text-[#FBBF24] hover:bg-[#4A2511]/70 disabled:opacity-50"
                            >
                              {savingNoteCaseId === item.id ? (
                                <Loader2
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : (
                                <Save size={16} />
                              )}

                              Save Private Note
                            </button>
                          </div>
                        </form>

                        <div className="mt-6 border-t border-white/10 pt-4">
                          <h5 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-200">
                            <MessageSquare size={16} />
                            Saved Notes ({notesForCase.length})
                          </h5>

                          {notesForCase.length === 0 ? (
                            <p className="text-xs text-gray-500">
                              No private notes have been added to this case.
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {notesForCase.map((note) => (
                                <div
                                  key={note.id}
                                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                                >
                                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-300">
                                    {note.note}
                                  </p>

                                  <p className="mt-3 text-xs text-gray-500">
                                    {formatDateTime(note.created_at)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
<ConsultationChatShortcut side="lawyer" />

            {/* Appointments */}
            <section className="mb-10">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Appointments</h2>

                <span className="text-sm text-gray-400">
                  {pendingAppointments} pending
                </span>
              </div>

              {appointmentError && (
                <p className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300">
                  {appointmentError}
                </p>
              )}

              {!appointmentError && appointments.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <CalendarDays
                    className="mx-auto mb-4 text-[#FBBF24]"
                    size={40}
                  />

                  <h3 className="font-semibold">No appointments yet</h3>

                  <p className="mt-2 text-sm text-gray-400">
                    Client appointment requests will appear here.
                  </p>
                </div>
              )}

              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <article
                    key={appointment.id}
                    className="rounded-2xl border border-[#4A2511]/70 bg-white/[0.04] p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#FBBF24]">
                          Consultation Request
                        </h3>

                        <p className="mt-2 text-sm text-gray-300">
                          {appointment.consultation_reason ||
                            "No consultation reason provided"}
                        </p>
                      </div>

                      <span className="h-fit rounded-full border border-[#FBBF24]/30 px-3 py-1 text-xs text-[#FBBF24]">
                        {appointment.status || "Pending"}
                      </span>
                    </div>

                    <p className="mt-4 text-xs text-gray-400">
                      Appointment:{" "}
                      {formatDateTime(appointment.appointment_date)}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Quick Actions */}
            <section className="grid gap-5 md:grid-cols-2">
              <Link
                href="/lawyer-dashboard/profile"
                className="rounded-2xl border border-[#FBBF24]/20 bg-[#4A2511]/20 p-6 transition hover:bg-[#4A2511]/40"
              >
                <FileText className="mb-4 text-[#FBBF24]" size={28} />
                <h3 className="text-lg font-semibold">
                  Professional Profile
                </h3>
                <p className="mt-2 text-sm text-gray-400">
                  Submit or update your professional information.
                </p>
              </Link>

              <div className="rounded-2xl border border-[#FBBF24]/20 bg-[#4A2511]/20 p-6">
                <CalendarDays
                  className="mb-4 text-[#FBBF24]"
                  size={28}
                />
                <h3 className="text-lg font-semibold">
                  Appointment Requests
                </h3>
                <p className="mt-2 text-sm text-gray-400">
                  Review consultation requests assigned to your profile.
                </p>
              </div>
            </section>
          </>
        )}

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-sm text-gray-500">
          HEX-GUARD — Cybersecurity and Legal Assistance Platform
        </footer>
      </div>
    </main>
  );
}

function formatDate(date: string | null) {
  if (!date) return "Date not provided";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date not provided";

  return parsed.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string | null) {
  if (!date) return "Date not provided";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date not provided";

  return parsed.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
    <div className="rounded-2xl border border-[#4A2511] bg-white/[0.04] p-6">
      <div className="mb-4 text-[#FBBF24]">{icon}</div>
      <p className="text-sm text-gray-400">{title}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
