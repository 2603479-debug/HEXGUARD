
"use client";

import { useState } from "react";
import Link from "next/link";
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#102C26] px-4 py-12 text-[#F1E8D5]">

      {/* Background effects */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#A78BFA]/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#A78BFA]/15 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">

        {/* Logo */}
        <div className="mb-8 text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A78BFA]/40 bg-[#A78BFA]/15">
              <ShieldCheck className="h-8 w-8 text-[#A78BFA]" />
            </div>

            <span className="text-2xl font-extrabold tracking-wider">
              HEX<span className="text-[#A78BFA]">-</span>GUARD
            </span>
          </Link>

          <h1 className="text-3xl font-bold">
            Welcome Back
          </h1>

          <p className="mt-3 text-sm text-[#D5CCB9]">
            Login to access your HEX-GUARD account.
          </p>
        </div>

        {/* Login card */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-7 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-9">

          <form onSubmit={handleLogin} className="space-y-6">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#A78BFA]">
                <Mail className="h-5 w-5 text-[#A78BFA]" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#D5CCB9]/50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-[#A78BFA]">
                <Lock className="h-5 w-5 text-[#A78BFA]" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-[#D5CCB9]/50"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#D5CCB9] hover:text-white"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A78BFA] px-6 py-4 font-bold text-[#102C26] transition duration-300 hover:bg-[#BDA9FF] hover:shadow-lg hover:shadow-[#A78BFA]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login to Account"}

              {!loading && <ArrowRight className="h-5 w-5" />}
            </button>

          </form>

          {/* Register link */}
          <div className="mt-7 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-[#D5CCB9]">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#A78BFA] hover:text-white"
              >
                Register here
              </Link>
            </p>
          </div>

        </div>

        <p className="mt-6 text-center text-xs text-[#D5CCB9]/60">
          HEX-GUARD — Your Digital Safety Companion
        </p>

      </div>
    </main>
  );
}
