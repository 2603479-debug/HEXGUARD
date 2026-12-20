
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import BackToDashboard from "../components/BackToDashboard";

export default function ReportPage() {
  const [category, setCategory] = useState("Online Scam / Financial Fraud");
  const [platform, setPlatform] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [description, setDescription] = useState("");
  const [suspect, setSuspect] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const supabase = createClient();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");
    setSummary("");

    try {
      // Get the currently logged-in user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please log in before submitting a complaint.");
        return;
      }

      // Include suspect details in the main description
      const completeDescription = [
        description,
        "",
        `Suspect details: ${suspect || "Not provided"}`,
      ].join("\n");

      // Save the complaint in Supabase
      const { error: insertError } = await supabase
        .from("cyber_reports")
        .insert({
          user_id: user.id,
          incident_type: category,
          description: completeDescription,
          incident_date: incidentDate
            ? new Date(`${incidentDate}T00:00:00`).toISOString()
            : null,
          platform: platform || null,
          internal_status: "submitted",
        });

      if (insertError) {
        throw insertError;
      }

      // Prepare a downloadable summary after successful saving
      const report = [
        "HEXGUARD - CYBERCRIME INCIDENT REPORT",
        "======================================",
        `Category: ${category}`,
        `Platform: ${platform || "Not provided"}`,
        `Incident date: ${incidentDate || "Not provided"}`,
        `Suspect details: ${suspect || "Not provided"}`,
        "",
        "INCIDENT DESCRIPTION",
        description,
        "",
        "EVIDENCE FILES",
        files && files.length > 0
          ? Array.from(files).map((file) => file.name).join("\n")
          : "No files selected",
        "",
        "Note: This summary is not an official complaint.",
      ].join("\n");

      setSummary(report);
      setMessage("Your complaint has been successfully saved to HEXGUARD.");

      // Clear the submitted form
      setCategory("Online Scam / Financial Fraud");
      setPlatform("");
      setIncidentDate("");
      setDescription("");
      setSuspect("");
      setFiles(null);

      const fileInput = document.getElementById(
        "evidence-files"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";
    } catch (err) {
      console.error("Complaint submission error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting your complaint."
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadSummary() {
    const blob = new Blob([summary], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "HEXGUARD-Cybercrime-Report.txt";
    link.click();

    URL.revokeObjectURL(url);
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#EF4444]/20 bg-[#0D0507]/85 px-4 py-3 text-white outline-none transition duration-300 focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0D0507] px-5 py-10 text-white">
      {/* Graphite Onyx & Crimson Alert Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#EF4444]/16 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-10 h-[26rem] w-[26rem] rounded-full bg-[#FB923C]/14 blur-[145px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">

        <div className="flex flex-wrap items-center gap-3">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(239, 68, 68, 0.35)"
            bgColor="rgba(239, 68, 68, 0.1)"
            textColor="#FCA5A5"
          />
          <BackToDashboard
            href="/"
            label="Client Portal"
            borderColor="rgba(251, 146, 60, 0.3)"
            bgColor="rgba(251, 146, 60, 0.08)"
            textColor="#FDBA74"
            showDashboardIcon={false}
          />
        </div>

        <header className="hg-fade-up mb-8 mt-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-[#FB923C]">
            HEXGUARD · Citizen Safety
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Cybercrime{" "}
            <span className="hg-gradient-text bg-gradient-to-r from-[#EF4444] via-[#FB923C] to-[#FCA5A5] bg-clip-text text-transparent">
              Report
            </span>
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-rose-100/65">
            Document a cybercrime incident, organise your information,
            and save your complaint securely in your HEXGUARD account.
          </p>
        </header>

        <div className="hg-fade-up hg-delay-1 hg-card mb-8 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/[0.09] p-5 backdrop-blur-xl">
          <h2 className="font-semibold text-[#FCA5A5]">
            Important safety information
          </h2>
          <p className="mt-2 text-sm leading-6 text-rose-100/75">
            Do not enter passwords, OTPs, full bank card numbers or
            other highly sensitive information. Preserve original
            screenshots, messages, transaction receipts and links.
            If money has been transferred, contact your bank or
            wallet provider immediately.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="hg-fade-up hg-delay-2 space-y-6 rounded-3xl border border-[#EF4444]/20 bg-[#1C0B10]/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl md:p-8"
        >
          <div>
            <h2 className="text-xl font-bold">Incident information</h2>
            <p className="mt-1 text-sm text-white/45">
              Describe what happened as clearly as possible.
            </p>
          </div>

          <div>
            <label className="text-sm font-medium">
              Type of cybercrime *
            </label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option>Online Scam / Financial Fraud</option>
              <option>Phishing</option>
              <option>Social Media Account Hacking</option>
              <option>Identity Theft / Fake Profile</option>
              <option>Cyberbullying / Online Harassment</option>
              <option>Blackmail / Online Threats</option>
              <option>Cyberstalking</option>
              <option>Impersonation</option>
              <option>Other Cybercrime</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">
              Platform or application
            </label>
            <input
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g. WhatsApp, Instagram, Facebook, website"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Approximate incident date
            </label>
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Suspect username, phone number or profile link
            </label>
            <input
              value={suspect}
              onChange={(e) => setSuspect(e.target.value)}
              placeholder="Optional — do not enter private credentials"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Describe what happened *
            </label>
            <textarea
              required
              minLength={20}
              maxLength={4000}
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened, how you were contacted, what actions were taken, and whether money or personal information was affected..."
              className={inputClass}
            />
            <p className="mt-2 text-right text-xs text-white/40">
              {description.length}/4000 characters
            </p>
          </div>

          <div>
            <label className="text-sm font-medium">
              Supporting evidence
            </label>
            <input
              id="evidence-files"
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.doc,.docx"
              onChange={(e) => setFiles(e.target.files)}
              className="mt-2 block w-full rounded-xl border border-white/10 bg-[#0D0507] p-3 text-sm text-white/65 file:mr-4 file:rounded-lg file:border-0 file:bg-[#7F1D1D] file:px-4 file:py-2 file:text-white"
            />
            <p className="mt-2 text-xs leading-5 text-white/40">
              Evidence files are not uploaded yet. Only their names
              appear in the downloadable summary.
            </p>

            {files && files.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-[#EF4444]">
                {Array.from(files).map((file, index) => (
                  <li key={`${file.name}-${index}`}>
                    • {file.name}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#7F1D1D] px-6 py-4 font-semibold text-white transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Submitting Complaint..." : "Submit Complaint"}
          </button>

          {message && (
            <p className="rounded-xl border border-green-400/30 bg-green-400/10 p-4 text-sm text-green-300">
              {message}
            </p>
          )}

          {error && (
            <p className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}
        </form>

        {summary && (
          <section className="mt-8 rounded-3xl border border-[#EF4444]/30 bg-[#7F1D1D]/15 p-6">
            <h2 className="text-xl font-bold text-[#EF4444]">
              Your report summary is ready
            </h2>

            <pre className="mt-5 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-black/40 p-4 text-sm leading-6 text-white/75">
              {summary}
            </pre>

            <button
              type="button"
              onClick={downloadSummary}
              className="mt-5 w-full rounded-xl bg-[#EF4444] px-5 py-3 font-bold text-[#0D0507] transition hover:bg-cyan-300"
            >
              Download Report Summary
            </button>

            <p className="mt-4 text-xs leading-5 text-white/45">
              Your complaint has been saved in HEXGUARD. This does
              not mean it has been submitted to an official authority.
            </p>
          </section>
        )}

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-xl font-bold">
            Official reporting channels — Pakistan
          </h2>

          <p className="mt-2 text-sm leading-6 text-white/55">
            For an official cybercrime complaint, contact the
            National Cyber Crime Investigation Agency (NCCIA).
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <a
              href="https://complaint.nccia.gov.pk/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#EF4444]/30 bg-[#7F1D1D]/25 p-4 transition hover:border-[#EF4444]"
            >
              <p className="font-semibold text-[#EF4444]">
                NCCIA Complaint Portal
              </p>
              <p className="mt-2 text-sm text-white/55">
                Lodge an official complaint online.
              </p>
            </a>

            <a
              href="tel:1799"
              className="rounded-xl border border-[#EF4444]/30 bg-[#7F1D1D]/25 p-4 transition hover:border-[#EF4444]"
            >
              <p className="font-semibold text-[#EF4444]">
                NCCIA Helpline
              </p>
              <p className="mt-2 text-sm text-white/55">
                Call 1799 for cybercrime reporting guidance.
              </p>
            </a>
          </div>

          <p className="mt-5 text-xs leading-5 text-white/40">
            If you are in immediate physical danger, contact Police
            at 15. For a medical emergency, call Rescue 1122 where
            available.
          </p>
        </section>

        <footer className="py-8 text-center text-xs text-white/30">
          © 2026 HEXGUARD. University project prototype.
        </footer>
      </div>
    </main>
  );
}
