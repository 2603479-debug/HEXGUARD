
"use client";

import { useState } from "react";
import { ShieldCheck, ShieldAlert, Search, RotateCcw } from "lucide-react";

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
    <main className="min-h-screen bg-[#102C26] px-5 py-12 text-[#F1E8D5]">
      <div className="mx-auto max-w-3xl">

        <a href="/dashboard" className="text-sm text-[#A78BFA] hover:underline">
          ← Back to Dashboard
        </a>

        <div className="mt-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A78BFA]/15">
            <ShieldCheck size={34} className="text-[#A78BFA]" />
          </div>

          <h1 className="text-4xl font-bold">URL Security Checker</h1>

          <p className="mt-3 text-[#F1E8D5]/65">
            Check a website address for some common suspicious signs.
          </p>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-7 shadow-xl">
          <label className="mb-3 block text-sm font-semibold">
            Enter website URL
          </label>

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && checkURL()}
            placeholder="https://example.com"
            className="w-full rounded-xl border border-white/15 bg-black/20 px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          />

          <button
            onClick={checkURL}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-5 py-4 font-bold text-[#102C26] transition hover:opacity-90"
          >
            <Search size={20} />
            Check URL
          </button>

          {checked && (
            <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="mb-4 flex items-center gap-3">
                {suspicious ? (
                  <ShieldAlert className="text-red-400" size={26} />
                ) : (
                  <ShieldCheck className="text-green-400" size={26} />
                )}

                <h2 className="text-xl font-bold">
                  {suspicious ? "Warning Signs Found" : "Basic Check Complete"}
                </h2>
              </div>

              <ul className="list-disc space-y-3 pl-5 text-sm text-[#F1E8D5]/80">
                {result.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <p className="mt-5 text-xs leading-5 text-[#F1E8D5]/50">
                Important: This is a basic browser-side heuristic check. It
                does not verify website reputation, scan malware, or guarantee
                that a website is safe. Do not enter passwords or personal
                information on suspicious websites.
              </p>

              <button
                onClick={resetChecker}
                className="mt-5 flex items-center gap-2 text-sm text-[#A78BFA] hover:underline"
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
