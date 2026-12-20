
"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

function recoveryClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const strength = [
    password.length >= 12,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const strengthLabels = [
    "Very Weak",
    "Weak",
    "Fair",
    "Good",
    "Strong",
    "Very Strong",
  ];

  const strengthColors = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22d3ee",
    "#10b981",
    "#34d399",
  ];

  function notify(text: string, error = false) {
    setMessage(text);
    setIsError(error);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setIsError(false);
    setLoading(true);

    try {
      const supabase = recoveryClient();

      if (step === "request") {
        const { error } =
          await supabase.auth.resetPasswordForEmail(email.trim());

        if (error) {
          notify(
            "Unable to request a code. Please try again later.",
            true
          );
          return;
        }

        setStep("reset");
        notify(
          "If your account exists and email delivery is available, a recovery code will be sent."
        );
        return;
      }

      if (password.length < 12) {
        notify("Use at least 12 characters.", true);
        return;
      }

      if (password !== confirmPassword) {
        notify("Passwords do not match.", true);
        return;
      }

      const { data, error: verificationError } =
        await supabase.auth.verifyOtp({
          email: email.trim(),
          token: code.trim(),
          type: "recovery",
        });

      if (verificationError || !data.session || !data.user) {
        notify("Invalid or expired recovery code.", true);
        return;
      }

      const { error: updateError } =
        await supabase.auth.updateUser({ password });

      if (updateError) {
        await supabase.auth.signOut({ scope: "local" });
        setCode("");
        notify(
          "Password could not be updated. Request a new code and try again.",
          true
        );
        return;
      }

      const { error: logoutError } =
        await supabase.auth.signOut({ scope: "global" });

      setPassword("");
      setConfirmPassword("");
      setCode("");
      setSuccess(true);

      notify(
        logoutError
          ? "Password updated. Automatic session sign-out could not be completed."
          : "Password updated successfully. Please sign in again."
      );
    } catch {
      notify("Something went wrong. Please try again.", true);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-700/80 bg-slate-950/60 px-4 py-3.5 text-white placeholder:text-slate-600 outline-none transition-all duration-300 hover:border-cyan-500/50 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-500/10 focus:shadow-[0_0_20px_rgba(34,211,238,0.12)] disabled:opacity-60";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#030712] px-4 py-12 text-white">

      {/* Animated background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="cyber-grid absolute inset-0 opacity-20" />

        <div className="orb orb-one absolute -left-32 -top-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-[110px]" />

        <div className="orb orb-two absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-purple-600/25 blur-[110px]" />

        <div className="orb orb-three absolute left-1/2 top-1/2 h-72 w-72 rounded-full bg-blue-600/15 blur-[100px]" />

        <div className="scan-line absolute left-0 h-px w-full bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />

        {Array.from({ length: 18 }).map((_, i) => (
          <span
            key={i}
            className="particle absolute h-1 w-1 rounded-full bg-cyan-300/50"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 23) % 100}%`,
              animationDelay: `${i * 0.4}s`,
              animationDuration: `${3 + (i % 5)}s`,
            }}
          />
        ))}
      </div>

      {/* Animated card border */}
      <div className="card-enter relative z-10 w-full max-w-lg">
        <div className="neon-border absolute -inset-px rounded-[29px] opacity-70" />

        <section className="relative rounded-[28px] border border-white/10 bg-[#0b1220]/95 p-6 shadow-[0_25px_100px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:p-9">

          {/* Security badge */}
          <div className="mb-7 flex justify-center">
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
              </span>

              <span className="text-[10px] font-semibold tracking-[0.18em] text-emerald-400">
                SECURE ACCOUNT RECOVERY
              </span>
            </div>
          </div>

          {/* Logo and heading */}
          <div className="mb-8 text-center">
            <div className="shield-float relative mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-purple-600/20 shadow-[0_0_35px_rgba(34,211,238,0.2)]">

              <svg
                aria-hidden="true"
                className="h-11 w-11 text-cyan-300"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                <rect x="9" y="10" width="6" height="5" rx="1" />
                <path d="M10 10V8a2 2 0 0 1 4 0v2" />
              </svg>
            </div>

            <h1 className="brand-gradient bg-clip-text text-4xl font-black tracking-[0.16em] text-transparent">
              HEXGUARD
            </h1>

            <div className="mx-auto my-4 h-px w-28 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

            <h2 className="text-2xl font-bold text-slate-100">
              {success ? "Access Restored" : "Reset Your Password"}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {success
                ? "Your account password has been updated."
                : "Recover access to your account securely."}
            </p>
          </div>

          {/* Step progress */}
          {!success && (
            <div className="mb-8 flex items-center">
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-400 font-bold text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.35)]">
                  {step === "reset" ? "✓" : "1"}
                </div>
                <span className="text-xs text-cyan-300">
                  Request
                </span>
              </div>

              <div className="mx-4 mb-5 h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-700 ${
                    step === "reset" ? "w-full" : "w-0"
                  }`}
                />
              </div>

              <div className="flex flex-col items-center gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full font-bold transition-all duration-500 ${
                    step === "reset"
                      ? "bg-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)]"
                      : "border border-slate-700 bg-slate-800 text-slate-500"
                  }`}
                >
                  2
                </div>
                <span className={`text-xs ${
                  step === "reset"
                    ? "text-purple-300"
                    : "text-slate-500"
                }`}>
                  Reset
                </span>
              </div>
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <label className="block space-y-2">
                <span className="text-sm font-medium text-slate-300">
                  Email Address
                </span>

                <input
                  type="email"
                  required
                  disabled={loading}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="you@example.com"
                />
              </label>

              {step === "reset" && (
                <div className="field-enter space-y-5">

                  {/* Recovery code */}
                  <label className="block space-y-2">
                    <span className="text-sm font-medium text-slate-300">
                      Recovery Code
                    </span>

                    <input
                      type="text"
                      required
                      disabled={loading}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className={`${inputClass} text-center text-xl tracking-[0.4em]`}
                      placeholder="••••••"
                    />

                    <span className="text-xs text-slate-500">
                      Enter the recovery code sent to your email.
                    </span>
                  </label>

                  {/* New password */}
                  <div className="space-y-2">
                    <label
                      htmlFor="new-password"
                      className="text-sm font-medium text-slate-300"
                    >
                      New Password
                    </label>

                    <div className="relative">
                      <input
                        id="new-password"
                        type={showPassword ? "text" : "password"}
                        required
                        disabled={loading}
                        minLength={12}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputClass} pr-20`}
                        placeholder="Minimum 12 characters"
                      />

                      <button
                        type="button"
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-cyan-400 transition hover:text-purple-300"
                      >
                        {showPassword ? "HIDE" : "SHOW"}
                      </button>
                    </div>

                    {/* Password strength */}
                    {password.length > 0 && (
                      <div className="field-enter space-y-2 rounded-xl border border-slate-800 bg-slate-950/40 p-3">

                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">
                            Estimated password strength
                          </span>
                          <span
                            className="font-semibold"
                            style={{ color: strengthColors[strength] }}
                          >
                            {strengthLabels[strength]}
                          </span>
                        </div>

                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className="h-1.5 flex-1 rounded-full transition-all duration-500"
                              style={{
                                backgroundColor:
                                  strength >= level
                                    ? strengthColors[strength]
                                    : "#1e293b",
                              }}
                            />
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 text-[11px]">
                          {[
                            [password.length >= 12, "12+ characters"],
                            [/[A-Z]/.test(password), "Uppercase letter"],
                            [/[a-z]/.test(password), "Lowercase letter"],
                            [/[0-9]/.test(password), "Number"],
                            [/[^A-Za-z0-9]/.test(password), "Special character"],
                          ].map(([valid, label]) => (
                            <span
                              key={String(label)}
                              className={valid ? "text-emerald-400" : "text-slate-500"}
                            >
                              {valid ? "✓" : "○"} {label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirm password */}
                  <div className="space-y-2">
                    <label
                      htmlFor="confirm-password"
                      className="text-sm font-medium text-slate-300"
                    >
                      Confirm New Password
                    </label>

                    <div className="relative">
                      <input
                        id="confirm-password"
                        type={showConfirm ? "text" : "password"}
                        required
                        disabled={loading}
                        minLength={12}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(e.target.value)
                        }
                        className={`${inputClass} pr-20`}
                        placeholder="Repeat your password"
                      />

                      <button
                        type="button"
                        aria-pressed={showConfirm}
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-cyan-400 hover:text-purple-300"
                      >
                        {showConfirm ? "HIDE" : "SHOW"}
                      </button>
                    </div>

                    {confirmPassword && (
                      <p
                        aria-live="polite"
                        className={`text-xs ${
                          password === confirmPassword
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {password === confirmPassword
                          ? "✓ Passwords match"
                          : "✕ Passwords do not match"}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Main action button */}
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 py-4 font-bold text-white shadow-[0_0_25px_rgba(59,130,246,0.25)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_35px_rgba(34,211,238,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="button-shine absolute inset-0" />

                {loading && (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                )}

                <span className="relative">
                  {loading
                    ? "Processing securely..."
                    : step === "request"
                    ? "Send Recovery Code"
                    : "Reset Password"}
                </span>

                {!loading && (
                  <span className="relative transition-transform group-hover:translate-x-1">
                    →
                  </span>
                )}
              </button>

              {/* Change step */}
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep(step === "request" ? "reset" : "request");
                  setMessage("");
                  setCode("");
                  setPassword("");
                  setConfirmPassword("");
                  setShowPassword(false);
                  setShowConfirm(false);
                }}
                className="w-full rounded-xl border border-slate-700/60 py-3 text-sm text-slate-400 transition-all hover:border-purple-500/50 hover:bg-purple-500/5 hover:text-purple-300"
              >
                {step === "request"
                  ? "I already have a recovery code"
                  : "Request a new recovery code"}
              </button>
            </form>
          )}

          {/* Success animation */}
          {success && (
            <div className="field-enter py-5 text-center">
              <div className="success-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-5xl text-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.25)]">
                ✓
              </div>

              <h3 className="mt-5 text-xl font-bold text-emerald-400">
                Password Updated!
              </h3>
            </div>
          )}

          {/* Notification */}
          {message && (
            <div
              role="status"
              className={`field-enter mt-5 rounded-xl border p-4 text-center text-sm leading-relaxed ${
                isError
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  : success
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
              }`}
            >
              {message}
            </div>
          )}

          {/* Footer */}
          <div className="mt-7 border-t border-slate-800 pt-6">
            <Link
              href="/login"
              className="group flex items-center justify-center gap-2 text-sm font-medium text-cyan-400 transition hover:text-purple-300"
            >
              <span className="transition-transform group-hover:-translate-x-1">
                ←
              </span>
              Back to Login
            </Link>

            <p className="mt-5 text-center text-[10px] uppercase tracking-[0.2em] text-slate-600">
              HEXGUARD • Account Security
            </p>
          </div>
        </section>
      </div>

      {/* Custom CSS animations */}
      <style jsx>{`
        .cyber-grid {
          background-image:
            linear-gradient(rgba(34, 211, 238, 0.12) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34, 211, 238, 0.12) 1px, transparent 1px);
          background-size: 45px 45px;
          mask-image: radial-gradient(ellipse at center, black, transparent 85%);
        }

        .orb {
          animation: drift 12s ease-in-out infinite alternate;
        }

        .orb-two {
          animation-delay: -4s;
        }

        .orb-three {
          animation-delay: -8s;
        }

        .particle {
          animation: particle-float 5s ease-in-out infinite;
        }

        .scan-line {
          animation: scan 9s linear infinite;
        }

        .neon-border {
          background: linear-gradient(
            120deg,
            #22d3ee,
            #2563eb,
            #a855f7,
            #ec4899,
            #22d3ee
          );
          background-size: 300% 300%;
          animation: gradient-flow 7s ease infinite;
        }

        .brand-gradient {
          background-image: linear-gradient(
            90deg,
            #67e8f9,
            #38bdf8,
            #a78bfa,
            #67e8f9
          );
          background-size: 250% 100%;
          animation: gradient-flow 5s ease infinite;
        }

        .shield-float {
          animation: shield-float 4s ease-in-out infinite;
        }

        .card-enter {
          animation: card-enter 0.7s ease-out both;
        }

        .field-enter {
          animation: field-enter 0.4s ease-out both;
        }

        .success-pop {
          animation: success-pop 0.6s ease-out both;
        }

        .button-shine {
          background: linear-gradient(
            110deg,
            transparent 25%,
            rgba(255, 255, 255, 0.22) 50%,
            transparent 75%
          );
          transform: translateX(-150%);
          animation: shine 4s infinite;
        }

        @keyframes drift {
          from {
            transform: translate(0, 0) scale(1);
          }
          to {
            transform: translate(70px, 45px) scale(1.15);
          }
        }

        @keyframes particle-float {
          0%, 100% {
            transform: translateY(0);
            opacity: 0.2;
          }
          50% {
            transform: translateY(-25px);
            opacity: 0.9;
          }
        }

        @keyframes scan {
          from { top: 0%; }
          to { top: 100%; }
        }

        @keyframes gradient-flow {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        @keyframes shield-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        @keyframes card-enter {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes field-enter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes success-pop {
          from {
            opacity: 0;
            transform: scale(0.5);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes shine {
          0% { transform: translateX(-150%); }
          45%, 100% { transform: translateX(150%); }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </main>
  );
}
