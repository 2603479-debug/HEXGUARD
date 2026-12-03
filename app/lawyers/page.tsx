
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Loader2,
  UserRound,
} from "lucide-react";
import { createClient } from "../../lib/supabase";

type Lawyer = {
  id: string;
  full_name: string;
  specialization: string | null;
  city: string | null;
  experience_years: number | null;
  education: string | null;
  introduction: string | null;
};

export default function LawyersPage() {
  const supabase = createClient();

  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("All Cities");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLawyers() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("lawyers")
        .select(
          "id, full_name, specialization, city, experience_years, education, introduction"
        )
        .eq("verification_status", "approved")
        .order("full_name", { ascending: true });

      if (error) {
        setError(error.message);
        setLawyers([]);
      } else {
        setLawyers((data ?? []) as Lawyer[]);
      }

      setLoading(false);
    }

    loadLawyers();
  }, []);

  const cities = useMemo(() => {
    const availableCities = lawyers
      .map((lawyer) => lawyer.city?.trim())
      .filter((value): value is string => Boolean(value));

    return ["All Cities", ...Array.from(new Set(availableCities)).sort()];
  }, [lawyers]);

  const filteredLawyers = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return lawyers.filter((lawyer) => {
      const matchesCity =
        city === "All Cities" || lawyer.city === city;

      const searchableText = [
        lawyer.full_name,
        lawyer.specialization,
        lawyer.city,
        lawyer.education,
        lawyer.introduction,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesCity && searchableText.includes(searchText);
    });
  }, [lawyers, search, city]);

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-12 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <Link
            href="/dashboard"
            className="mb-6 inline-flex items-center gap-2 text-sm text-[#64E9F5] hover:underline"
          >
            <ArrowRight className="rotate-180" size={16} />
            Back to Dashboard
          </Link>

          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl border border-[#64E9F5]/30 bg-[#64E9F5]/10 p-3">
              <ShieldCheck className="text-[#64E9F5]" size={27} />
            </div>

            <div>
              <p className="text-sm font-semibold tracking-widest text-[#64E9F5]">
                HEX-GUARD
              </p>
              <p className="text-xs text-gray-400">
                Cyber Legal Assistance
              </p>
            </div>
          </div>

          <h1 className="text-4xl font-bold md:text-5xl">
            Find a <span className="text-[#64E9F5]">Lawyer</span>
          </h1>

          <p className="mt-4 max-w-2xl text-gray-400">
            Explore lawyer profiles available on HEX-GUARD. Only profiles
            approved by our administrator are displayed here.
          </p>
        </div>

        <div className="mb-8 grid gap-4 rounded-2xl border border-[#3B0F6A]/70 bg-[#3B0F6A]/15 p-5 backdrop-blur-xl md:grid-cols-[1fr_230px]">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#64E9F5]"
              size={19}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, specialization or keyword..."
              className="w-full rounded-xl border border-white/10 bg-[#040206]/80 py-3 pl-12 pr-4 text-white outline-none transition focus:border-[#64E9F5]"
            />
          </div>

          <select
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#040206] px-4 py-3 text-white outline-none focus:border-[#64E9F5]"
          >
            {cities.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Approved Lawyer Profiles</h2>
          <span className="text-sm text-gray-400">
            {lawyers.length} approved
          </span>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-3 py-20 text-[#64E9F5]">
            <Loader2 className="animate-spin" size={24} />
            Loading lawyer profiles...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">
            <p className="font-semibold">Could not load lawyer profiles.</p>
            <p className="mt-2 text-sm">{error}</p>
            <p className="mt-2 text-sm">
              Check your Supabase connection and the lawyers table policies.
            </p>
          </div>
        )}

        {!loading && !error && filteredLawyers.length === 0 && (
          <div className="rounded-2xl border border-[#3B0F6A]/60 bg-[#3B0F6A]/10 px-6 py-16 text-center">
            <UserRound
              className="mx-auto mb-4 text-[#64E9F5]"
              size={42}
            />
            <h3 className="text-xl font-semibold">
              No approved lawyers found
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              {lawyers.length === 0
                ? "There are currently no approved lawyer profiles."
                : "Try changing your search or city filter."}
            </p>
          </div>
        )}

        {!loading && !error && filteredLawyers.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredLawyers.map((lawyer) => (
              <article
                key={lawyer.id}
                className="rounded-2xl border border-[#3B0F6A]/70 bg-gradient-to-br from-[#3B0F6A]/25 to-[#040206] p-6 shadow-lg shadow-[#3B0F6A]/10 backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#64E9F5]/60"
              >
                <div className="mb-5 flex items-start justify-between">
                  <div className="rounded-xl border border-[#64E9F5]/20 bg-[#64E9F5]/10 p-3">
                    <UserRound className="text-[#64E9F5]" size={27} />
                  </div>

                  <span className="flex items-center gap-1 rounded-full border border-[#64E9F5]/20 bg-[#64E9F5]/10 px-3 py-1 text-xs text-[#64E9F5]">
                    <ShieldCheck size={13} />
                    Approved
                  </span>
                </div>

                <h3 className="text-xl font-bold">
                  {lawyer.full_name}
                </h3>

                <p className="mt-1 text-sm text-[#64E9F5]">
                  {lawyer.specialization || "Specialization not provided"}
                </p>

                <div className="mt-5 space-y-3 text-sm text-gray-300">
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="text-[#64E9F5]" />
                    {lawyer.city || "City not provided"}
                  </p>

                  <p className="flex items-center gap-2">
                    <BriefcaseBusiness
                      size={16}
                      className="text-[#64E9F5]"
                    />
                    {lawyer.experience_years !== null
                      ? `${lawyer.experience_years} years of experience`
                      : "Experience not provided"}
                  </p>

                  <p className="flex items-center gap-2">
                    <GraduationCap
                      size={16}
                      className="text-[#64E9F5]"
                    />
                    {lawyer.education || "Education not provided"}
                  </p>
                </div>

                {lawyer.introduction && (
                  <p className="mt-5 line-clamp-3 text-sm leading-6 text-gray-400">
                    {lawyer.introduction}
                  </p>
                )}

                <Link
                  href={`/lawyers/${lawyer.id}`}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#64E9F5] px-4 py-3 font-semibold text-[#040206] transition hover:bg-white"
                >
                  View Profile
                  <ArrowRight size={17} />
                </Link>
              </article>
            ))}
          </div>
        )}

        <p className="mt-12 text-center text-xs leading-6 text-gray-500">
          HEX-GUARD displays profiles approved by its administrator.
          Approval on this platform should not be treated as a substitute
          for independently checking a lawyer's current Bar Council
          registration and credentials.
        </p>
      </div>
    </main>
  );
}
