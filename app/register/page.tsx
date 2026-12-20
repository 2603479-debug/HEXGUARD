"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { createClient } from "../../lib/supabase";
import { AuthBrandPanel, AuthFooter } from "../components/AuthBranding";

export default function RegisterPage() {
  const [supabase] = useState(() => createClient());

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType, setAccountType] = useState<"client" | "lawyer">("client");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setSuccess("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please complete all required fields.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const origin =
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;

      // Note: Admin registration is intentionally NOT offered publicly.
      // requested_role is informational only; lawyer access requires verification.
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            requested_role: accountType,
          },
          emailRedirectTo: `${origin}/login`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.user) {
        setSuccess(
          accountType === "lawyer"
            ? "Account created! Please verify your email, then sign in and submit your Bar Council credentials for administrator approval before accessing lawyer features."
            : "Registration successful! Please check your email for a verification link before signing in."
        );
        setFullName("");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setAccountType("client");
        setAgreed(false);
      }
    } catch {
      setError("Registration could not be completed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#12060E] text-[#F8FAFC]">
      {/* Cosmic Wine & Sunset Gold Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-36 -top-24 h-[30rem] w-[30rem] rounded-full bg-[#3D1028]/80 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#F43F5E]/15 blur-[145px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#FBBF24]/12 blur-[130px]" />
      </div>

      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-5 py-10 lg:grid-cols-12 lg:px-8 lg:py-14">
        <section className="lg:col-span-6">
          <AuthBrandPanel />
        </section>

        <section className="lg:col-span-6">
          <div className="hg-scale-in mx-auto max-w-xl rounded-3xl border border-[#FB923C]/25 bg-[#1E0916]/75 p-6 shadow-2xl shadow-black/55 backdrop-blur-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-[#F8FAFC]">
                  Create Your Account
                </h2>
                <p className="mt-1 text-xs text-[#CBD5E1]/75">
                  Register as a client or apply as a legal professional
                </p>
              </div>
              <div className="rounded-xl border border-[#FBBF24]/30 bg-[#3D1028]/70 p-2.5 text-[#FBBF24]">
                <ShieldCheck size={20} />
              </div>
            </div>

            {/* Account Type Selector (User & Lawyer ONLY — never Admin) */}
            <div className="mb-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType("client")}
                className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                  accountType === "client"
                    ? "border-[#FB923C]/70 bg-gradient-to-br from-[#FB923C]/20 to-[#3D1028]/80 shadow-lg shadow-[#FB923C]/10"
                    : "border-white/10 bg-black/25 hover:border-white/25"
                }`}
              >
                <UserRound
                  size={19}
                  className={
                    accountType === "client" ? "text-[#FB923C]" : "text-[#CBD5E1]"
                  }
                />
                <div>
                  <p className="text-xs font-bold text-[#F8FAFC]">Client User</p>
                  <p className="text-[10px] text-[#CBD5E1]/70">
                    Safety tools & reports
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAccountType("lawyer")}
                className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                  accountType === "lawyer"
                    ? "border-[#FBBF24]/70 bg-gradient-to-br from-[#FBBF24]/20 to-[#3D1028]/80 shadow-lg shadow-[#FBBF24]/10"
                    : "border-white/10 bg-black/25 hover:border-white/25"
                }`}
              >
                <Scale
                  size={19}
                  className={
                    accountType === "lawyer" ? "text-[#FBBF24]" : "text-[#CBD5E1]"
                  }
                />
                <div>
                  <p className="text-xs font-bold text-[#F8FAFC]">Lawyer</p>
                  <p className="text-[10px] text-[#CBD5E1]/70">
                    Requires verification
                  </p>
                </div>
              </button>
            </div>

            {accountType === "lawyer" && (
              <div className="mb-4 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3 text-[11px] leading-5 text-[#FEF3C7]">
                Lawyer accounts remain pending until an administrator
                independently verifies your Bar Council credentials.
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Full Name
                </label>
                <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-4 focus-within:border-[#FB923C]">
                  <UserRound className="h-4 w-4 text-[#FB923C]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-[#CBD5E1]/40"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Email Address
                </label>
                <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-4 focus-within:border-[#FB923C]">
                  <Mail className="h-4 w-4 text-[#FB923C]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-[#CBD5E1]/40"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                    Password
                  </label>
                  <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-3 focus-within:border-[#FB923C]">
                    <Lock className="h-4 w-4 shrink-0 text-[#FB923C]" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars"
                      autoComplete="new-password"
                      required
                      className="w-full bg-transparent px-2.5 py-3 text-sm text-white outline-none placeholder:text-[#CBD5E1]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password"
                      className="text-[#CBD5E1]/70 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                    Confirm
                  </label>
                  <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-3 focus-within:border-[#FB923C]">
                    <Lock className="h-4 w-4 shrink-0 text-[#FB923C]" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      required
                      className="w-full bg-transparent px-2.5 py-3 text-sm text-white outline-none placeholder:text-[#CBD5E1]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label="Toggle confirm password"
                      className="text-[#CBD5E1]/70 hover:text-white"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#FB923C]"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" className="text-[#FBBF24] underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-[#FBBF24] underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {error && (
                <div className="flex gap-2 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/12 p-3 text-xs text-[#FECDD3]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {success && (
                <div className="flex gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{success}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="hg-btn hg-btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-6 py-4 text-sm font-extrabold text-[#12060E] shadow-xl shadow-[#FB923C]/20 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Account
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 border-t border-white/10 pt-5 text-center text-xs text-[#CBD5E1]">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-bold text-[#FBBF24] hover:text-[#FB923C]"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </section>
      </main>

      <AuthFooter />
    </div>
  );
}
