"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { createClient } from "../../lib/supabase";
import type { LoginRoleOption } from "../../lib/admin-types";
import { AuthBrandPanel, AuthFooter } from "../components/AuthBranding";

const ROLE_OPTIONS: Array<{
  id: LoginRoleOption;
  label: string;
  shortDesc: string;
  cta: string;
  icon: typeof UserRound;
  highlights: string[];
}> = [
  {
    id: "user",
    label: "User Login",
    shortDesc: "Cybersecurity tools, reporting & case tracking",
    cta: "Sign in as User",
    icon: UserRound,
    highlights: [
      "Report cybercrime & submit complaints",
      "Detect suspicious messages & analyze URLs",
      "Find legal assistance & track cases",
    ],
  },
  {
    id: "lawyer",
    label: "Lawyer Login",
    shortDesc: "Manage assigned cases & client consultations",
    cta: "Sign in as Lawyer",
    icon: Scale,
    highlights: [
      "Manage assigned cases & review evidence",
      "Handle consultations & private notes",
      "Update case progress securely",
    ],
  },
  {
    id: "admin",
    label: "Administrative Login",
    shortDesc: "Restricted platform operations & audit logs",
    cta: "Verify & Enter Admin Portal",
    icon: ShieldAlert,
    highlights: [
      "Manage users, lawyers & verification",
      "Investigate cases & triage reports",
      "Review analytics & immutable audit logs",
    ],
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [selectedRole, setSelectedRole] = useState<LoginRoleOption>("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Subtle desktop mouse-follow lighting
  const [glowPos, setGlowPos] = useState({ x: 50, y: 35 });

  useEffect(() => {
    const savedEmail = window.localStorage.getItem("hg_remember_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    setGlowPos({ x, y });
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setSuccess("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (signInError || !data.user) {
        // Generic error message to avoid revealing whether an account exists
        setError(
          "Unable to sign in with those credentials. Please verify your email, password, and email verification status."
        );
        return;
      }

      if (rememberMe) {
        window.localStorage.setItem("hg_remember_email", cleanEmail);
      } else {
        window.localStorage.removeItem("hg_remember_email");
      }

      // CRITICAL SECURITY STEP: Always verify actual role server-side!
      // Selecting a login role NEVER grants that role.
      const verifyRes = await fetch("/api/auth/verify-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedRole }),
      });

      const verifyJson = await verifyRes.json();

      if (!verifyRes.ok || !verifyJson.verified) {
        setError(
          verifyJson.error ||
            "Your account is not authorized for the selected portal."
        );
        return;
      }

      setSuccess("Identity verified! Redirecting to your portal...");
      router.push(verifyJson.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError(
        "Unable to complete authentication right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setSuccess("");

    const target = resetEmail.trim() || email.trim();
    if (!target) {
      setError("Please enter your email address to receive a reset link.");
      return;
    }

    setLoading(true);
    try {
      const origin =
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
      await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${origin}/login`,
      });
      // Always show a generic message so account existence isn't leaked
      setSuccess(
        "If an account exists for that email address, a password reset link has been sent. Please check your inbox."
      );
    } catch {
      setSuccess(
        "If an account exists for that email address, a password reset link has been sent. Please check your inbox."
      );
    } finally {
      setLoading(false);
    }
  }

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.id === selectedRole) ?? ROLE_OPTIONS[0];

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#12060E] text-[#F8FAFC]"
    >
      {/* Ambient Background, Particles, Grid & Mouse-Follow Lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-35" />
        <div
          className="hidden h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FB923C]/12 blur-[140px] transition-all duration-300 lg:block"
          style={{
            position: "absolute",
            left: `${glowPos.x}%`,
            top: `${glowPos.y}%`,
          }}
        />
        <div className="hg-float absolute -left-36 -top-24 h-[30rem] w-[30rem] rounded-full bg-[#3D1028]/80 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#F43F5E]/15 blur-[145px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#FBBF24]/12 blur-[130px]" />
        <div className="hg-scanline" />
      </div>

      {/* Main Split-Screen Container */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-5 py-10 lg:grid-cols-12 lg:px-8 lg:py-14">
        {/* Left Branding & Features */}
        <section className="lg:col-span-6">
          <AuthBrandPanel />
        </section>

        {/* Right Glassmorphism Login Card */}
        <section className="lg:col-span-6">
          <div className="hg-scale-in mx-auto max-w-xl rounded-3xl border border-[#FB923C]/25 bg-[#1E0916]/75 p-6 shadow-2xl shadow-black/55 backdrop-blur-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-[#F8FAFC]">
                  {forgotMode ? "Reset Password" : "Secure Sign In"}
                </h2>
                <p className="mt-1 text-xs text-[#CBD5E1]/75">
                  {forgotMode
                    ? "Recover access to your HexGuard account"
                    : "Choose your portal and authenticate securely"}
                </p>
              </div>
              <div className="rounded-xl border border-[#FBBF24]/30 bg-[#3D1028]/70 p-2.5 text-[#FBBF24]">
                {forgotMode ? <KeyRound size={20} /> : <ShieldCheck size={20} />}
              </div>
            </div>

            {!forgotMode ? (
              <>
                {/* 3 Dedicated Role Selector Cards */}
                <div
                  role="tablist"
                  aria-label="Login portal selection"
                  className="mb-5 grid grid-cols-3 gap-2.5"
                >
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedRole === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedRole(opt.id);
                          setError("");
                          setSuccess("");
                        }}
                        className={`group flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition duration-300 ${
                          active
                            ? opt.id === "admin"
                              ? "border-[#F43F5E]/70 bg-gradient-to-b from-[#F43F5E]/22 to-[#3D1028]/80 shadow-lg shadow-[#F43F5E]/15"
                              : opt.id === "lawyer"
                                ? "border-[#FBBF24]/70 bg-gradient-to-b from-[#FBBF24]/20 to-[#3D1028]/80 shadow-lg shadow-[#FBBF24]/15"
                                : "border-[#FB923C]/70 bg-gradient-to-b from-[#FB923C]/22 to-[#3D1028]/80 shadow-lg shadow-[#FB923C]/15"
                            : "border-white/10 bg-black/25 hover:border-white/25 hover:bg-white/5"
                        }`}
                      >
                        <Icon
                          size={20}
                          className={
                            active
                              ? opt.id === "admin"
                                ? "text-[#FDA4AF]"
                                : opt.id === "lawyer"
                                  ? "text-[#FBBF24]"
                                  : "text-[#FB923C]"
                              : "text-[#CBD5E1]/75 group-hover:text-white"
                          }
                        />
                        <span className="text-[11px] font-bold leading-tight text-[#F8FAFC]">
                          {opt.label.replace(" Login", "")}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Role Summary */}
                <div
                  key={activeRoleMeta.id}
                  className="hg-fade-in mb-6 rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs"
                >
                  <p className="font-semibold text-[#FBBF24]">
                    {activeRoleMeta.label}
                  </p>
                  <p className="mt-0.5 text-[#CBD5E1]/80">
                    {activeRoleMeta.shortDesc}
                  </p>
                  <ul className="mt-2.5 space-y-1 text-[11px] text-[#CBD5E1]/70">
                    {activeRoleMeta.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#FB923C]" />
                        {h}
                      </li>
                    ))}
                  </ul>
                  {selectedRole === "admin" && (
                    <p className="mt-2.5 rounded-lg border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-2.5 py-1.5 text-[11px] text-[#FECDD3]">
                      Server-side RBAC enforced. Public registration is disabled
                      for administrator accounts.
                    </p>
                  )}
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  {/* Email */}
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]"
                    >
                      Email Address
                    </label>
                    <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-4 transition focus-within:border-[#FB923C] focus-within:ring-2 focus-within:ring-[#FB923C]/25">
                      <Mail className="h-4 w-4 text-[#FB923C]" />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                        className="w-full bg-transparent px-3 py-3.5 text-sm text-[#F8FAFC] outline-none placeholder:text-[#CBD5E1]/40"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]"
                    >
                      Password
                    </label>
                    <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-4 transition focus-within:border-[#FB923C] focus-within:ring-2 focus-within:ring-[#FB923C]/25">
                      <Lock className="h-4 w-4 text-[#FB923C]" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        required
                        className="w-full bg-transparent px-3 py-3.5 text-sm text-[#F8FAFC] outline-none placeholder:text-[#CBD5E1]/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="text-[#CBD5E1]/75 transition hover:text-[#FBBF24]"
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Remember me & Forgot password */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#FB923C]"
                      />
                      Remember email
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                        setResetEmail(email);
                        setError("");
                        setSuccess("");
                      }}
                      className="font-semibold text-[#FBBF24] transition hover:text-[#FB923C]"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex gap-2.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/12 p-3.5 text-xs leading-5 text-[#FECDD3]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" />
                      <p>{error}</p>
                    </div>
                  )}

                  {success && (
                    <div
                      role="status"
                      className="flex gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-3.5 text-xs leading-5 text-emerald-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <p>{success}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className={`hg-btn hg-btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-sm font-extrabold shadow-xl disabled:cursor-not-allowed disabled:opacity-60 ${
                      selectedRole === "admin"
                        ? "bg-gradient-to-r from-[#F43F5E] via-[#FB923C] to-[#FBBF24] text-[#12060E] shadow-[#F43F5E]/25"
                        : "bg-gradient-to-r from-[#FB923C] to-[#FBBF24] text-[#12060E] shadow-[#FB923C]/25"
                    }`}
                  >
                    {loading ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Verifying identity...
                      </>
                    ) : (
                      <>
                        {activeRoleMeta.cta}
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-[#CBD5E1]">
                  {selectedRole === "admin" ? (
                    <p className="text-[#CBD5E1]/70">
                      Need administrator access? Contact an existing HexGuard
                      platform owner.
                    </p>
                  ) : (
                    <p>
                      New to HexGuard?{" "}
                      <Link
                        href="/register"
                        className="font-bold text-[#FBBF24] transition hover:text-[#FB923C]"
                      >
                        Create an account
                      </Link>
                    </p>
                  )}
                </div>
              </>
            ) : (
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <p className="text-xs leading-6 text-[#CBD5E1]/80">
                  Enter the email associated with your HexGuard account. We will
                  send a secure password reset link.
                </p>
                <div className="flex items-center rounded-xl border border-white/15 bg-black/35 px-4 focus-within:border-[#FB923C]">
                  <Mail className="h-4 w-4 text-[#FB923C]" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Enter your email address"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm text-white outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/12 p-3 text-xs text-[#FECDD3]">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-3 text-xs text-emerald-200">
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="hg-btn hg-btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-6 py-3.5 text-sm font-bold text-[#12060E] disabled:opacity-60"
                >
                  {loading ? "Sending..." : "Send Password Reset Link"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError("");
                    setSuccess("");
                  }}
                  className="w-full text-center text-xs font-semibold text-[#FBBF24] hover:text-white"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <AuthFooter />
    </div>
  );
}
