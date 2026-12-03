
"use client";

import { useState } from "react";
import { Phone, ShieldAlert, ShieldCheck, RotateCcw } from "lucide-react";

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
    <main className="min-h-screen bg-[#102C26] px-5 py-12 text-[#F1E8D5]">
      <div className="mx-auto max-w-3xl">

        <a href="/dashboard" className="text-sm text-[#A78BFA] hover:underline">
          ← Back to Dashboard
        </a>

        <div className="mt-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A78BFA]/15">
            <Phone size={34} className="text-[#A78BFA]" />
          </div>

          <h1 className="text-4xl font-bold">Scam Call Checker</h1>

          <p className="mt-3 text-[#F1E8D5]/65">
            Review suspicious calls and identify common scam warning signs.
          </p>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-7 shadow-xl">
          <label className="mb-3 block text-sm font-semibold">
            Caller phone number
          </label>

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +92 3XX XXXXXXX"
            className="w-full rounded-xl border border-white/15 bg-black/20 px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          />

          <label className="mb-3 mt-6 block text-sm font-semibold">
            What did the caller say?
          </label>

          <textarea
            value={callDetails}
            onChange={(e) => setCallDetails(e.target.value)}
            placeholder="Describe what happened during the call..."
            rows={6}
            className="w-full resize-y rounded-xl border border-white/15 bg-black/20 px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          />

          <button
            onClick={analyzeCall}
            className="mt-5 w-full rounded-xl bg-[#A78BFA] px-5 py-4 font-bold text-[#102C26] transition hover:opacity-90"
          >
            Analyze Call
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
                  {suspicious ? "Potential Warning Signs" : "Review Complete"}
                </h2>
              </div>

              <p className="whitespace-pre-line text-sm leading-7 text-[#F1E8D5]/80">
                {result}
              </p>

              <button
                onClick={resetChecker}
                className="mt-5 flex items-center gap-2 text-sm text-[#A78BFA] hover:underline"
              >
                <RotateCcw size={16} />
                Check another call
              </button>
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-[#F1E8D5]/50">
          This tool checks only the description you provide. It does not
          identify callers, verify phone numbers, or confirm criminal activity.
          Avoid publicly accusing or identifying anyone based on this result.
        </p>
      </div>
    </main>
  );
}
