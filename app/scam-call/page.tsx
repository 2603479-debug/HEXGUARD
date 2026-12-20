
"use client";

import { useState } from "react";
import { Phone, ShieldAlert, ShieldCheck, RotateCcw } from "lucide-react";
import BackToDashboard from "../components/BackToDashboard";

export default function ScamCallChecker() {
  const [phone, setPhone] = useState("");
  const [callDetails, setCallDetails] = useState("");
  const [result, setResult] = useState("");
  const [checked, setChecked] = useState(false);

  function analyzeCall() {
    setResult("");
    setChecked(false);

    if (!phone.trim() || !callDetails.trim()) {
      setResult("Please enter the phone number and describe the call.");
      setChecked(true);
      return;
    }

    const warnings: string[] = [];

    const patterns = [
      {
        pattern: /otp|verification code|password|pin/i,
        warning: "The caller requested sensitive authentication information."
      },
      {
        pattern: /bank account|account blocked|account suspended/i,
        warning: "The caller used a banking or account-blocking claim."
      },
      {
        pattern: /send money|transfer money|payment|fee|refund/i,
        warning: "The caller discussed sending money, payments, or refunds."
      },
      {
        pattern: /prize|lottery|winner|reward|free gift/i,
        warning: "The caller made a prize or reward claim."
      },
      {
        pattern: /police|arrest|legal action|case registered|fine/i,
        warning: "The caller used threats or legal pressure."
      },
      {
        pattern: /link|install app|download app|click/i,
        warning: "The caller asked you to open a link or install an application."
      },
      {
        pattern: /urgent|immediately|right now|within minutes/i,
        warning: "The caller created urgency or pressured you to act quickly."
      }
    ];

    patterns.forEach((item) => {
      if (item.pattern.test(callDetails)) {
        warnings.push(item.warning);
      }
    });

    if (warnings.length > 0) {
      setResult(
        "Potential warning signs:\n\n" +
        warnings.map((warning) => "• " + warning).join("\n") +
        "\n\nDo not share OTPs, passwords, PINs, or banking details. Verify the caller independently."
      );
    } else {
      setResult(
        "No common suspicious phrases were detected. This does not prove the call is genuine. Verify the caller independently."
      );
    }

    setChecked(true);
  }

  function resetChecker() {
    setPhone("");
    setCallDetails("");
    setResult("");
    setChecked(false);
  }

  const suspicious =
    result.startsWith("Potential warning signs");

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0E0905] px-5 py-12 text-[#FFFBEB]">
      {/* Volcanic Slate & Solar Amber Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-10 h-[28rem] w-[28rem] rounded-full bg-[#F59E0B]/16 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#F97316]/16 blur-[145px]" />
      </div>
      <div className="hg-scanline" />

      <div className="relative z-10 mx-auto max-w-3xl">

        <BackToDashboard
          href="/dashboard"
          label="Back to Dashboard"
          borderColor="rgba(245, 158, 11, 0.35)"
          bgColor="rgba(245, 158, 11, 0.1)"
          textColor="#FCD34D"
        />

        <div className="hg-fade-up mt-10 text-center">
          <div className="hg-icon-bob mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#F59E0B]/35 bg-[#F59E0B]/15 shadow-lg shadow-[#F59E0B]/20">
            <Phone size={36} className="text-[#F59E0B]" />
          </div>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#FEF3C7] via-[#F59E0B] to-[#F97316] bg-clip-text text-4xl font-extrabold text-transparent">
            Scam Call Checker
          </h1>

          <p className="mt-3 text-[#FFFBEB]/70">
            Review suspicious calls and identify common scam warning signs.
          </p>
        </div>

        <section className="hg-fade-up hg-delay-2 hg-card mt-10 rounded-3xl border border-[#F59E0B]/25 bg-[#1C120B]/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl hover:border-[#F97316]/50">
          <label className="mb-3 block text-sm font-semibold text-[#FDE68A]">
            Caller phone number
          </label>

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +92 3XX XXXXXXX"
            className="w-full rounded-xl border border-[#F59E0B]/25 bg-black/35 px-4 py-4 text-white outline-none transition duration-300 focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/25"
          />

          <label className="mb-3 mt-6 block text-sm font-semibold text-[#FDE68A]">
            What did the caller say?
          </label>

          <textarea
            value={callDetails}
            onChange={(e) => setCallDetails(e.target.value)}
            placeholder="Describe what happened during the call..."
            rows={6}
            className="w-full resize-y rounded-xl border border-[#F59E0B]/25 bg-black/35 px-4 py-4 text-white outline-none transition duration-300 focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/25"
          />

          <button
            onClick={analyzeCall}
            className="hg-btn hg-btn-shimmer mt-5 w-full rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#F97316] px-5 py-4 font-bold text-[#0E0905] shadow-lg shadow-[#F59E0B]/25"
          >
            Analyze Call
          </button>

          {checked && (
            <div className="hg-scale-in mt-7 rounded-2xl border border-[#F59E0B]/25 bg-black/35 p-5">
              <div className="mb-4 flex items-center gap-3">
                {suspicious ? (
                  <ShieldAlert className="text-orange-400" size={26} />
                ) : (
                  <ShieldCheck className="text-emerald-400" size={26} />
                )}

                <h2 className="text-xl font-bold">
                  {suspicious ? "Potential Warning Signs" : "Review Complete"}
                </h2>
              </div>

              <p className="whitespace-pre-line text-sm leading-7 text-[#FFFBEB]/85">
                {result}
              </p>

              <button
                onClick={resetChecker}
                className="hg-btn mt-5 inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-2 text-sm font-medium text-[#FCD34D] hover:bg-[#F59E0B]/20"
              >
                <RotateCcw size={16} />
                Check another call
              </button>
            </div>
          )}
        </section>

        <p className="hg-fade-in hg-delay-4 mt-6 text-center text-xs leading-5 text-[#FFFBEB]/55">
          This tool checks only the description you provide. It does not
          identify callers, verify phone numbers, or confirm criminal activity.
          Avoid publicly accusing or identifying anyone based on this result.
        </p>
      </div>
    </main>
  );
}
