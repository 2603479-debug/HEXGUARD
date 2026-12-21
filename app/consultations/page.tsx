
"use client";
import ConsultationChatShortcut from "../components/ConsultationChatShortcut";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

type Appointment = {
  id: string;
  appointment_date: string | null;
  status: string | null;
  consultation_reason: string | null;
};

export default function ConsultationsPage() {
  const supabase = createClient();

  const [userId, setUserId] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [minDateTime, setMinDateTime] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAppointments() {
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

    setUserId(user.id);

    const { data, error: queryError } = await supabase
      .from("appointments")
      .select("id, appointment_date, status, consultation_reason")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setAppointments([]);
    } else {
      setAppointments((data || []) as Appointment[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    // Calculate the minimum selectable date in the browser.
    const futureDate = new Date(Date.now() + 60000);
    const timezoneOffset = futureDate.getTimezoneOffset();

    const localDate = new Date(
      futureDate.getTime() - timezoneOffset * 60000
    )
      .toISOString()
      .slice(0, 16);

    setMinDateTime(localDate);

    loadAppointments();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!userId) {
      setError("Please log in again.");
      return;
    }

    if (!date || !reason.trim()) {
      setError(
        "Please select a date and explain your consultation reason."
      );
      return;
    }

    const selectedDate = new Date(date);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate <= new Date()
    ) {
      setError("Please select a future date and time.");
      return;
    }

    if (reason.trim().length < 10) {
      setError("Please provide at least 10 characters describing your issue.");
      return;
    }

    setSubmitting(true);

    const { error: insertError } = await supabase
      .from("appointments")
      .insert({
        client_id: userId,
        appointment_date: selectedDate.toISOString(),
        consultation_reason: reason.trim(),
        status: "pending",
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setMessage(
        "Your consultation request has been submitted successfully."
      );

      setDate("");
      setReason("");

      await loadAppointments();
    }

    setSubmitting(false);
  }

  function formatStatus(status: string | null) {
    if (!status) return "Pending";

    return status
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function getStatusStyle(status: string | null) {
    switch (status) {
      case "confirmed":
        return "text-green-300 border-green-400/30 bg-green-400/10";

      case "cancelled":
        return "text-red-300 border-red-400/30 bg-red-400/10";

      case "completed":
        return "text-cyan-300 border-cyan-400/30 bg-cyan-400/10";

      default:
        return "text-yellow-300 border-yellow-400/30 bg-yellow-400/10";
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#041214] text-white px-5 py-8 md:px-10">
      {/* Nordic Teal & Glacier Blue Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#22D3EE]/16 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#2DD4BF]/16 blur-[145px]" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">

        {/* Back navigation */}
        <div className="mb-8">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(34, 211, 238, 0.35)"
            bgColor="rgba(34, 211, 238, 0.1)"
            textColor="#A5F3FC"
          />
        </div>

        {/* Page heading */}
        <div className="hg-fade-up mb-8">
          <p className="text-[#22D3EE] text-sm font-semibold tracking-[0.25em] mb-2">
            CLIENT PORTAL
          </p>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#CFFAFE] via-[#22D3EE] to-[#2DD4BF] bg-clip-text text-3xl md:text-4xl font-bold text-transparent">
            Request a Consultation
          </h1>

          <p className="text-cyan-100/65 mt-2">
            Request a legal consultation about your cybercrime or legal issue.
          </p>
        </div>

        {/* Consultation form */}
        <div className="hg-fade-up hg-delay-1 hg-card rounded-2xl border border-[#22D3EE]/20 bg-[#0A2429]/75 backdrop-blur-xl p-6 md:p-8 mb-10 shadow-2xl shadow-black/40">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <CalendarDays className="text-[#22D3EE]" />
            Consultation Request
          </h2>
<ConsultationChatShortcut side="client" />
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="consultation-date"
                className="block text-sm text-gray-300 mb-2"
              >
                Preferred consultation date and time
              </label>

              <input
                id="consultation-date"
                type="datetime-local"
                value={date}
                min={minDateTime}
                onChange={(event) => setDate(event.target.value)}
                required
                className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label
                htmlFor="consultation-reason"
                className="block text-sm text-gray-300 mb-2"
              >
                Explain why you need a consultation
              </label>

              <textarea
                id="consultation-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                placeholder="Briefly describe your cybercrime or legal issue..."
                className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#22D3EE] resize-y"
              />

              <p className="text-xs text-gray-500 mt-2">
                {reason.length}/2000 characters
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300 flex gap-2">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            {/* Success message */}
            {message && (
              <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300 flex gap-2">
                <CheckCircle2 size={18} className="shrink-0" />
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !minDateTime}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#134E4A] border border-[#22D3EE]/40 px-6 py-3 font-semibold hover:bg-[#0F766E] transition disabled:opacity-50"
            >
              <Send size={17} />

              {submitting
                ? "Submitting..."
                : "Submit Consultation Request"}
            </button>
          </form>
        </div>

        {/* Consultation history */}
        <section>
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-semibold">
                My Consultation Requests
              </h2>

              <p className="text-sm text-gray-400 mt-1">
                Track your submitted consultation requests.
              </p>
            </div>

            <button
              onClick={loadAppointments}
              disabled={loading}
              className="text-[#22D3EE] hover:text-white flex items-center gap-2 text-sm"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="text-gray-400 py-10 text-center">
              <RefreshCw
                className="animate-spin mx-auto mb-3"
                size={28}
              />
              Loading consultation requests...
            </div>
          ) : error && appointments.length === 0 ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-300">
              Unable to load consultation requests.
            </div>
          ) : appointments.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center text-gray-400">
              <Clock
                size={35}
                className="mx-auto mb-3 text-[#22D3EE]"
              />

              <h3 className="text-white font-semibold mb-2">
                No Consultation Requests
              </h3>

              <p>
                Your submitted consultation requests will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <article
                  key={appointment.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 hover:border-[#22D3EE]/30 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <CalendarDays
                        size={18}
                        className="text-[#22D3EE]"
                      />

                      <p className="font-semibold">
                        {appointment.appointment_date
                          ? new Date(
                              appointment.appointment_date
                            ).toLocaleString()
                          : "Date not set"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs ${getStatusStyle(
                        appointment.status
                      )}`}
                    >
                      {formatStatus(appointment.status)}
                    </span>
                  </div>

                  <p className="text-sm text-gray-400 leading-6 whitespace-pre-wrap">
                    {appointment.consultation_reason ||
                      "No reason provided."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Legal notice */}
        <p className="text-xs text-gray-500 mt-10 text-center leading-6">
          Submitting a consultation request does not confirm an appointment.
          Confirmation depends on lawyer availability and acceptance.
          HEX-GUARD provides preliminary legal guidance and does not replace
          professional legal advice.
        </p>
      </div>
    </main>
  );
}
