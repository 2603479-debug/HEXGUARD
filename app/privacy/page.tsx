import BackToDashboard from "../components/BackToDashboard";
import { ShieldCheck } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12060E] px-5 py-12 text-[#F8FAFC]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-25" />
        <div className="hg-float absolute -left-32 top-0 h-96 w-96 rounded-full bg-[#3D1028]/70 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#FB923C]/12 blur-[140px]" />
      </div>
      <div className="relative z-10 mx-auto max-w-3xl space-y-6">
        <BackToDashboard href="/login" label="Back to Login" showDashboardIcon={false} />
        <div className="rounded-3xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-8 backdrop-blur-xl">
          <div className="mb-5 flex items-center gap-3">
            <ShieldCheck className="text-[#FBBF24]" size={28} />
            <h1 className="text-3xl font-black">Privacy Policy</h1>
          </div>
          <div className="space-y-4 text-sm leading-7 text-[#CBD5E1]">
            <p>
              HexGuard minimizes collection of sensitive personal information.
              Do not enter passwords, OTPs, PINs, or full banking card numbers
              in cybercrime report descriptions or diagnostic tools.
            </p>
            <p>
              Client-side tools such as the Metadata Viewer process files locally
              in your browser and do not upload files to HexGuard servers.
            </p>
            <p>
              Reports, case assignments, and administrative actions are access-controlled
              using Supabase Authentication and Row Level Security policies.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
