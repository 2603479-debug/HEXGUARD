
"use client";

import { useState } from "react";
import {
  ShieldCheck,
  HeartHandshake,
  Phone,
  RotateCcw,
  AlertTriangle
} from "lucide-react";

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
    <main className="min-h-screen bg-[#102C26] px-5 py-12 text-[#F1E8D5]">
      <div className="mx-auto max-w-3xl">

        <a href="/dashboard" className="text-sm text-[#A78BFA] hover:underline">
          ← Back to Dashboard
        </a>

        <div className="mt-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A78BFA]/15">
            <HeartHandshake size={34} className="text-[#A78BFA]" />
          </div>

          <h1 className="text-4xl font-bold">Cyberbullying Assistance</h1>

          <p className="mt-3 text-[#F1E8D5]/65">
            Document online harassment and find practical safety steps.
          </p>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-7 shadow-xl">

          <label className="mb-3 block text-sm font-semibold">
            Type of incident
          </label>

          <select
            value={incident}
            onChange={(e) => setIncident(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#102C26] px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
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

          <label className="mb-3 mt-6 block text-sm font-semibold">
            Platform where it happened
          </label>

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#102C26] px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          >
            <option>Social Media</option>
            <option>WhatsApp</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>TikTok</option>
            <option>Email</option>
            <option>Other</option>
          </select>

          <label className="mb-3 mt-6 block text-sm font-semibold">
            Describe what happened
          </label>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident. Avoid entering passwords, OTPs, or unnecessary personal information."
            rows={6}
            className="w-full resize-y rounded-xl border border-white/15 bg-black/20 px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          />

          <label className="mb-3 mt-6 block text-sm font-semibold">
            Are you in immediate danger?
          </label>

          <select
            value={danger}
            onChange={(e) => setDanger(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#102C26] px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          >
            <option>No</option>
            <option>Yes</option>
            <option>Not sure</option>
          </select>

          {error && (
            <p className="mt-4 text-sm text-red-400">{error}</p>
          )}

          <button
            onClick={submitIncident}
            className="mt-6 w-full rounded-xl bg-[#A78BFA] px-5 py-4 font-bold text-[#102C26] transition hover:opacity-90"
          >
            Prepare Incident Summary
          </button>

          {submitted && (
            <div className="mt-7 rounded-2xl border border-green-400/30 bg-green-400/10 p-5">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-green-400" size={26} />
                <h2 className="text-xl font-bold">Summary Prepared</h2>
              </div>

              <p className="mt-3 text-sm leading-6 text-[#F1E8D5]/80">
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
                className="mt-5 flex items-center gap-2 text-sm text-[#A78BFA] hover:underline"
              >
                <RotateCcw size={16} />
                Create another summary
              </button>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/5 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="text-red-400" size={21} />
            <h2 className="font-bold">Need immediate help?</h2>
          </div>

          <p className="mt-3 text-sm leading-6 text-[#F1E8D5]/75">
            If you are in immediate physical danger in Pakistan, contact
            Police at 15. For cybercrime complaints, use the official
            National Cyber Crime Investigation Agency (NCCIA) portal.
          </p>

          <div className="mt-4 flex flex-col gap-3 text-sm">
            <a
              href="https://complaint.nccia.gov.pk/"
              target="_blank"
              rel="noreferrer"
              className="text-[#A78BFA] underline"
            >
              NCCIA Official Complaint Portal
            </a>

            <a
              href="tel:15"
              className="flex items-center gap-2 text-[#A78BFA] underline"
            >
              <Phone size={16} />
              Police Emergency: 15
            </a>
          </div>
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-[#F1E8D5]/50">
          This page provides basic guidance and prepares a local summary.
          It does not automatically contact authorities or submit complaints.
        </p>
      </div>
    </main>
  );
}
