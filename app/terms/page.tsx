import BackToDashboard from "../components/BackToDashboard";
import { Scale } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12060E] px-5 py-12 text-[#F8FAFC]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-25" />
        <div className="hg-float absolute -left-32 top-0 h-96 w-96 rounded-full bg-[#3D1028]/70 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#FBBF24]/12 blur-[140px]" />
      </div>
      <div className="relative z-10 mx-auto max-w-3xl space-y-6">
        <BackToDashboard href="/login" label="Back to Login" showDashboardIcon={false} />
        <div className="rounded-3xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-8 backdrop-blur-xl">
          <div className="mb-5 flex items-center gap-3">
            <Scale className="text-[#FB923C]" size={28} />
            <h1 className="text-3xl font-black">Terms of Service</h1>
          </div>
          <div className="space-y-4 text-sm leading-7 text-[#CBD5E1]">
            <p>
              HexGuard provides cybersecurity awareness tools, educational legal
              information, and complaint organization utilities. Information on
              HexGuard does not constitute formal legal advice or replace
              official complaints filed with law enforcement agencies.
            </p>
            <p>
              Users agree to submit truthful information and not misuse the
              platform for harassment, unverified public accusations, or
              unauthorized access attempts.
            </p>
            <p>
              Lawyer accounts require credential verification by an authorized
              HexGuard administrator before accessing lawyer privileges.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
