
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  Loader2,
  User,
  Link as LinkIcon,
  MessageSquare,
  Phone,
  FileText,
  Scale,
} from "lucide-react";

import { createClient } from "../../lib/supabase";

export default function DashboardPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setEmail(data.user.email ?? "");
      setLoading(false);
    }

    checkUser();
  }, [router]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#040206] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#64E9F5]" />
        <p className="ml-3">Loading dashboard...</p>
      </main>
    );
  }

  const services = [
    {
      name: "URL Checker",
      description: "Check suspicious website links.",
      href: "/url-checker",
      icon: LinkIcon,
    },
    {
      name: "Message Detector",
      description: "Analyze suspicious messages.",
      href: "/message-detector",
      icon: MessageSquare,
    },
    {
      name: "Scam Call",
      description: "Review suspicious call information.",
      href: "/scam-call",
      icon: Phone,
    },
    {
      name: "Cybercrime Reports",
      description: "Prepare an incident report.",
      href: "/report",
      icon: FileText,
    },
    {
      name: "Legal Assistant",
      description: "Get guided cyber safety and legal reporting information.",
      href: "/legal-assistant",
      icon: Scale,
    },
  ];

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-10 w-10 text-[#64E9F5]" />
            <h1 className="text-2xl font-extrabold">
              HEX-GUARD
            </h1>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-[#64E9F5] px-5 py-3 font-semibold text-[#040206] transition hover:bg-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </header>

        <section className="mt-12">
          <div className="rounded-3xl border border-[#3B0F6A] bg-gradient-to-br from-[#3B0F6A]/40 to-white/[0.03] p-8 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <User className="h-8 w-8 text-[#64E9F5]" />
              <div>
                <h2 className="text-3xl font-bold">
                  Welcome to HEX-GUARD!
                </h2>
                <p className="mt-2 text-gray-300">
                  Your digital safety dashboard.
                </p>
              </div>
            </div>

            <p className="mt-6 text-sm text-[#64E9F5]">
              Logged in as: {email}
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="mb-6 text-2xl font-bold">
            Cyber Safety Services
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <Link
                  key={service.name}
                  href={service.href}
                  className="rounded-2xl border border-[#3B0F6A] bg-white/[0.04] p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#64E9F5]/60 hover:bg-[#3B0F6A]/20"
                >
                  <Icon className="mb-5 h-8 w-8 text-[#64E9F5]" />

                  <h3 className="font-bold">
                    {service.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    {service.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-sm text-gray-400">
          HEX-GUARD — Your Digital Safety Companion
        </footer>

      </div>
    </main>
  );
}
