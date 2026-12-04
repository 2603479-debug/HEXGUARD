
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
    loadAppointments();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!userId) {
      setError("Please log in again.");
      return;
    }

    if (!date || !reason.trim()) {
      setError("Please select a date and explain your consultation reason.");
      return;
    }

    const selectedDate = new Date(date);

    if (Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
      setError("Please select a future date.");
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
      setMessage("Your consultation request has been submitted successfully.");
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

  return (
    <main className="min-h-screen bg-[#040206] text-white px-5 py-8 md:px-10">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-[#64E9F5] hover:text-white transition mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">
          <p className="text-[#64E9F5] text-sm tracking-[0.25em] mb-2">
            CLIENT PORTAL
          </p>
          <h1 className="text-3xl md:text-4xl font-bold">
            Request a Consultation
          </h1>
          <p className="text-gray-400 mt-2">
            Submit a request for a legal consultation about your issue.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 md:p-8 mb-8">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <CalendarDays className="text-[#64E9F5]" />
            Consultation Request
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Preferred consultation date and time
              </label>
              <input
                type="datetime-local"
                value={date}
                min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                onChange={(event) => setDate(event.target.value)}
                required
                className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white focus:outline-none focus:border-[#64E9F5]"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Explain why you need a consultation
              </label>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                rows={5}
                maxLength={2000}
                placeholder="Briefly describe your cybercrime or legal issue..."
                className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#64E9F5] resize-y"
              />
              <p className="text-xs text-gray-500 mt-2">
                {reason.length}/2000 characters
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300 flex gap-2">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300 flex gap-2">
                <CheckCircle2 size={18} className="shrink-0" />
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B0F6A] border border-[#64E9F5]/40 px-6 py-3 font-semibold hover:bg-[#52158f] transition disabled:opacity-50"
            >
              <Send size={17} />
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </form>
        </div>

        <section>
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-xl font-semibold">My Consultation Requests</h2>
            <button
              onClick={loadAppointments}
              disabled={loading}
              className="text-[#64E9F5] hover:text-white flex items-center gap-2 text-sm"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-gray-400 py-8">Loading requests...</p>
          ) : appointments.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-gray-400">
              <Clock size={30} className="mx-auto mb-3 text-[#64E9F5]" />
              No consultation requests yet.
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <p className="font-semibold">
                      {appointment.appointment_date
                        ? new Date(
                            appointment.appointment_date
                          ).toLocaleString()
                        : "Date not set"}
                    </p>
                    <span className="rounded-full border border-[#64E9F5]/30 bg-[#64E9F5]/10 px-3 py-1 text-xs text-[#64E9F5]">
                      {formatStatus(appointment.status)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 whitespace-pre-wrap">
                    {appointment.consultation_reason || "No reason provided."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="text-xs text-gray-500 mt-8 text-center">
          A consultation request is not a confirmed appointment. Confirmation
          depends on lawyer availability and acceptance.
        </p>
      </div>
    </main>
  );
}
