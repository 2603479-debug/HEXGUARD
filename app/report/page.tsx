
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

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
    "mt-2 w-full rounded-xl border border-white/10 bg-[#040206]/80 px-4 py-3 text-white outline-none transition focus:border-[#64E9F5]";

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-10 text-white">
      <div className="mx-auto max-w-4xl">

        <Link
          href="/"
          className="text-sm text-[#64E9F5] hover:underline"
        >
          ← Back to HEXGUARD
        </Link>

        <header className="mb-8 mt-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-[#64E9F5]">
            HEXGUARD · Citizen Safety
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Cybercrime <span className="text-[#64E9F5]">Report</span>
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-white/60">
            Document a cybercrime incident, organise your information,
            and save your complaint securely in your HEXGUARD account.
          </p>
        </header>

        <div className="mb-8 rounded-2xl border border-[#64E9F5]/20 bg-[#3B0F6A]/20 p-5">
          <h2 className="font-semibold text-[#64E9F5]">
            Important safety information
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Do not enter passwords, OTPs, full bank card numbers or
            other highly sensitive information. Preserve original
            screenshots, messages, transaction receipts and links.
            If money has been transferred, contact your bank or
            wallet provider immediately.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-[#3B0F6A]/20 md:p-8"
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
              className="mt-2 block w-full rounded-xl border border-white/10 bg-[#040206] p-3 text-sm text-white/65 file:mr-4 file:rounded-lg file:border-0 file:bg-[#3B0F6A] file:px-4 file:py-2 file:text-white"
            />
            <p className="mt-2 text-xs leading-5 text-white/40">
              Evidence files are not uploaded yet. Only their names
              appear in the downloadable summary.
            </p>

            {files && files.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-[#64E9F5]">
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
            className="w-full rounded-xl bg-[#3B0F6A] px-6 py-4 font-semibold text-white transition hover:bg-[#50158b] disabled:cursor-not-allowed disabled:opacity-50"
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
          <section className="mt-8 rounded-3xl border border-[#64E9F5]/30 bg-[#3B0F6A]/15 p-6">
            <h2 className="text-xl font-bold text-[#64E9F5]">
              Your report summary is ready
            </h2>

            <pre className="mt-5 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-black/40 p-4 text-sm leading-6 text-white/75">
              {summary}
            </pre>

            <button
              type="button"
              onClick={downloadSummary}
              className="mt-5 w-full rounded-xl bg-[#64E9F5] px-5 py-3 font-bold text-[#040206] transition hover:bg-cyan-300"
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
              className="rounded-xl border border-[#64E9F5]/30 bg-[#3B0F6A]/25 p-4 transition hover:border-[#64E9F5]"
            >
              <p className="font-semibold text-[#64E9F5]">
                NCCIA Complaint Portal
              </p>
              <p className="mt-2 text-sm text-white/55">
                Lodge an official complaint online.
              </p>
            </a>

            <a
              href="tel:1799"
              className="rounded-xl border border-[#64E9F5]/30 bg-[#3B0F6A]/25 p-4 transition hover:border-[#64E9F5]"
            >
              <p className="font-semibold text-[#64E9F5]">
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
