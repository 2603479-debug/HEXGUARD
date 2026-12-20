
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  ShieldCheck,
  CalendarDays,
  Clock,
  Scale,
  UserRound,
  Loader2,
} from "lucide-react";
import { createClient } from "../../../lib/supabase";
import BackToDashboard from "../../components/BackToDashboard";

type Lawyer = {
  id: string;
  full_name: string;
  specialization: string | null;
  city: string | null;
  experience_years: number | null;
  education: string | null;
  introduction: string | null;
  verification_status?: string | null;
};

function LawyerProfileContent() {
  const params = useParams<{ id: string }>();
  const lawyerId = params.id;

  const [lawyer, setLawyer] = useState<Lawyer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    async function fetchLawyer() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("lawyers")
        .select(
          "id, full_name, specialization, city, experience_years, education, introduction, verification_status"
        )
        .eq("id", lawyerId)
        .eq("verification_status", "approved")
        .maybeSingle();

      if (error) {
        setError("Unable to load this lawyer profile. Please try again.");
      } else if (!data) {
        setError("This lawyer profile was not found or is not approved yet.");
      } else {
        setLawyer(data as Lawyer);
      }

      setLoading(false);
    }

    if (lawyerId) {
      fetchLawyer();
    }
  }, [lawyerId]);

  function submitBooking() {
    setBookingError("");
    setConfirmation(false);

    if (
      !clientName.trim() ||
      !clientEmail.trim() ||
      !date ||
      !time ||
      !reason.trim()
    ) {
      setBookingError("Please complete all appointment fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
      setBookingError("Please enter a valid email address.");
      return;
    }

    const selectedDate = new Date(`${date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setBookingError("Please select today or a future date.");
      return;
    }

    // This is only a local demonstration confirmation.
    // It does not save an appointment to Supabase.
    setConfirmation(true);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#060E16] text-[#FBBF24]">
        <Loader2 className="mr-3 animate-spin" size={25} />
        Loading lawyer profile...
      </main>
    );
  }

  if (error || !lawyer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#060E16] px-5 text-white">
        <div className="max-w-md text-center">
          <Scale size={45} className="mx-auto text-[#FBBF24]" />
          <h1 className="mt-5 text-2xl font-bold">
            Profile Not Available
          </h1>
          <p className="mt-3 text-white/60">
            {error || "This lawyer profile could not be found."}
          </p>
          <Link
            href="/lawyers"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FBBF24] px-6 py-3 font-bold text-[#060E16]"
          >
            <ArrowLeft size={18} />
            Back to Lawyers
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060E16] px-5 py-12 text-white">
      {/* Ocean Slate & Pearl Gold Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full bg-[#FBBF24]/16 blur-[140px]" />
        <div className="hg-float-slow absolute -right-40 bottom-20 h-[28rem] w-[28rem] rounded-full bg-[#38BDF8]/16 blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <BackToDashboard
            href="/lawyers"
            label="Back to Lawyers"
            borderColor="rgba(56, 189, 248, 0.35)"
            bgColor="rgba(56, 189, 248, 0.1)"
            textColor="#BAE6FD"
            showDashboardIcon={false}
          />
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(251, 191, 36, 0.35)"
            bgColor="rgba(251, 191, 36, 0.1)"
            textColor="#FDE68A"
          />
        </div>

        <section className="hg-fade-up hg-card rounded-3xl border border-[#FBBF24]/25 bg-[#0E1E2E]/75 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-[#FBBF24]/30 bg-[#0E3A5D]/40">
              <UserRound size={48} className="text-[#FBBF24]" />
            </div>

            <div className="flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-bold">
                  {lawyer.full_name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3 py-1 text-xs text-[#FBBF24]">
                  <ShieldCheck size={14} />
                  Approved profile
                </span>
              </div>

              <p className="text-lg text-white/60">
                {lawyer.specialization || "Specialization not provided"}
              </p>

              <p className="mt-3 flex items-center gap-2 text-sm text-white/50">
                <MapPin size={16} className="text-[#FBBF24]" />
                {lawyer.city || "Location not provided"}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <BriefcaseBusiness className="mb-3 text-[#FBBF24]" />
              <p className="text-sm text-white/50">Experience</p>
              <p className="mt-1 font-semibold">
                {lawyer.experience_years != null
                  ? `${lawyer.experience_years} years`
                  : "Not provided"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <GraduationCap className="mb-3 text-[#FBBF24]" />
              <p className="text-sm text-white/50">Education</p>
              <p className="mt-1 font-semibold">
                {lawyer.education || "Not provided"}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-bold">About the Lawyer</h2>
            <p className="mt-3 leading-7 text-white/60">
              {lawyer.introduction ||
                "No introduction has been provided yet."}
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-[#FBBF24]/20 bg-white/[0.04] p-7 backdrop-blur-xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              Request an Appointment
            </h2>
            <p className="mt-2 text-sm text-white/50">
              Submit your details to request a consultation.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-white/70">
                Your Name
              </label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#FBBF24]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Email Address
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#FBBF24]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Appointment Date
              </label>
              <div className="relative">
                <CalendarDays
                  size={18}
                  className="absolute left-4 top-3.5 text-[#FBBF24]"
                />
                <input
                  type="date"
                  min={new Date().toLocaleDateString("en-CA")}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/30 py-3 pl-11 pr-4 text-white outline-none focus:border-[#FBBF24]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Preferred Time
              </label>
              <div className="relative">
                <Clock
                  size={18}
                  className="absolute left-4 top-3.5 text-[#FBBF24]"
                />
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#100b16] py-3 pl-11 pr-4 text-white outline-none focus:border-[#FBBF24]"
                >
                  <option value="">Select a time</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="2:00 PM">2:00 PM</option>
                  <option value="4:00 PM">4:00 PM</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm text-white/70">
              Reason for Consultation
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Briefly describe your legal issue..."
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#FBBF24]"
            />
          </div>

          {bookingError && (
            <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {bookingError}
            </p>
          )}

          {confirmation && (
            <div className="mt-4 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-4 text-sm text-[#FBBF24]">
              Your appointment request has passed the demo form checks.
              It has not been sent or saved yet.
            </div>
          )}

          <button
            type="button"
            onClick={submitBooking}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FBBF24] px-7 py-3 font-bold text-[#060E16] transition hover:bg-white"
          >
            Request Appointment
            <ArrowLeft size={18} className="rotate-180" />
          </button>
        </section>
      </div>
    </main>
  );
}

export default function LawyerProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#060E16] text-[#FBBF24]">
          Loading lawyer profile...
        </main>
      }
    >
      <LawyerProfileContent />
    </Suspense>
  );
}