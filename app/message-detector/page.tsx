
"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, Search, RotateCcw } from "lucide-react";
import BackToDashboard from "../components/BackToDashboard";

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
    <main className="relative min-h-screen overflow-hidden bg-[#0B0818] px-5 py-12 text-[#FFF1F2]">
      {/* Twilight Indigo & Coral Pink Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-32 top-0 h-[26rem] w-[26rem] rounded-full bg-[#FB7185]/18 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#818CF8]/20 blur-[145px]" />
      </div>
      <div className="hg-scanline" />

      <div className="relative z-10 mx-auto max-w-3xl">

        <BackToDashboard
          href="/dashboard"
          label="Back to Dashboard"
          borderColor="rgba(251, 113, 133, 0.35)"
          bgColor="rgba(251, 113, 133, 0.1)"
          textColor="#FDA4AF"
        />

        <div className="hg-fade-up mt-10 text-center">
          <div className="hg-icon-bob mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#FB7185]/35 bg-[#FB7185]/15 shadow-lg shadow-[#FB7185]/20">
            <ShieldAlert size={36} className="text-[#FB7185]" />
          </div>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#FFE4E6] via-[#FB7185] to-[#818CF8] bg-clip-text text-4xl font-extrabold text-transparent">
            Message Scam Detector
          </h1>

          <p className="mt-3 text-[#FFF1F2]/70">
            Analyze suspicious SMS, WhatsApp messages, and emails.
          </p>
        </div>

        <section className="hg-fade-up hg-delay-2 hg-card mt-10 rounded-3xl border border-[#FB7185]/25 bg-[#16102E]/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl hover:border-[#818CF8]/50">
          <label className="mb-3 block text-sm font-semibold text-[#FECDD3]">
            Paste your message here
          </label>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste a suspicious message..."
            rows={7}
            className="w-full resize-y rounded-xl border border-[#818CF8]/25 bg-black/35 px-4 py-4 text-white outline-none transition duration-300 focus:border-[#FB7185] focus:ring-2 focus:ring-[#FB7185]/25"
          />

          <button
            onClick={analyzeMessage}
            className="hg-btn hg-btn-shimmer mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FB7185] to-[#818CF8] px-5 py-4 font-bold text-[#0B0818] shadow-lg shadow-[#FB7185]/25"
          >
            <Search size={20} />
            Analyze Message
          </button>

          {checked && (
            <div className="hg-scale-in mt-7 rounded-2xl border border-[#818CF8]/25 bg-black/35 p-5">
              <div className="mb-4 flex items-center gap-3">
                {suspicious ? (
                  <ShieldAlert className="text-[#FB7185]" size={26} />
                ) : (
                  <ShieldCheck className="text-emerald-400" size={26} />
                )}

                <h2 className="text-xl font-bold">
                  {suspicious ? "Potential Warning Signs" : "Basic Analysis Complete"}
                </h2>
              </div>

              <ul className="list-disc space-y-3 pl-5 text-sm text-[#FFF1F2]/85">
                {warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>

              <p className="mt-5 text-xs leading-5 text-[#FFF1F2]/55">
                Important: This tool uses simple keyword and pattern checks.
                It cannot confirm whether a message is genuine or fraudulent.
                Never share your password, OTP, PIN, or banking details.
                Verify suspicious requests through official contact channels.
              </p>

              <button
                onClick={resetDetector}
                className="hg-btn mt-5 inline-flex items-center gap-2 rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/10 px-4 py-2 text-sm font-medium text-[#FDA4AF] hover:bg-[#FB7185]/20"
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
