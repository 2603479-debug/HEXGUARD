
"use client";

import { useState } from "react";
import { ShieldCheck, ShieldAlert, Search, RotateCcw } from "lucide-react";
import BackToDashboard from "../components/BackToDashboard";

export default function URLChecker() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  function checkURL() {
    setResult([]);
    setChecked(false);

    if (!url.trim()) {
      setResult(["Please enter a URL first."]);
      setChecked(true);
      return;
    }

    let parsed: URL;

    try {
      const normalized = /^https?:\/\//i.test(url.trim())
        ? url.trim()
        : `https://${url.trim()}`;

      parsed = new URL(normalized);
    } catch {
      setResult(["This URL is not valid. Please check it and try again."]);
      setChecked(true);
      return;
    }

    const warnings: string[] = [];

    if (parsed.protocol !== "https:") {
      warnings.push("This website does not use HTTPS.");
    }

    if (parsed.username || parsed.password) {
      warnings.push("The URL contains embedded login credentials.");
    }

    if (parsed.hostname.startsWith("xn--") || parsed.hostname.includes(".xn--")) {
      warnings.push("The domain uses encoded characters. Check for lookalike domains.");
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
      warnings.push("The website uses an IP address instead of a normal domain name.");
    }

    if (parsed.hostname.split(".").some(part => part.length > 25)) {
      warnings.push("The domain contains an unusually long section.");
    }

    if (/(login|verify|secure|account|update|banking)/i.test(parsed.hostname)) {
      warnings.push("The domain contains words commonly used in phishing attempts. Verify the website independently.");
    }

    setResult(
      warnings.length
        ? warnings
        : ["No obvious warning signs were detected by these basic checks."]
    );

    setChecked(true);
  }

  function resetChecker() {
    setUrl("");
    setResult([]);
    setChecked(false);
  }

  const suspicious = result.length > 0 &&
    !result[0].startsWith("No obvious");

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080D09] px-5 py-12 text-[#ECFDF5]">
      {/* Carbon Steel & Electric Lime Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-32 top-0 h-[26rem] w-[26rem] rounded-full bg-[#84CC16]/16 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 bottom-10 h-[26rem] w-[26rem] rounded-full bg-[#22D3EE]/14 blur-[140px]" />
      </div>
      <div className="hg-scanline" />

      <div className="relative z-10 mx-auto max-w-3xl">

        <BackToDashboard
          href="/dashboard"
          label="Back to Dashboard"
          borderColor="rgba(132, 204, 22, 0.35)"
          bgColor="rgba(132, 204, 22, 0.1)"
          textColor="#BEF264"
        />

        <div className="hg-fade-up mt-10 text-center">
          <div className="hg-icon-bob mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#84CC16]/35 bg-[#84CC16]/15 shadow-lg shadow-[#84CC16]/20">
            <ShieldCheck size={36} className="text-[#84CC16]" />
          </div>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#ECFCCB] via-[#84CC16] to-[#22D3EE] bg-clip-text text-4xl font-extrabold text-transparent">
            URL Security Checker
          </h1>

          <p className="mt-3 text-[#ECFDF5]/70">
            Check a website address for some common suspicious signs.
          </p>
        </div>

        <section className="hg-fade-up hg-delay-2 hg-card mt-10 rounded-3xl border border-[#84CC16]/20 bg-[#101B13]/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl hover:border-[#84CC16]/45">
          <label className="mb-3 block text-sm font-semibold text-[#D9F99D]">
            Enter website URL
          </label>

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && checkURL()}
            placeholder="https://example.com"
            className="w-full rounded-xl border border-[#84CC16]/25 bg-black/35 px-4 py-4 text-white outline-none transition duration-300 focus:border-[#84CC16] focus:ring-2 focus:ring-[#84CC16]/25"
          />

          <button
            onClick={checkURL}
            className="hg-btn hg-btn-shimmer mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#84CC16] to-[#22D3EE] px-5 py-4 font-bold text-[#080D09] shadow-lg shadow-[#84CC16]/25"
          >
            <Search size={20} />
            Check URL
          </button>

          {checked && (
            <div className="hg-scale-in mt-7 rounded-2xl border border-[#84CC16]/25 bg-black/35 p-5">
              <div className="mb-4 flex items-center gap-3">
                {suspicious ? (
                  <ShieldAlert className="text-rose-400" size={26} />
                ) : (
                  <ShieldCheck className="text-[#84CC16]" size={26} />
                )}

                <h2 className="text-xl font-bold">
                  {suspicious ? "Warning Signs Found" : "Basic Check Complete"}
                </h2>
              </div>

              <ul className="list-disc space-y-3 pl-5 text-sm text-[#ECFDF5]/85">
                {result.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <p className="mt-5 text-xs leading-5 text-[#ECFDF5]/55">
                Important: This is a basic browser-side heuristic check. It
                does not verify website reputation, scan malware, or guarantee
                that a website is safe. Do not enter passwords or personal
                information on suspicious websites.
              </p>

              <button
                onClick={resetChecker}
                className="hg-btn mt-5 inline-flex items-center gap-2 rounded-lg border border-[#84CC16]/30 bg-[#84CC16]/10 px-4 py-2 text-sm font-medium text-[#BEF264] hover:bg-[#84CC16]/20"
              >
                <RotateCcw size={16} />
                Check another URL
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
