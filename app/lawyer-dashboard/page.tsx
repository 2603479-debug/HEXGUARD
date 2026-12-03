
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Scale,
  ShieldCheck,
  FileText,
  CalendarDays,
  LogOut,
  UserRound,
  Clock,
} from "lucide-react";
import { createClient } from "../../lib/supabase";

export default function LawyerDashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [lawyer, setLawyer] = useState<any>(null);

  useEffect(() => {
    async function loadDashboard() {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email ?? "");

      const { data, error: lawyerError } = await supabase
        .from("lawyers")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (lawyerError) {
        console.error("Lawyer profile error:", lawyerError.message);
      } else {
        setLawyer(data);
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#040206] text-[#64E9F5] flex items-center justify-center">
        Loading lawyer dashboard...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#040206] text-white px-6 py-10">
      <div className="max-w-6xl mx-auto">

        <header className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-[#3B0F6A]/40 border border-[#64E9F5]/20">
              <Scale className="text-[#64E9F5]" size={30} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">HEX-GUARD</h1>
              <p className="text-gray-400 text-sm">Lawyer Dashboard</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 border border-red-400/30 bg-red-500/10 px-4 py-2 rounded-xl text-red-300"
          >
            <LogOut size={17} />
            Logout
          </button>
        </header>

        <section className="mb-8">
          <p className="text-[#64E9F5] text-sm mb-2">LAWYER PORTAL</p>
          <h2 className="text-3xl font-bold mb-2">
            Welcome to your dashboard
          </h2>
          <p className="text-gray-400">{email}</p>
        </section>

        <section className="grid md:grid-cols-2 gap-5 mb-8">

          <div className="bg-white/[0.04] border border-[#3B0F6A] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className="text-[#64E9F5]" size={26} />
              <h3 className="text-xl font-semibold">Verification Status</h3>
            </div>

            <p className="text-2xl font-bold text-yellow-300">
              {lawyer?.verification_status ?? "Not Registered"}
            </p>

            <p className="text-sm text-gray-400 mt-3">
              Your professional credentials must be reviewed by HEX-GUARD
              administration before your profile can be publicly listed.
            </p>
          </div>

          <div className="bg-white/[0.04] border border-[#3B0F6A] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <UserRound className="text-[#64E9F5]" size={26} />
              <h3 className="text-xl font-semibold">Profile</h3>
            </div>

            <p className="text-gray-300">
              {lawyer?.full_name ?? "No professional profile submitted"}
            </p>

            <p className="text-sm text-gray-400 mt-2">
              {lawyer?.specialization ?? "Specialization not added"}
            </p>

            <p className="text-sm text-gray-400">
              {lawyer?.city ?? "City not added"}
            </p>
          </div>

        </section>

        <section className="grid md:grid-cols-3 gap-5">

          <Link
            href="/lawyer-dashboard/profile"
            className="bg-[#3B0F6A]/20 border border-[#64E9F5]/20 rounded-2xl p-6 hover:bg-[#3B0F6A]/40 transition"
          >
            <FileText className="text-[#64E9F5] mb-4" size={28} />
            <h3 className="font-semibold text-lg">Professional Profile</h3>
            <p className="text-gray-400 text-sm mt-2">
              Submit or update your professional information.
            </p>
          </Link>

          <div className="bg-[#3B0F6A]/20 border border-[#64E9F5]/20 rounded-2xl p-6">
            <CalendarDays className="text-[#64E9F5] mb-4" size={28} />
            <h3 className="font-semibold text-lg">Appointments</h3>
            <p className="text-gray-400 text-sm mt-2">
              Appointment management will be connected next.
            </p>
          </div>

          <div className="bg-[#3B0F6A]/20 border border-[#64E9F5]/20 rounded-2xl p-6">
            <Clock className="text-[#64E9F5] mb-4" size={28} />
            <h3 className="font-semibold text-lg">Account Status</h3>
            <p className="text-gray-400 text-sm mt-2">
              {lawyer ? "Profile submitted" : "Registration required"}
            </p>
          </div>

        </section>

        <footer className="mt-12 text-center text-gray-500 text-sm">
          HEX-GUARD — Cybersecurity and Legal Assistance Platform
        </footer>

      </div>
    </main>
  );
}
