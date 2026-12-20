import BackToDashboard from "../components/BackToDashboard";
import {
  AlertTriangle,
  LifeBuoy,
  Phone,
  Mail,
  Camera,
  UserRound,
  ExternalLink,
  ShieldCheck,
  GraduationCap,
  Lock,
} from "lucide-react";

export default function SupportPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12060E] px-5 py-12 text-[#F8FAFC]">

      {/* Animated Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="hg-dot-grid absolute inset-0 opacity-25" />

        <div className="hg-float absolute -left-32 top-0 h-96 w-96 rounded-full bg-[#3D1028]/70 blur-[140px]" />

        <div className="hg-float-slow absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#F43F5E]/15 blur-[140px]" />

        <div className="hg-scanline" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl space-y-6">

        <BackToDashboard
          href="/login"
          label="Back to Login"
          showDashboardIcon={false}
        />

        <section className="hg-scale-in space-y-6 rounded-3xl border border-[#FB923C]/25 bg-[#240B1A]/75 p-6 shadow-2xl backdrop-blur-xl sm:p-8">

          {/* Heading */}
          <div className="flex items-center gap-4">

            <div className="rounded-2xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3">
              <LifeBuoy
                className="text-[#FBBF24]"
                size={30}
              />
            </div>

            <div>
              <h1 className="text-3xl font-black">
                Contact Support
              </h1>

              <p className="mt-1 text-sm text-[#CBD5E1]/70">
                Get assistance with HEXGUARD.
              </p>
            </div>
          </div>

          <p className="text-sm leading-7 text-[#CBD5E1]">
            Need help with account recovery, technical
            problems, lawyer verification, or platform
            feedback? Contact the HEXGUARD project lead
            using the options below.
          </p>

          {/* Project Owner */}
          <div className="rounded-2xl border border-[#FB923C]/20 bg-gradient-to-br from-[#3D1028] to-[#12060E] p-5">

            <div className="flex items-center gap-4">

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#FBBF24]/30 bg-[#FBBF24]/10">

                <UserRound
                  className="text-[#FBBF24]"
                  size={32}
                />

              </div>

              <div>
                <h2 className="text-xl font-bold">
                  Hadi Shabbir
                </h2>

                <p className="mt-1 text-sm font-semibold text-[#FBBF24]">
                  HEXGUARD Project Lead
                </p>

                <div className="mt-2 flex items-center gap-2 text-xs text-[#CBD5E1]">

                  <GraduationCap size={15} />

                  Air University Islamabad
                </div>
              </div>

            </div>
          </div>

          {/* Contact Options */}
          <div className="grid gap-4 sm:grid-cols-2">

            {/* Email Support */}
            <a
              href="mailto:hadishabbir1914@gmail.com?subject=HEXGUARD%20Support"
              className="group block rounded-2xl border border-[#FB923C]/25 bg-[#FB923C]/5 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#FB923C]/70 hover:bg-[#FB923C]/10 hover:shadow-lg hover:shadow-[#FB923C]/10"
            >

              <div className="mb-4 flex items-center justify-between">

                <div className="rounded-xl bg-[#FB923C]/15 p-3">

                  <Mail
                    size={23}
                    className="text-[#FB923C]"
                  />

                </div>

                <ExternalLink
                  size={17}
                  className="text-[#CBD5E1]/40 group-hover:text-[#FB923C]"
                />

              </div>

              <h3 className="text-lg font-bold">
                Email Support
              </h3>

              <p className="mt-2 break-all text-xs text-[#CBD5E1]">
                hadishabbir1914@gmail.com
              </p>

              <p className="mt-3 text-sm font-semibold text-[#FBBF24]">
                Send an email →
              </p>

            </a>

            {/* Instagram Support */}
            <a
              href="https://www.instagram.com/hex_raiders/"
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-2xl border border-[#F43F5E]/25 bg-[#F43F5E]/5 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#F43F5E]/70 hover:bg-[#F43F5E]/10 hover:shadow-lg hover:shadow-[#F43F5E]/10"
            >

              <div className="mb-4 flex items-center justify-between">

                <div className="rounded-xl bg-[#F43F5E]/15 p-3">

                  <Camera
                    size={23}
                    className="text-[#F43F5E]"
                  />

                </div>

                <ExternalLink
                  size={17}
                  className="text-[#CBD5E1]/40 group-hover:text-[#F43F5E]"
                />

              </div>

              <h3 className="text-lg font-bold">
                Instagram
              </h3>

              <p className="mt-2 text-sm text-[#CBD5E1]">
                @hex_raiders
              </p>

              <p className="mt-3 text-sm font-semibold text-[#FDA4AF]">
                Visit Instagram →
              </p>

            </a>
          </div>

          {/* Supported Assistance */}
          <div className="rounded-2xl border border-white/10 bg-black/20 p-5">

            <div className="mb-3 flex items-center gap-2 font-bold text-[#FBBF24]">

              <ShieldCheck size={19} />

              How We Can Help
            </div>

            <ul className="space-y-2 text-sm text-[#CBD5E1]">

              <li>• Login and password recovery</li>

              <li>
                • Account and lawyer verification inquiries
              </li>

              <li>
                • Technical problems and error reporting
              </li>

              <li>
                • Platform feedback and suggestions
              </li>

            </ul>
          </div>

          {/* Privacy Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-[#FBBF24]/20 bg-[#FBBF24]/5 p-4">

            <Lock
              size={18}
              className="mt-0.5 shrink-0 text-[#FBBF24]"
            />

            <p className="text-xs leading-6 text-[#CBD5E1]">
              For your privacy, never send passwords,
              OTP codes, CNIC details, confidential case
              documents, or sensitive evidence through
              email or Instagram messages.
            </p>

          </div>

          {/* Emergency Assistance */}
          <div className="rounded-2xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-5 text-sm text-[#FECDD3]">

            <div className="mb-2 flex items-center gap-2 font-bold">

              <AlertTriangle size={18} />

              Emergency Assistance (Pakistan)
            </div>

            <p className="leading-6">
              HEXGUARD project support is not an emergency
              response service. If you are in immediate
              physical danger, call Police at{" "}
              <strong>15</strong>.
            </p>

            <p className="mt-3 leading-6">
              For official cybercrime complaints, visit the{" "}

              <a
                href="https://complaint.nccia.gov.pk/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white"
              >
                National Cyber Crime Investigation Agency
                (NCCIA) portal
              </a>

              .
            </p>

            <a
              href="tel:15"
              className="mt-3 inline-flex items-center gap-2 font-bold text-[#FBBF24] hover:underline"
            >

              <Phone size={15} />

              Call 15
            </a>

          </div>

          {/* Footer */}
          <div className="border-t border-white/10 pt-5 text-center">

            <p className="text-sm font-bold tracking-widest text-[#FBBF24]">
              HEXGUARD
            </p>

            <p className="mt-2 text-xs text-[#CBD5E1]/60">
              A Project by HΞX-RΛIDΞR
            </p>

            <p className="mt-1 text-xs text-[#CBD5E1]/50">
              Air University Islamabad
            </p>

          </div>

        </section>
      </div>
    </main>
  );
}