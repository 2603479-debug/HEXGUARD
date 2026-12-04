
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Search,
  MessageSquareWarning,
  PhoneCall,
  Scale,
  Users,
  FileSearch,
  LockKeyhole,
  ArrowRight,
  ChevronRight,
  ShieldAlert,
  BookOpen,
  Bot,
} from "lucide-react";

const features = [
  {
    title: "URL Security Checker",
    description:
      "Check suspicious website links and identify potential online threats.",
    icon: Search,
    href: "/url-checker",
    label: "Check URLs",
  },
  {
    title: "Message Detector",
    description:
      "Analyze suspicious SMS, WhatsApp messages and emails for scam indicators.",
    icon: MessageSquareWarning,
    href: "/message-detector",
    label: "Analyze Messages",
  },
  {
    title: "Scam Call Checker",
    description:
      "Explore reported suspicious calls and share information about possible scams.",
    icon: PhoneCall,
    href: "/scam-call",
    label: "Check Scam Calls",
  },
  {
    title: "Cyberbullying Support",
    description:
      "Find guidance and resources for dealing with online harassment and abuse.",
    icon: ShieldAlert,
    href: "/cyberbullying",
    label: "Get Support",
  },
  {
    title: "Legal Assistant",
    description:
      "Explore general legal guidance and information about cybercrime issues.",
    icon: Scale,
    href: "/legal-assistant",
    label: "Explore Legal Help",
  },
  {
    title: "Find a Lawyer",
    description:
      "Explore lawyer profiles and request a consultation through the platform.",
    icon: Users,
    href: "/lawyers",
    label: "Find Lawyers",
  },
  {
    title: "Cyber Law Library",
    description:
      "Explore Pakistani cyber laws, PECA sections, digital evidence rules and legal provisions.",
    icon: BookOpen,
    href: "/cyber-laws",
    label: "Explore Cyber Laws",
  },
  {
    title: "Cyber Law Case Matcher",
    description:
      "Describe a cybercrime incident and discover potentially relevant Pakistani legal provisions.",
    icon: FileSearch,
    href: "/case-matcher",
    label: "Match Your Case",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#040206] text-white">
      {/* Background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-[450px] w-[450px] rounded-full bg-[#3B0F6A]/30 blur-[150px]" />
        <div className="absolute -right-40 top-60 h-[450px] w-[450px] rounded-full bg-[#64E9F5]/10 blur-[150px]" />
        <div className="absolute bottom-0 left-1/3 h-[350px] w-[350px] rounded-full bg-[#3B0F6A]/20 blur-[140px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/10 bg-[#040206]/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-[#64E9F5]/30 bg-white/5">
              <Image
                src="/shield-logo.avif"
                alt="HEXGUARD shield logo"
                fill
                priority
                className="object-contain p-1"
              />
            </div>

            <div>
              <h1 className="text-xl font-black tracking-[0.16em]">
                HEX<span className="text-[#64E9F5]">GUARD</span>
              </h1>
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                CYBER SECURITY & LEGAL SUPPORT
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-7 text-sm text-white/65 md:flex">
            <Link href="/" className="transition hover:text-[#64E9F5]">
              Home
            </Link>

            <Link
              href="/url-checker"
              className="transition hover:text-[#64E9F5]"
            >
              Security Tools
            </Link>

            <Link
              href="/legal-assistant"
              className="transition hover:text-[#64E9F5]"
            >
              Legal Help
            </Link>

            <Link
              href="/cyber-laws"
              className="transition hover:text-[#64E9F5]"
            >
              Cyber Laws
            </Link>

            <Link
              href="/case-matcher"
              className="transition hover:text-[#64E9F5]"
            >
              Case Matcher
            </Link>

            <Link
              href="/lawyers"
              className="transition hover:text-[#64E9F5]"
            >
              Lawyers
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-[#64E9F5]/50 hover:text-[#64E9F5]"
            >
              Login
            </Link>

            <Link
              href="/register"
              className="hidden rounded-xl bg-[#64E9F5] px-4 py-2 text-sm font-bold text-[#040206] transition hover:bg-white sm:block"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero section */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#64E9F5]/25 bg-[#64E9F5]/10 px-4 py-2 text-xs font-medium tracking-wide text-[#64E9F5]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#64E9F5]" />
            YOUR DIGITAL SAFETY COMPANION
          </div>

          <h2 className="max-w-3xl text-5xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
            Stay Safe in a{" "}
            <span className="bg-gradient-to-r from-[#64E9F5] to-purple-400 bg-clip-text text-transparent">
              Digital World.
            </span>
          </h2>

          <p className="mt-7 max-w-xl text-base leading-8 text-white/55 sm:text-lg">
            HEXGUARD brings cybersecurity awareness, online threat checking
            and legal assistance together in one platform. Understand digital
            risks and find guidance when you need it.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/url-checker"
              className="inline-flex items-center gap-3 rounded-xl bg-[#64E9F5] px-6 py-4 font-bold text-[#040206] shadow-lg shadow-[#64E9F5]/10 transition hover:-translate-y-1 hover:bg-white"
            >
              Explore Security Tools
              <ArrowRight size={19} />
            </Link>

            <Link
              href="/legal-assistant"
              className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-4 font-semibold text-white transition hover:border-[#64E9F5]/50 hover:bg-white/10"
            >
              Legal Assistance
              <Scale size={18} />
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap gap-8 border-t border-white/10 pt-7">
            <div>
              <p className="text-2xl font-bold text-[#64E9F5]">01</p>
              <p className="mt-1 text-xs text-white/45">Cyber Protection</p>
            </div>

            <div>
              <p className="text-2xl font-bold text-[#64E9F5]">02</p>
              <p className="mt-1 text-xs text-white/45">Threat Awareness</p>
            </div>

            <div>
              <p className="text-2xl font-bold text-[#64E9F5]">03</p>
              <p className="mt-1 text-xs text-white/45">Legal Guidance</p>
            </div>
          </div>
        </div>

        {/* Hero visual */}
        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute inset-5 rounded-full bg-[#3B0F6A]/40 blur-[90px]" />

          <div className="relative rounded-[2rem] border border-[#64E9F5]/20 bg-gradient-to-br from-[#3B0F6A]/40 to-white/[0.03] p-8 shadow-2xl shadow-purple-950/40 backdrop-blur-xl sm:p-12">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-[0.2em] text-[#64E9F5]">
                HEXGUARD SECURITY
              </span>

              <span className="flex items-center gap-2 text-xs text-white/50">
                <span className="h-2 w-2 rounded-full bg-[#64E9F5]" />
                DIGITAL SAFETY
              </span>
            </div>

            <div className="relative mx-auto my-12 flex h-56 w-56 items-center justify-center">
              <div className="absolute inset-0 rounded-full border border-[#64E9F5]/15" />
              <div className="absolute inset-5 rounded-full border border-[#64E9F5]/20" />
              <div className="absolute inset-10 rounded-full border border-purple-400/30" />
              <div className="absolute inset-0 rounded-full bg-[#64E9F5]/5 blur-2xl" />

              <div className="relative flex h-32 w-32 items-center justify-center rounded-[2rem] border border-[#64E9F5]/40 bg-[#040206]/80 shadow-[0_0_60px_rgba(100,233,245,0.16)]">
                <ShieldCheck
                  size={76}
                  strokeWidth={1.3}
                  className="text-[#64E9F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <LockKeyhole
                  className="mb-3 text-[#64E9F5]"
                  size={22}
                />
                <p className="text-sm font-semibold">Cyber Security</p>
                <p className="mt-1 text-xs text-white/40">
                  Digital awareness
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <Scale className="mb-3 text-[#64E9F5]" size={22} />
                <p className="text-sm font-semibold">Legal Support</p>
                <p className="mt-1 text-xs text-white/40">
                  Access to guidance
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-white/35">
              <ShieldCheck size={15} className="text-[#64E9F5]" />
              Awareness is your first line of defence.
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 border-t border-white/10 bg-white/[0.015] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.3em] text-[#64E9F5]">
              WHAT HEXGUARD OFFERS
            </p>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              Your Digital Safety Toolkit
            </h2>

            <p className="mt-4 leading-7 text-white/50">
              Explore tools and support designed to help users understand
              cyber threats and access general legal guidance.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <Link
                  key={feature.title}
                  href={feature.href}
                  className="group rounded-2xl border border-white/10 bg-white/[0.035] p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#64E9F5]/40 hover:bg-[#3B0F6A]/20"
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[#64E9F5]/20 bg-[#64E9F5]/10 text-[#64E9F5] transition group-hover:bg-[#64E9F5] group-hover:text-[#040206]">
                    <Icon size={23} />
                  </div>

                  <h3 className="text-lg font-bold">{feature.title}</h3>

                  <p className="mt-3 min-h-[72px] text-sm leading-6 text-white/50">
                    {feature.description}
                  </p>

                  <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#64E9F5]">
                    {feature.label}
                    <ChevronRight
                      size={17}
                      className="transition group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Assistant banner */}
      <section className="relative z-10 px-5 py-20 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 rounded-3xl border border-[#64E9F5]/20 bg-gradient-to-r from-[#3B0F6A]/40 to-[#0c2530]/40 p-8 backdrop-blur-xl sm:p-12 lg:flex-row">
          <div className="flex items-start gap-5">
            <div className="rounded-2xl border border-[#64E9F5]/30 bg-[#64E9F5]/10 p-4 text-[#64E9F5]">
              <Bot size={35} />
            </div>

            <div>
              <h2 className="text-2xl font-bold">
                Need help understanding a cyber issue?
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-white/55">
                Explore the HEXGUARD assistant for general cybersecurity
                information and legal guidance.
              </p>
            </div>
          </div>

          <Link
            href="/legal-assistant"
            className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-[#64E9F5] px-6 py-4 font-bold text-[#040206] transition hover:bg-white"
          >
            Open Assistant
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-black tracking-[0.15em]">
              HEX<span className="text-[#64E9F5]">GUARD</span>
            </p>

            <p className="mt-1 text-xs text-white/35">
              Cybersecurity Awareness & Legal Assistance Platform
            </p>
          </div>

          <p className="text-xs text-white/35">
            © 2026 HEXGUARD. University project prototype.
          </p>

          <Link
            href="/login"
            className="text-sm text-white/50 transition hover:text-[#64E9F5]"
          >
            Account Login
          </Link>
        </div>
      </footer>
    </main>
  );
}
