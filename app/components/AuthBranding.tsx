"use client";

import Link from "next/link";
import {
  BookOpen,
  FileSearch,
  FileText,
  FolderOpen,
  Link as LinkIcon,
  MessageSquareWarning,
  Phone,
  Radio,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";

const REAL_FEATURES = [
  {
    title: "Cybercrime Reporting",
    desc: "Document incidents securely and preserve evidence details.",
    icon: FileText,
  },
  {
    title: "Guided Legal Assistant",
    desc: "Multilingual step-by-step cyber safety & reporting guidance.",
    icon: Scale,
  },
  {
    title: "Message Scam Detection",
    desc: "Spot suspicious SMS, WhatsApp, and email warning patterns.",
    icon: MessageSquareWarning,
  },
  {
    title: "URL Security Analysis",
    desc: "Inspect links for common phishing and spoofing indicators.",
    icon: LinkIcon,
  },
  {
    title: "Scam Call Awareness",
    desc: "Review suspicious call scripts and social-engineering signs.",
    icon: Phone,
  },
  {
    title: "Metadata & Evidence Analysis",
    desc: "Inspect hidden image/document metadata privately in-browser.",
    icon: FileSearch,
  },
  {
    title: "Cyber Law Library",
    desc: "Search PECA, PPC, Qanun-e-Shahadat & constitutional rights.",
    icon: BookOpen,
  },
  {
    title: "Threat Intelligence",
    desc: "Monitor actively exploited vulnerabilities from CISA KEV.",
    icon: Radio,
  },
  {
    title: "Lawyer Consultations",
    desc: "Explore admin-approved lawyer profiles and request meetings.",
    icon: Users,
  },
  {
    title: "Case Tracking & Management",
    desc: "Track report status, legal notes, and notifications live.",
    icon: FolderOpen,
  },
];

export function AuthBrandPanel() {
  return (
    <div className="relative flex flex-col justify-between space-y-8">
      <div className="hg-fade-up">
        {/* Animated Shield Logo */}
        <Link href="/" className="group mb-7 inline-flex items-center gap-4">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#FBBF24]/45 bg-gradient-to-br from-[#3D1028] via-[#2A0A1B] to-[#FB923C]/25 shadow-xl shadow-[#FB923C]/20 transition duration-500 group-hover:scale-105">
            <span className="hg-border-pulse absolute inset-0 rounded-2xl border border-[#FB923C]/40" />
            <ShieldCheck className="hg-icon-bob h-9 w-9 text-[#FBBF24]" />
          </div>
          <div>
            <span className="block text-3xl font-black tracking-[0.18em] text-[#F8FAFC]">
              HEX<span className="text-[#FB923C]">GUARD</span>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#FBBF24]/85">
              Cybersecurity & Legal Platform
            </span>
          </div>
        </Link>

        <h1 className="text-3xl font-black leading-tight text-[#F8FAFC] sm:text-5xl">
          Your Digital Shield.{" "}
          <span className="hg-gradient-text bg-gradient-to-r from-[#FB923C] via-[#FBBF24] to-[#F43F5E] bg-clip-text text-transparent">
            Your Legal Advantage.
          </span>
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-7 text-[#CBD5E1] sm:text-base">
          HexGuard is an integrated cybersecurity and legal assistance platform
          designed to help individuals identify digital threats, report
          cybercrime, understand their legal rights, and connect with qualified
          legal professionals.
        </p>

        <div className="mt-5 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#FB923C]/30 bg-[#3D1028]/60 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#FDE68A] backdrop-blur-xl">
          <span className="h-2 w-2 rounded-full bg-[#F43F5E] hg-border-pulse" />
          Detect Threats. Protect Yourself. Seek Justice.
        </div>
      </div>

      {/* Real Platform Feature Showcase */}
      <div className="hg-fade-up hg-delay-2 grid gap-3 sm:grid-cols-2">
        {REAL_FEATURES.map((feat, i) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className={`hg-card group flex items-start gap-3 rounded-2xl border border-white/10 bg-[#240B1A]/60 p-3.5 backdrop-blur-xl hover:border-[#FB923C]/45 hover:bg-[#3D1028]/55 hg-delay-${(i % 6) + 1}`}
            >
              <div className="shrink-0 rounded-xl border border-[#FB923C]/25 bg-[#FB923C]/10 p-2 text-[#FB923C] transition group-hover:scale-110 group-hover:border-[#FBBF24]/50 group-hover:text-[#FBBF24]">
                <Icon size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F8FAFC]">{feat.title}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#CBD5E1]/75">
                  {feat.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AuthFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#12060E]/80 px-5 py-6 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-[#CBD5E1]/75 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/about" className="transition hover:text-[#FB923C]">
            About HexGuard
          </Link>
          <Link href="/privacy" className="transition hover:text-[#FB923C]">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition hover:text-[#FB923C]">
            Terms of Service
          </Link>
          <Link href="/support" className="transition hover:text-[#FB923C]">
            Contact Support
          </Link>
          <Link href="/" className="transition hover:text-[#FBBF24]">
            Back to Homepage
          </Link>
        </div>
        <p className="text-center text-[#CBD5E1]/55">
          © {new Date().getFullYear()} HEXGUARD · A Project by HΞX-RΛIDΞR
        </p>
      </div>
    </footer>
  );
}
