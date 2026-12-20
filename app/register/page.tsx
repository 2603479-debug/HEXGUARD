
"use client";

import { useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

import { createClient } from "../../lib/supabase";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType, setAccountType] = useState("client");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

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
      setError("Please accept the terms and privacy policy.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: signUpError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              requested_role: accountType,
            },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

      if (signUpError) {
        throw signUpError;
      }

      if (data.user) {
        setSuccess(
          "Your registration was submitted successfully. Please check your email for a verification link before logging in."
        );

        setFullName("");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setAccountType("client");
        setAgreed(false);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0E0814] px-4 py-12 text-[#FFF1F2]">

      {/* Smoked Violet & Peach Glow Background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[#FDA4AF]/18 blur-[130px]" />
        <div className="hg-float-slow absolute -bottom-32 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#FDA4AF]/20 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-xl">

        <div className="mb-6 flex justify-center">
          <BackToDashboard
            href="/"
            label="Back to Home"
            borderColor="rgba(253, 164, 175, 0.35)"
            bgColor="rgba(253, 164, 175, 0.1)"
            textColor="#FECDD3"
            showDashboardIcon={false}
          />
        </div>

        {/* Logo and heading */}
        <div className="hg-fade-up mb-8 text-center">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-3"
          >
            <div className="hg-icon-bob flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FDA4AF]/40 bg-[#FDA4AF]/15 shadow-lg shadow-[#FDA4AF]/15">
              <ShieldCheck className="h-8 w-8 text-[#FDA4AF]" />
            </div>

            <span className="text-2xl font-extrabold tracking-wider">
              HEX<span className="text-[#FDA4AF]">-</span>GUARD
            </span>
          </Link>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#FFE4E6] via-[#FDA4AF] to-[#FDA4AF] bg-clip-text text-3xl font-bold text-transparent sm:text-4xl">
            Create Your Account
          </h1>

          <p className="mt-3 text-sm text-rose-100/70">
            Join HEX-GUARD and take a step towards safer digital experiences.
          </p>
        </div>

        {/* Registration form */}
        <div className="hg-scale-in hg-delay-2 hg-card rounded-3xl border border-[#FDA4AF]/20 bg-[#1D1029]/75 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">

          <form onSubmit={handleRegister} className="space-y-5">

            {/* Full name */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Full Name
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#FDA4AF]">
                <User className="h-5 w-5 text-[#FDA4AF]" />

                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#FECDD3]/50"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#FDA4AF]">
                <Mail className="h-5 w-5 text-[#FDA4AF]" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#FECDD3]/50"
                  required
                />
              </div>
            </div>

            {/* Account type */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Account Type
              </label>

              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1B1126] px-4 py-4 text-sm text-white outline-none transition focus:border-[#FDA4AF]"
              >
                <option value="client">Client</option>
                <option value="lawyer">Lawyer</option>
              </select>

              <p className="mt-2 text-xs text-[#FECDD3]">
                Lawyer accounts may require verification and approval.
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#FDA4AF]">
                <Lock className="h-5 w-5 text-[#FDA4AF]" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#FECDD3]/50"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#FECDD3] hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              <p className="mt-2 text-xs text-[#FECDD3]">
                Use at least 8 characters.
              </p>
            </div>

            {/* Confirm password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Confirm Password
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#FDA4AF]">
                <Lock className="h-5 w-5 text-[#FDA4AF]" />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#FECDD3]/50"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="text-[#FECDD3] hover:text-white"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Agreement */}
            <label className="flex cursor-pointer items-start gap-3 text-sm text-[#FECDD3]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#FDA4AF]"
              />

              <span>
                I agree to use HEX-GUARD responsibly and accept its terms and
                privacy policy.
              </span>
            </label>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="flex gap-3 rounded-xl border border-green-400/30 bg-green-500/10 p-4 text-sm text-green-300">
                <CheckCircle className="h-5 w-5 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FDA4AF] px-6 py-4 font-bold text-[#0E0814] transition duration-300 hover:bg-[#FECDD3] hover:shadow-lg hover:shadow-[#FDA4AF]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating Account..." : "Create Account"}

              {!loading && <ArrowRight className="h-5 w-5" />}
            </button>

          </form>

          {/* Login link */}
          <div className="mt-7 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-[#FECDD3]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#FDA4AF] transition hover:text-white"
              >
                Login here
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#FECDD3]/60">
          HEX-GUARD — Your Digital Safety Companion
        </p>

      </div>
    </main>
  );
}
