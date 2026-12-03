
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../lib/supabase";
import {
  ArrowLeft,
  Save,
  Scale,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type LawyerProfile = {
  id: string;
  user_id: string | null;
  full_name: string;
  specialization: string | null;
  city: string | null;
  bar_council: string | null;
  bar_registration_number: string | null;
  education: string | null;
  experience_years: number | null;
  introduction: string | null;
  verification_status: string | null;
};

export default function LawyerProfilePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [userId, setUserId] = useState("");
  const [profile, setProfile] = useState<LawyerProfile | null>(null);

  const [fullName, setFullName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [city, setCity] = useState("");
  const [barCouncil, setBarCouncil] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [education, setEducation] = useState("");
  const [experience, setExperience] = useState("");
  const [introduction, setIntroduction] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);

      const { data, error } = await supabase
        .from("lawyers")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        setMessage("Could not load your profile: " + error.message);
        setLoading(false);
        return;
      }

      if (data) {
        const lawyer = data as LawyerProfile;

        setProfile(lawyer);
        setFullName(lawyer.full_name || "");
        setSpecialization(lawyer.specialization || "");
        setCity(lawyer.city || "");
        setBarCouncil(lawyer.bar_council || "");
        setRegistrationNumber(lawyer.bar_registration_number || "");
        setEducation(lawyer.education || "");
        setExperience(
          lawyer.experience_years === null
            ? ""
            : String(lawyer.experience_years)
        );
        setIntroduction(lawyer.introduction || "");
      }

      setLoading(false);
    }

    loadProfile();
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!userId) {
      setMessage("Please log in before submitting your profile.");
      return;
    }

    if (
      !fullName.trim() ||
      !specialization.trim() ||
      !city.trim() ||
      !barCouncil.trim() ||
      !registrationNumber.trim() ||
      !education.trim() ||
      !experience ||
      !introduction.trim()
    ) {
      setMessage("Please complete all required fields.");
      return;
    }

    const years = Number(experience);

    if (!Number.isInteger(years) || years < 0 || years > 70) {
      setMessage("Enter a valid experience value between 0 and 70.");
      return;
    }

    if (profile && profile.verification_status !== "pending") {
      setMessage(
        "Your application is no longer pending. Contact the administrator for changes."
      );
      return;
    }

    setSaving(true);

    const profileData = {
      user_id: userId,
      full_name: fullName.trim(),
      specialization: specialization.trim(),
      city: city.trim(),
      bar_council: barCouncil.trim(),
      bar_registration_number: registrationNumber.trim(),
      education: education.trim(),
      experience_years: years,
      introduction: introduction.trim(),
      verification_status: "pending",
    };

    let error;

    if (profile) {
      const result = await supabase
        .from("lawyers")
        .update(profileData)
        .eq("id", profile.id)
        .eq("user_id", userId);

      error = result.error;
    } else {
      const result = await supabase
        .from("lawyers")
        .insert(profileData);

      error = result.error;
    }

    if (error) {
      setMessage("Could not save your profile: " + error.message);
      setSaving(false);
      return;
    }

    const { data: updatedProfile, error: reloadError } = await supabase
      .from("lawyers")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (reloadError) {
      setMessage("Profile saved, but could not reload it: " + reloadError.message);
    } else if (updatedProfile) {
      setProfile(updatedProfile as LawyerProfile);
      setMessage("Your professional profile was saved successfully.");
    }

    setSaving(false);
  }

  const locked =
    profile !== null && profile.verification_status !== "pending";

  if (loading) {
    return (
      <main className="min-h-screen bg-[#040206] text-[#64E9F5] flex items-center justify-center">
        Loading professional profile...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#040206] text-white px-5 py-10">
      <div className="max-w-3xl mx-auto">

        <Link
          href="/lawyer-dashboard"
          className="inline-flex items-center gap-2 text-[#64E9F5] mb-8 hover:underline"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="bg-white/[0.04] border border-[#3B0F6A] rounded-3xl p-6 md:p-9 shadow-2xl">

          <div className="flex items-center gap-4 mb-7">
            <div className="p-3 rounded-2xl bg-[#3B0F6A]/40 border border-[#64E9F5]/20">
              <Scale size={30} className="text-[#64E9F5]" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">
                Professional Profile
              </h1>
              <p className="text-gray-400 text-sm">
                HEX-GUARD Lawyer Registration
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#64E9F5]/20 bg-[#3B0F6A]/20 p-4 mb-7">
            <div className="flex items-center gap-2 text-[#64E9F5] mb-2">
              <ShieldCheck size={20} />
              <span className="font-semibold">Verification information</span>
            </div>
            <p className="text-sm text-gray-300">
              Submit accurate professional details. Your application will
              remain pending until an administrator checks your credentials.
              Submission does not mean that you are a verified lawyer.
            </p>
            {profile && (
              <p className="mt-3 text-sm text-yellow-300">
                Current status: {profile.verification_status || "Pending"}
              </p>
            )}
          </div>

          {message && (
            <div
              role="status"
              className="mb-6 rounded-xl border border-[#64E9F5]/30 bg-[#64E9F5]/10 p-4 text-sm text-gray-100"
            >
              {message}
            </div>
          )}

          {locked ? (
            <div className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 p-5">
              <h2 className="font-semibold text-yellow-300 mb-2">
                Profile editing is locked
              </h2>
              <p className="text-sm text-gray-300">
                Your application is currently {profile?.verification_status}.
                Contact the HEX-GUARD administrator if you need to change
                your submitted details.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full legal name"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Specialization *
                </label>
                <input
                  required
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="e.g. Cybercrime, Criminal Law, Civil Law"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  City *
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Islamabad"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Bar Council *
                </label>
                <input
                  required
                  value={barCouncil}
                  onChange={(e) => setBarCouncil(e.target.value)}
                  placeholder="Enter your Bar Council name"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Bar Council Registration Number *
                </label>
                <input
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="Enter your registration number"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Education *
                </label>
                <input
                  required
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="e.g. LLB, University name"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Years of Experience *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  max="70"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="e.g. 5"
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Professional Introduction *
                </label>
                <textarea
                  required
                  rows={5}
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  placeholder="Briefly describe your legal experience and services..."
                  className="w-full rounded-xl bg-black/40 border border-[#3B0F6A] p-3 outline-none focus:border-[#64E9F5]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#64E9F5] text-[#040206] font-bold p-4 hover:bg-[#64E9F5]/80 disabled:opacity-50"
              >
                <Save size={19} />
                {saving ? "Saving..." : "Submit Professional Profile"}
              </button>

            </form>
          )}

          <p className="text-xs text-gray-500 mt-6">
            <UserRound size={14} className="inline mr-1" />
            Your profile is associated with your logged-in account.
          </p>

        </div>
      </div>
    </main>
  );
}
