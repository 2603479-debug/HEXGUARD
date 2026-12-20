import BackToDashboard from "../components/BackToDashboard";
import { AlertTriangle, LifeBuoy, Phone } from "lucide-react";

export default function SupportPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12060E] px-5 py-12 text-[#F8FAFC]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-25" />
        <div className="hg-float absolute -left-32 top-0 h-96 w-96 rounded-full bg-[#3D1028]/70 blur-[140px]" />
        <div className="hg-float-slow absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#F43F5E]/15 blur-[140px]" />
      </div>
      <div className="relative z-10 mx-auto max-w-3xl space-y-6">
        <BackToDashboard href="/login" label="Back to Login" showDashboardIcon={false} />
        <div className="rounded-3xl border border-[#FB923C]/20 bg-[#240B1A]/75 p-8 backdrop-blur-xl space-y-5">
          <div className="flex items-center gap-3">
            <LifeBuoy className="text-[#FBBF24]" size={28} />
            <h1 className="text-3xl font-black">Contact Support</h1>
          </div>
          <p className="text-sm leading-7 text-[#CBD5E1]">
            For account recovery, lawyer verification inquiries, or platform
            feedback, reach out to the HexGuard project administrators.
          </p>
          <div className="rounded-2xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-5 text-sm text-[#FECDD3]">
            <div className="mb-2 flex items-center gap-2 font-bold">
              <AlertTriangle size={18} />
              Emergency Assistance (Pakistan)
            </div>
            <p className="leading-6">
              If you are in immediate physical danger, call Police at{" "}
              <strong>15</strong>. For official cybercrime complaints, visit
              the{" "}
              <a
                href="https://complaint.nccia.gov.pk/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-white"
              >
                National Cyber Crime Investigation Agency (NCCIA) portal
              </a>
              .
            </p>
            <a
              href="tel:15"
              className="mt-3 inline-flex items-center gap-2 font-bold text-[#FBBF24] hover:underline"
            >
              <Phone size={15} /> Call 15
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
