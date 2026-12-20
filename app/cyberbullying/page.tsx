
"use client";

import { useState } from "react";
import {
  ShieldCheck,
  HeartHandshake,
  Phone,
  RotateCcw,
  AlertTriangle
} from "lucide-react";
import BackToDashboard from "../components/BackToDashboard";

export default function CyberbullyingPage() {
  const [incident, setIncident] = useState("");
  const [platform, setPlatform] = useState("Social Media");
  const [description, setDescription] = useState("");
  const [danger, setDanger] = useState("No");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function submitIncident() {
    setError("");
    setSubmitted(false);

    if (!incident || !description.trim()) {
      setError("Please select an incident type and describe what happened.");
      return;
    }

    if (description.trim().length < 10) {
      setError("Please provide a little more detail (at least 10 characters).");
      return;
    }

    setSubmitted(true);
  }

  function resetForm() {
    setIncident("");
    setPlatform("Social Media");
    setDescription("");
    setDanger("No");
    setSubmitted(false);
    setError("");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#110612] px-5 py-12 text-[#FDF2F8]">
      {/* Deep Plum & Soft Rosewater Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#F472B6]/16 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#C084FC]/18 blur-[145px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl">

        <BackToDashboard
          href="/dashboard"
          label="Back to Dashboard"
          borderColor="rgba(244, 114, 182, 0.35)"
          bgColor="rgba(244, 114, 182, 0.1)"
          textColor="#F9A8D4"
        />

        <div className="hg-fade-up mt-10 text-center">
          <div className="hg-icon-bob mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#F472B6]/35 bg-[#F472B6]/15 shadow-lg shadow-[#F472B6]/20">
            <HeartHandshake size={36} className="text-[#F472B6]" />
          </div>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#FCE7F3] via-[#F472B6] to-[#C084FC] bg-clip-text text-4xl font-extrabold text-transparent">
            Cyberbullying Assistance
          </h1>

          <p className="mt-3 text-[#FDF2F8]/70">
            Document online harassment and find practical safety steps.
          </p>
        </div>

        <section className="hg-fade-up hg-delay-2 hg-card mt-10 rounded-3xl border border-[#F472B6]/25 bg-[#210D24]/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl hover:border-[#C084FC]/50">

          <label className="mb-3 block text-sm font-semibold text-[#FBCFE8]">
            Type of incident
          </label>

          <select
            value={incident}
            onChange={(e) => setIncident(e.target.value)}
            className="w-full rounded-xl border border-[#F472B6]/25 bg-[#160818] px-4 py-4 text-white outline-none transition focus:border-[#F472B6] focus:ring-2 focus:ring-[#F472B6]/25"
          >
            <option value="">Select incident type</option>
            <option value="Online harassment">Online harassment</option>
            <option value="Cyberstalking">Cyberstalking</option>
            <option value="Threatening messages">Threatening messages</option>
            <option value="Impersonation">Fake account / impersonation</option>
            <option value="Blackmail">Online blackmail</option>
            <option value="Sharing private content">Sharing private content</option>
            <option value="Other">Other</option>
          </select>

          <label className="mb-3 mt-6 block text-sm font-semibold text-[#FBCFE8]">
            Platform where it happened
          </label>

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full rounded-xl border border-[#F472B6]/25 bg-[#160818] px-4 py-4 text-white outline-none transition focus:border-[#F472B6] focus:ring-2 focus:ring-[#F472B6]/25"
          >
            <option>Social Media</option>
            <option>WhatsApp</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>TikTok</option>
            <option>Email</option>
            <option>Other</option>
          </select>

          <label className="mb-3 mt-6 block text-sm font-semibold text-[#FBCFE8]">
            Describe what happened
          </label>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident. Avoid entering passwords, OTPs, or unnecessary personal information."
            rows={6}
            className="w-full resize-y rounded-xl border border-[#F472B6]/25 bg-black/35 px-4 py-4 text-white outline-none transition focus:border-[#F472B6] focus:ring-2 focus:ring-[#F472B6]/25"
          />

          <label className="mb-3 mt-6 block text-sm font-semibold text-[#FBCFE8]">
            Are you in immediate danger?
          </label>

          <select
            value={danger}
            onChange={(e) => setDanger(e.target.value)}
            className="w-full rounded-xl border border-[#F472B6]/25 bg-[#160818] px-4 py-4 text-white outline-none transition focus:border-[#F472B6] focus:ring-2 focus:ring-[#F472B6]/25"
          >
            <option>No</option>
            <option>Yes</option>
            <option>Not sure</option>
          </select>

          {error && (
            <p className="mt-4 text-sm text-rose-400">{error}</p>
          )}

          <button
            onClick={submitIncident}
            className="hg-btn hg-btn-shimmer mt-6 w-full rounded-xl bg-gradient-to-r from-[#F472B6] to-[#C084FC] px-5 py-4 font-bold text-[#110612] shadow-lg shadow-[#F472B6]/25"
          >
            Prepare Incident Summary
          </button>

          {submitted && (
            <div className="hg-scale-in mt-7 rounded-2xl border border-emerald-400/35 bg-emerald-400/10 p-5">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-emerald-400" size={26} />
                <h2 className="text-xl font-bold">Summary Prepared</h2>
              </div>

              <p className="mt-3 text-sm leading-6 text-[#FDF2F8]/85">
                Your information is displayed below so you can review it.
                This demo has not saved or submitted a report.
              </p>

              <div className="mt-4 space-y-2 text-sm">
                <p><strong>Incident:</strong> {incident}</p>
                <p><strong>Platform:</strong> {platform}</p>
                <p><strong>Immediate danger:</strong> {danger}</p>
                <p><strong>Description:</strong> {description}</p>
              </div>

              <button
                onClick={resetForm}
                className="hg-btn mt-5 inline-flex items-center gap-2 rounded-lg border border-[#F472B6]/30 bg-[#F472B6]/10 px-4 py-2 text-sm font-medium text-[#F9A8D4] hover:bg-[#F472B6]/20"
              >
                <RotateCcw size={16} />
                Create another summary
              </button>
            </div>
          )}
        </section>

        <section className="hg-fade-up hg-delay-4 hg-card mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <AlertTriangle className="text-rose-400" size={21} />
            <h2 className="font-bold">Need immediate help?</h2>
          </div>

          <p className="mt-3 text-sm leading-6 text-[#FDF2F8]/80">
            If you are in immediate physical danger in Pakistan, contact
            Police at 15. For cybercrime complaints, use the official
            National Cyber Crime Investigation Agency (NCCIA) portal.
          </p>

          <div className="mt-4 flex flex-col gap-3 text-sm">
            <a
              href="https://complaint.nccia.gov.pk/"
              target="_blank"
              rel="noreferrer"
              className="text-[#F9A8D4] underline transition hover:text-white"
            >
              NCCIA Official Complaint Portal
            </a>

            <a
              href="tel:15"
              className="flex items-center gap-2 text-[#F9A8D4] underline transition hover:text-white"
            >
              <Phone size={16} />
              Police Emergency: 15
            </a>
          </div>
        </section>

        <p className="hg-fade-in hg-delay-5 mt-6 text-center text-xs leading-5 text-[#FDF2F8]/55">
          This page provides basic guidance and prepares a local summary.
          It does not automatically contact authorities or submit complaints.
        </p>
      </div>
    </main>
  );
}
