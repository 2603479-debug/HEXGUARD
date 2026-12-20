
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ShieldCheck,
  Target,
  Eye,
  Users,
  Code2,
  LockKeyhole,
  Scale,
  FileSearch,
  ArrowLeft,
  Mail,
  Crown,
} from "lucide-react";

const team = [
  {
    name: "Hadi Shabbir",
    role: "Founder, Creator & Team Leader",
    initials: "HS",
    description:
      "Leading the vision, development and direction of HEX-GUARD.",
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "URL Security Checker",
    description:
      "Helps users examine suspicious URLs and identify potentially unsafe links.",
  },
  {
    icon: FileSearch,
    title: "Cybercrime Reporting",
    description:
      "Provides a structured way to organize cybercrime complaints and reporting information.",
  },
  {
    icon: Scale,
    title: "Cyber Law Library",
    description:
      "Makes Pakistani cyber laws and legal information easier to explore.",
  },
  {
    icon: LockKeyhole,
    title: "Cyber Law Case Matcher",
    description:
      "Provides preliminary legal information based on the type of reported incident.",
  },
];

const technologies = [
  "Next.js",
  "TypeScript",
  "React",
  "Tailwind CSS",
  "Supabase",
  "Lucide Icons",
];

export default function AboutPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12060E] text-white">

      {/* Cosmic Wine & Sunset Gold Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -top-40 left-1/4 h-[28rem] w-[28rem] rounded-full bg-[#FB923C]/18 blur-[140px]" />
        <div className="hg-float-slow absolute top-[45%] -right-40 h-[28rem] w-[28rem] rounded-full bg-[#F43F5E]/16 blur-[140px]" />
        <div className="hg-float-fast absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#9D174D]/22 blur-[125px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12">

        {/* Navigation */}
        <div className="hg-fade-down mb-12 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <BackToDashboard
              href="/dashboard"
              label="Back to Dashboard"
              borderColor="rgba(251, 146, 60, 0.35)"
              bgColor="rgba(251, 146, 60, 0.12)"
              textColor="#FDBA74"
            />
            <BackToDashboard
              href="/"
              label="Back to Home"
              borderColor="rgba(244, 63, 94, 0.3)"
              bgColor="rgba(244, 63, 94, 0.08)"
              textColor="#FDA4AF"
              showDashboardIcon={false}
            />
          </div>

          <div className="flex items-center gap-2">
            <ShieldCheck className="text-[#FB923C]" size={25} />
            <span className="font-bold tracking-wider">
              HEX<span className="text-[#FB923C]">-GUARD</span>
            </span>
          </div>
        </div>

        {/* Hero Section */}
        <section className="hg-fade-up py-16 text-center sm:py-24">
          <div className="hg-icon-bob mb-6 inline-flex items-center gap-2 rounded-full border border-[#FB923C]/35 bg-[#FB923C]/12 px-5 py-2 text-sm text-[#FDBA74]">
            <ShieldCheck size={16} />
            A Project by HΞX-RΛIDΞR
          </div>

          <h1 className="text-5xl font-black tracking-tight sm:text-7xl">
            ABOUT{" "}
            <span className="hg-gradient-text bg-gradient-to-r from-[#FB923C] via-[#F43F5E] to-[#FBBF24] bg-clip-text text-transparent">
              HEX-GUARD
            </span>
          </h1>

          <p className="mt-6 text-2xl font-bold tracking-wider text-[#FB923C] sm:text-3xl">
            HΞX-RΛIDΞR
          </p>

          <p className="mx-auto mt-7 max-w-3xl text-lg leading-8 text-orange-100/70">
            Empowering people with cybersecurity awareness, digital
            safety tools and accessible cyber law information.
          </p>

          <div className="mx-auto mt-10 h-1 w-28 rounded-full bg-gradient-to-r from-[#F43F5E] via-[#FB923C] to-[#FBBF24]" />
        </section>

        {/* Who We Are and Vision */}
        <section className="grid gap-8 lg:grid-cols-2">

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur-xl sm:p-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#881337]/40 text-[#FB923C]">
              <Target size={28} />
            </div>

            <h2 className="mb-4 text-2xl font-bold">Who We Are</h2>

            <p className="leading-8 text-gray-400">
              HEX-GUARD is a cybersecurity and legal assistance platform
              developed by HΞX-RΛIDΞR. It is designed to help individuals
              understand digital threats, organize cybercrime complaints
              and explore relevant legal information.
            </p>

            <p className="mt-4 leading-8 text-gray-400">
              Our goal is to make cybersecurity awareness and access
              to preliminary legal information easier through one platform.
            </p>
          </div>

          <div className="rounded-3xl border border-[#FB923C]/20 bg-gradient-to-br from-[#881337]/30 to-[#12060E]/80 p-8 backdrop-blur-xl sm:p-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FB923C]/10 text-[#FB923C]">
              <Eye size={28} />
            </div>

            <h2 className="mb-4 text-2xl font-bold">Our Vision</h2>

            <p className="leading-8 text-gray-400">
              We aim to contribute to a safer digital environment where
              individuals can recognize cyber threats, understand their
              options and take informed steps when facing online incidents.
            </p>

            <p className="mt-4 leading-8 text-gray-400">
              We believe digital safety should be understandable and
              accessible to everyone.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="my-20 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Our <span className="text-[#FB923C]">Mission</span>
          </h2>

          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-gray-400">
            To combine cybersecurity awareness, complaint management
            and accessible cyber law information to help users make
            safer and more informed decisions online.
          </p>
        </section>

        {/* Platform Features */}
        <section className="my-20">
          <div className="mb-10 text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-[#FB923C]">
              What We Offer
            </p>

            <h2 className="text-3xl font-bold sm:text-4xl">
              Our Platform Features
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl transition duration-300 hover:-translate-y-2 hover:border-[#FB923C]/40 hover:bg-[#881337]/20"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#881337]/40 text-[#FB923C]">
                    <Icon size={24} />
                  </div>

                  <h3 className="mb-3 font-bold">{feature.title}</h3>

                  <p className="text-sm leading-7 text-gray-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Our Team */}
        <section className="my-24">
          <div className="mb-12 text-center">
            <div className="mb-4 inline-flex items-center gap-2 text-[#FB923C]">
              <Users size={20} />
              <span className="text-sm font-semibold uppercase tracking-[0.25em]">
                The People Behind HEX-GUARD
              </span>
            </div>

            <h2 className="text-3xl font-bold sm:text-5xl">
              Meet Our <span className="text-[#FB923C]">Team</span>
            </h2>

            <p className="mt-5 text-lg font-bold tracking-wider text-[#FB923C]">
              HΞX-RΛIDΞR
            </p>
          </div>

          <div className="mx-auto max-w-md">
            {team.map((member) => (
              <div
                key={member.name}
                className="rounded-3xl border border-[#FB923C]/30 bg-white/[0.04] p-8 text-center shadow-2xl shadow-[#881337]/20 backdrop-blur-xl transition duration-300 hover:-translate-y-2"
              >
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#FB923C]/50 bg-gradient-to-br from-[#881337] to-[#12060E] text-3xl font-black text-[#FB923C]">
                  {member.initials}
                </div>

                <div className="mb-3 flex items-center justify-center gap-2 text-[#FB923C]">
                  <Crown size={18} />
                  <span className="text-xs font-bold uppercase tracking-widest">
                    Founder & Creator
                  </span>
                </div>

                <h3 className="text-2xl font-bold">{member.name}</h3>

                <p className="mt-2 text-sm font-semibold text-[#FB923C]">
                  {member.role}
                </p>

                <p className="mt-4 text-sm leading-7 text-gray-400">
                  {member.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Technologies */}
        <section className="my-20 rounded-3xl border border-[#FB923C]/20 bg-gradient-to-br from-[#881337]/20 to-white/[0.02] p-8 text-center sm:p-12">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FB923C]/10 text-[#FB923C]">
            <Code2 size={28} />
          </div>

          <h2 className="text-3xl font-bold">
            Technologies <span className="text-[#FB923C]">We Use</span>
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-gray-400">
            HEX-GUARD uses modern web technologies to provide a
            responsive and user-friendly experience.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-[#FB923C]/20 bg-black/30 px-5 py-3 text-sm font-medium text-gray-200 transition hover:border-[#FB923C]/60 hover:text-[#FB923C]"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Contact Us */}
        <section id="contact" className="my-20">
          <div className="rounded-3xl border border-[#FB923C]/20 bg-gradient-to-br from-[#881337]/30 to-[#12060E]/90 p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12">

            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FB923C]/10 text-[#FB923C]">
              <Mail size={28} />
            </div>

            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-[#FB923C]">
              Get In Touch
            </p>

            <h2 className="text-3xl font-bold sm:text-4xl">
              Contact <span className="text-[#FB923C]">Us</span>
            </h2>

            <p className="mx-auto mt-5 max-w-xl leading-7 text-gray-400">
              Have questions, suggestions or feedback about HEX-GUARD?
              Connect with us through our social platforms or email.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-5 sm:flex-row">

              {/* Instagram */}
              <a
                href="https://www.instagram.com/hex_raiders/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full max-w-xs items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-6 py-4 transition hover:border-[#FB923C]/50 hover:bg-[#881337]/40"
              >
                <span className="text-2xl font-bold text-[#FB923C]">@</span>
                <span>Instagram</span>
              </a>

              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/in/hadi-shabbir-7723b8284"
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full max-w-xs items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-6 py-4 transition hover:border-[#FB923C]/50 hover:bg-[#881337]/40"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded bg-[#FB923C] text-sm font-bold text-black">
                  in
                </span>
                <span>LinkedIn</span>
              </a>

              {/* Email */}
              <a
                href="mailto:hadishabbir1914@gmail.com"
                className="flex w-full max-w-xs items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-6 py-4 transition hover:border-[#FB923C]/50 hover:bg-[#881337]/40"
              >
                <Mail size={22} className="text-[#FB923C]" />
                <span>Email Us</span>
              </a>

            </div>

            <p className="mt-8 text-sm text-gray-500">
              Instagram: @hex_raiders
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Email: hadishabbir1914@gmail.com
            </p>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="mb-16 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
          <h3 className="mb-3 font-bold text-[#FB923C]">
            Important Notice
          </h3>

          <p className="text-sm leading-7 text-gray-400">
            HEX-GUARD provides cybersecurity awareness and preliminary
            legal information. It does not replace professional legal
            advice or guarantee that a reported URL, incident or legal
            assessment is accurate. Users should verify important
            information with qualified professionals and official sources.
          </p>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10 py-8">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">

            <div className="text-center sm:text-left">
              <p className="font-bold tracking-wider">
                HΞX-RΛIDΞR
              </p>

              <p className="mt-1 text-xs text-gray-500">
                A project by HΞX-RΛIDΞR
              </p>
            </div>

            <p className="text-center text-sm text-gray-500">
              © 2026 HEX-GUARD. All rights reserved.
            </p>

            <Link
              href="/"
              className="text-sm text-gray-400 transition hover:text-[#FB923C]"
            >
              Return to Home
            </Link>
          </div>
        </footer>

      </div>
    </main>
  );
}
