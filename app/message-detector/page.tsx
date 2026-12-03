
"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, Search, RotateCcw } from "lucide-react";

export default function MessageDetector() {
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  function analyzeMessage() {
    setWarnings([]);
    setChecked(false);

    if (!message.trim()) {
      setWarnings(["Please enter a message to analyze."]);
      setChecked(true);
      return;
    }

    const findings: string[] = [];

    const patterns = [
      {
        pattern: /urgent|immediately|act now|limited time|within \d+ hours/i,
        warning: "The message creates urgency or pressure to act quickly."
      },
      {
        pattern: /password|otp|one.time password|verification code/i,
        warning: "The message asks about sensitive login or verification information."
      },
      {
        pattern: /click here|tap here|open this link|verify your account/i,
        warning: "The message encourages you to open a link or verify an account."
      },
      {
        pattern: /won|winner|prize|lottery|free gift|cash reward/i,
        warning: "The message makes a prize, reward, or winning claim."
      },
      {
        pattern: /send money|transfer|payment required|refund|bank account/i,
        warning: "The message involves money, payment, or a financial request."
      },
      {
        pattern: /suspended|blocked|legal action|police|arrest|fine/i,
        warning: "The message uses threats or fear to influence your decision."
      }
    ];

    patterns.forEach((item) => {
      if (item.pattern.test(message)) {
        findings.push(item.warning);
      }
    });

    const links = message.match(/https?:\/\/[^\s]+|www\.[^\s]+/gi);

    if (links) {
      findings.push("The message contains a web link. Check its destination carefully before opening it.");
    }

    if (findings.length === 0) {
      findings.push("No common suspicious patterns were detected by this basic check.");
    }

    setWarnings(findings);
    setChecked(true);
  }

  function resetDetector() {
    setMessage("");
    setWarnings([]);
    setChecked(false);
  }

  const suspicious =
    warnings.length > 0 &&
    !warnings[0].startsWith("No common");

  return (
    <main className="min-h-screen bg-[#102C26] px-5 py-12 text-[#F1E8D5]">
      <div className="mx-auto max-w-3xl">

        <a href="/dashboard" className="text-sm text-[#A78BFA] hover:underline">
          ← Back to Dashboard
        </a>

        <div className="mt-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A78BFA]/15">
            <ShieldAlert size={34} className="text-[#A78BFA]" />
          </div>

          <h1 className="text-4xl font-bold">Message Scam Detector</h1>

          <p className="mt-3 text-[#F1E8D5]/65">
            Analyze suspicious SMS, WhatsApp messages, and emails.
          </p>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-7 shadow-xl">
          <label className="mb-3 block text-sm font-semibold">
            Paste your message here
          </label>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste a suspicious message..."
            rows={7}
            className="w-full resize-y rounded-xl border border-white/15 bg-black/20 px-4 py-4 text-white outline-none focus:border-[#A78BFA]"
          />

          <button
            onClick={analyzeMessage}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-5 py-4 font-bold text-[#102C26] transition hover:opacity-90"
          >
            <Search size={20} />
            Analyze Message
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
                  {suspicious ? "Potential Warning Signs" : "Basic Analysis Complete"}
                </h2>
              </div>

              <ul className="list-disc space-y-3 pl-5 text-sm text-[#F1E8D5]/80">
                {warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>

              <p className="mt-5 text-xs leading-5 text-[#F1E8D5]/50">
                Important: This tool uses simple keyword and pattern checks.
                It cannot confirm whether a message is genuine or fraudulent.
                Never share your password, OTP, PIN, or banking details.
                Verify suspicious requests through official contact channels.
              </p>

              <button
                onClick={resetDetector}
                className="mt-5 flex items-center gap-2 text-sm text-[#A78BFA] hover:underline"
              >
                <RotateCcw size={16} />
                Analyze another message
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
