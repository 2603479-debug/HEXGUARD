
"use client";

import { useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import { createClient } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        throw loginError;
      }

      if (!data.user) {
        throw new Error("Login could not be completed.");
      }

      setSuccess("Login successful! Redirecting...");

      // Redirect to a neutral page until secure role-based
      // dashboard routing is implemented.
      router.push("/dashboard");
      router.refresh();

    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to log in. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#061114] px-4 py-12 text-[#ECFDF5]">

      {/* Arctic Slate & Emerald Spark Background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div className="hg-float absolute -left-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[#34D399]/18 blur-[130px]" />
        <div className="hg-float-slow absolute -bottom-32 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#38BDF8]/18 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">

        <div className="mb-6 flex justify-center">
          <BackToDashboard
            href="/"
            label="Back to Home"
            borderColor="rgba(52, 211, 153, 0.35)"
            bgColor="rgba(52, 211, 153, 0.1)"
            textColor="#6EE7B7"
            showDashboardIcon={false}
          />
        </div>

        {/* Logo */}
        <div className="hg-fade-up mb-8 text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-3 group">
            <div className="hg-icon-bob flex h-14 w-14 items-center justify-center rounded-2xl border border-[#34D399]/40 bg-[#34D399]/15 shadow-lg shadow-[#34D399]/15">
              <ShieldCheck className="h-8 w-8 text-[#34D399]" />
            </div>

            <span className="text-2xl font-extrabold tracking-wider">
              HEX<span className="text-[#34D399]">-</span>GUARD
            </span>
          </Link>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#D1FAE5] via-[#34D399] to-[#38BDF8] bg-clip-text text-3xl font-bold text-transparent">
            Welcome Back
          </h1>

          <p className="mt-3 text-sm text-emerald-100/70">
            Login to access your HEX-GUARD account.
          </p>
        </div>

        {/* Login card */}
        <div className="hg-scale-in hg-delay-2 hg-card rounded-3xl border border-[#34D399]/20 bg-[#0E2228]/75 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">

          <form onSubmit={handleLogin} className="space-y-6">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#34D399]">
                <Mail className="h-5 w-5 text-[#34D399]" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#A7F3D0]/50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#34D399]">
                <Lock className="h-5 w-5 text-[#34D399]" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#A7F3D0]/50"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#A7F3D0] hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex gap-2 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="flex gap-2 rounded-xl border border-green-400/30 bg-green-500/10 p-4 text-sm text-green-300">
                <CheckCircle className="h-5 w-5 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#34D399] px-6 py-4 font-bold text-[#061114] transition duration-300 hover:bg-[#6EE7B7] hover:shadow-lg hover:shadow-[#34D399]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login to Account"}

              {!loading && <ArrowRight className="h-5 w-5" />}
            </button>

          </form>

          {/* Register link */}
          <div className="mt-7 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-[#A7F3D0]">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#34D399] hover:text-white"
              >
                Register here
              </Link>
            </p>
          </div>

        </div>

        <p className="mt-6 text-center text-xs text-[#A7F3D0]/60">
          HEX-GUARD — Your Digital Safety Companion
        </p>

      </div>
    </main>
  );
}
