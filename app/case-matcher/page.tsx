
"use client";

import { useState } from "react";
import BackToDashboard from "../components/BackToDashboard";
import {
  Scale,
  ShieldCheck,
  FileText,
  AlertTriangle,
  Search,
  ClipboardList,
  CheckCircle2,
  Info,
} from "lucide-react";

const caseTypes = [
  { value: "harassment", label: "Online harassment or cyberstalking" },
  { value: "blackmail", label: "Blackmail or threats involving private pictures" },
  { value: "fraud", label: "Online fraud or financial scam" },
  { value: "hacking", label: "Unauthorized access or account hacking" },
  { value: "data", label: "Unauthorized copying or sharing of data" },
  { value: "dignity", label: "Online content affecting someone's dignity or privacy" },
  { value: "fake", label: "False or fake information online" },
  { value: "other", label: "Other cyber-related problem" },
] as const;

type CaseType = (typeof caseTypes)[number]["value"];

const legalMatches: Record<
  CaseType,
  { section: string; title: string; reason: string; caution: string }[]
> = {
  harassment: [
    {
      section: "PECA Section 24",
      title: "Cyberstalking",
      reason:
        "This provision may be relevant where the reported conduct meets the legal definition of cyberstalking.",
      caution:
        "The nature, repetition and circumstances of the conduct must be checked against the current statutory wording.",
    },
  ],
  blackmail: [
    {
      section: "PECA Section 21",
      title: "Offences against modesty of a natural person and minor",
      reason:
        "This provision may be relevant in certain cases involving sexually explicit images, videos or related material.",
      caution:
        "Not every threat involving a photograph falls under this section. The content and statutory requirements must be examined.",
    },
    {
      section: "PECA Section 24",
      title: "Cyberstalking",
      reason:
        "This may also be relevant if the conduct satisfies the legal requirements for cyberstalking.",
      caution:
        "A lawyer should examine the actual messages, conduct and circumstances.",
    },
  ],
  fraud: [
    {
      section: "PECA Section 14",
      title: "Electronic fraud",
      reason:
        "This may be relevant where deception or fraudulent activity is carried out through an information system and the statutory elements are met.",
      caution:
        "The transaction, intention, representations and evidence need to be examined.",
    },
  ],
  hacking: [
    {
      section: "PECA Section 3",
      title: "Unauthorized access to information system or data",
      reason:
        "This may be relevant if someone intentionally accessed a system or data without authorization.",
      caution:
        "The access, authorization and other statutory requirements must be established.",
    },
  ],
  data: [
    {
      section: "PECA Section 4",
      title: "Unauthorized copying or transmission of data",
      reason:
        "This may be relevant where data was copied or transmitted without authorization and the statutory elements are met.",
      caution:
        "The type of data, permission and method of copying or transmission matter.",
    },
  ],
  dignity: [
    {
      section: "PECA Section 20",
      title: "Offences against dignity of a natural person",
      reason:
        "This may be relevant to certain intentional online publication or transmission of information that harms a person's reputation or privacy.",
      caution:
        "The exact content, intention and legal requirements must be checked.",
    },
  ],
  fake: [
    {
      section: "PECA Section 26A",
      title: "False and fake information",
      reason:
        "This provision was introduced through the 2025 amendment and may be relevant to certain false or fake information cases.",
      caution:
        "Its exact statutory elements, scope and constitutional or judicial interpretation should be reviewed before relying on it.",
    },
  ],
  other: [],
};

const evidenceOptions = [
  "Screenshots of messages or posts",
  "Original emails or message exports",
  "Profile links, usernames or phone numbers",
  "Transaction receipts or bank records",
  "Dates and times of incidents",
  "URLs or links related to the incident",
  "Other supporting documents",
];

export default function CaseMatcherPage() {
  const [clientName, setClientName] = useState("");
  const [caseType, setCaseType] = useState<CaseType>("harassment");
  const [platform, setPlatform] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const matches = legalMatches[caseType];

  function toggleEvidence(item: string) {
    setEvidence((current) =>
      current.includes(item)
        ? current.filter((entry) => entry !== item)
        : [...current, item]
    );
  }

  function assessCase(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  function resetCase() {
    setClientName("");
    setCaseType("harassment");
    setPlatform("");
    setIncidentDate("");
    setDescription("");
    setEvidence([]);
    setSubmitted(false);
  }

  const inputStyle =
    "w-full rounded-xl border border-[#C6A889]/20 bg-[#1B100D]/50 px-4 py-3 text-[#F4E9DC] placeholder:text-[#A9917E] outline-none backdrop-blur-xl transition duration-300 focus:border-[#C87950] focus:bg-[#2A1711]/70 focus:ring-2 focus:ring-[#C87950]/20";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#120C09] px-4 py-12 text-[#F4E9DC] sm:px-8">

      {/* Ambient background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#A64B2A]/24 blur-[130px]" />
        <div className="hg-float-slow absolute -right-40 top-1/3 h-[26rem] w-[26rem] rounded-full bg-[#C87950]/18 blur-[140px]" />
        <div className="hg-float-fast absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-[#8A3F25]/18 blur-[130px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl">

        <div className="mb-8">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(200, 121, 80, 0.38)"
            bgColor="rgba(166, 75, 42, 0.16)"
            textColor="#F4CFAF"
          />
        </div>

        {/* Page heading */}
        <div className="hg-fade-up mb-10">

          <div className="mb-5 flex items-center gap-3">
            <div className="hg-icon-bob rounded-xl border border-[#C87950]/35 bg-[#A64B2A]/18 p-3 shadow-lg shadow-[#A64B2A]/15 backdrop-blur-xl">
              <Scale className="h-7 w-7 text-[#D99B73]" />
            </div>

            <span className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D99B73]">
              HEX-GUARD LEGAL CENTER
            </span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-[#F4E9DC] sm:text-5xl">
            Cyber Law{" "}
            <span className="hg-gradient-text bg-gradient-to-r from-[#F0C19A] via-[#C87950] to-[#A64B2A] bg-clip-text text-transparent">
              Case Matcher
            </span>
          </h1>

          <p className="mt-4 max-w-3xl leading-7 text-[#BBA897]">
            Describe a cyber-related incident to explore Pakistani legal
            provisions that may be relevant. The result is a preliminary
            information guide, not a final legal decision.
          </p>
        </div>

        {/* Privacy notice */}
        <div className="hg-fade-up hg-delay-1 hg-card mb-8 flex gap-3 rounded-2xl border border-[#C87950]/25 bg-[#A64B2A]/12 p-5 shadow-lg shadow-black/15 backdrop-blur-2xl">
          <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-[#E0A27B]" />

          <div>
            <h2 className="font-semibold text-[#E0A27B]">
              Before you begin
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#C4B2A1]">
              Do not enter passwords, bank PINs, identity card numbers or
              other highly sensitive information. Only share details needed
              to describe the incident.
            </p>
          </div>
        </div>

        {/* Incident form */}
        <form
          onSubmit={assessCase}
          className="rounded-3xl border border-[#C6A889]/20 bg-gradient-to-br from-[#A64B2A]/15 via-[#2A1912]/60 to-[#E8D5BE]/[0.04] p-5 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8"
        >

          <div className="mb-7 flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-[#D99B73]" />
            <h2 className="text-xl font-bold text-[#F4E9DC]">
              Incident information
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">

            {/* Client name */}
            <div>
              <label className="mb-2 block text-sm font-medium text-[#D9C8B7]">
                Client name (optional)
              </label>

              <input
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                placeholder="Enter client name"
                className={inputStyle}
              />
            </div>

            {/* Incident type */}
            <div>
              <label className="mb-2 block text-sm font-medium text-[#D9C8B7]">
                Type of incident
              </label>

              <select
                value={caseType}
                onChange={(event) => {
                  setCaseType(event.target.value as CaseType);
                  setSubmitted(false);
                }}
                className={inputStyle}
              >
                {caseTypes.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    className="bg-[#21130E] text-[#F4E9DC]"
                  >
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Platform */}
            <div>
              <label className="mb-2 block text-sm font-medium text-[#D9C8B7]">
                Platform or application
              </label>

              <input
                value={platform}
                onChange={(event) => setPlatform(event.target.value)}
                placeholder="e.g. WhatsApp, Instagram, Facebook"
                className={inputStyle}
              />
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-[#D9C8B7]">
                Approximate incident date
              </label>

              <input
                type="date"
                value={incidentDate}
                onChange={(event) => setIncidentDate(event.target.value)}
                className={inputStyle}
              />
            </div>

          </div>

          {/* Description */}
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-[#D9C8B7]">
              Describe what happened
            </label>

            <textarea
              required
              minLength={20}
              rows={6}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Explain what happened, how it happened, and what the other person did. Do not include passwords or sensitive account details."
              className={`${inputStyle} resize-y`}
            />

            <p className="mt-2 text-xs text-[#A9917E]">
              Please provide at least 20 characters so the incident can be
              described meaningfully.
            </p>
          </div>

          {/* Evidence checklist */}
          <div className="mt-7">
            <label className="mb-3 block text-sm font-medium text-[#D9C8B7]">
              What evidence is available?
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              {evidenceOptions.map((item) => (
                <label
                  key={item}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#C6A889]/15 bg-[#1B100D]/35 p-3 text-sm text-[#D9C8B7] backdrop-blur-xl transition duration-300 hover:border-[#C87950]/50 hover:bg-[#A64B2A]/10"
                >
                  <input
                    type="checkbox"
                    checked={evidence.includes(item)}
                    onChange={() => toggleEvidence(item)}
                    className="h-4 w-4 accent-[#C87950]"
                  />

                  {item}
                </label>
              ))}
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl border border-[#E0A27B]/30 bg-gradient-to-r from-[#A64B2A] to-[#C87950] px-6 py-4 font-bold text-white shadow-lg shadow-[#A64B2A]/20 transition duration-300 hover:-translate-y-0.5 hover:from-[#BD603C] hover:to-[#D9956D] hover:shadow-xl hover:shadow-[#A64B2A]/30 sm:w-auto"
          >
            <Search className="h-5 w-5" />
            Assess Potentially Relevant Laws
          </button>

        </form>

        {/* Assessment results */}
        {submitted && (
          <section className="mt-10 rounded-3xl border border-[#C87950]/25 bg-gradient-to-br from-[#A64B2A]/10 via-[#20130E]/80 to-[#C6A889]/[0.05] p-5 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8">

            <div className="mb-6 flex items-center gap-3">
              <ShieldCheck className="h-7 w-7 text-[#D99B73]" />

              <div>
                <h2 className="text-2xl font-bold text-[#F4E9DC]">
                  Preliminary assessment
                </h2>

                <p className="text-sm text-[#BBA897]">
                  Potential legal provisions for further review
                </p>
              </div>
            </div>

            {/* Case summary */}
            <div className="mb-6 grid gap-4 rounded-2xl border border-[#C6A889]/15 bg-[#140D09]/50 p-4 backdrop-blur-xl sm:grid-cols-2">

              <div>
                <p className="text-xs uppercase tracking-wider text-[#A9917E]">
                  Client
                </p>

                <p className="mt-1 font-medium text-[#F4E9DC]">
                  {clientName.trim() || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-[#A9917E]">
                  Incident type
                </p>

                <p className="mt-1 font-medium text-[#F4E9DC]">
                  {caseTypes.find((item) => item.value === caseType)?.label}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-[#A9917E]">
                  Platform
                </p>

                <p className="mt-1 font-medium text-[#F4E9DC]">
                  {platform.trim() || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-[#A9917E]">
                  Incident date
                </p>

                <p className="mt-1 font-medium text-[#F4E9DC]">
                  {incidentDate || "Not provided"}
                </p>
              </div>

            </div>

            {/* Client description */}
            <div className="mb-7">
              <h3 className="mb-2 font-semibold text-[#D99B73]">
                Client's description
              </h3>

              <p className="whitespace-pre-wrap rounded-xl border border-[#C6A889]/10 bg-[#140D09]/50 p-4 text-sm leading-7 text-[#D9C8B7] backdrop-blur-xl">
                {description}
              </p>
            </div>

            {/* Legal matches */}
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#F4E9DC]">
              <FileText className="h-5 w-5 text-[#D99B73]" />
              Potentially relevant provisions
            </h3>

            {matches.length > 0 ? (
              <div className="space-y-4">
                {matches.map((match) => (
                  <article
                    key={match.section}
                    className="rounded-2xl border border-[#C87950]/25 bg-gradient-to-br from-[#A64B2A]/15 to-[#1B100D]/60 p-5 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:border-[#C87950]/45"
                  >
                    <span className="text-sm font-bold text-[#E0A27B]">
                      {match.section}
                    </span>

                    <h4 className="mt-2 text-lg font-semibold text-[#F4E9DC]">
                      {match.title}
                    </h4>

                    <p className="mt-3 text-sm leading-6 text-[#D9C8B7]">
                      {match.reason}
                    </p>

                    <p className="mt-3 border-t border-[#C6A889]/15 pt-3 text-sm leading-6 text-[#BBA897]">
                      <strong className="text-[#E0A27B]">Check:</strong>{" "}
                      {match.caution}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[#C6A889]/15 bg-[#140D09]/50 p-5 backdrop-blur-xl">
                <p className="text-[#D9C8B7]">
                  No automated provision match is configured for this
                  category yet. The case needs individual review by a
                  qualified lawyer.
                </p>
              </div>
            )}

            {/* Evidence summary */}
            <div className="mt-7">
              <h3 className="mb-3 font-semibold text-[#D99B73]">
                Evidence checklist
              </h3>

              {evidence.length > 0 ? (
                <ul className="space-y-2">
                  {evidence.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-sm text-[#D9C8B7]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C87950]" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#A9917E]">
                  No evidence items selected. Ask the client to preserve
                  relevant original evidence safely.
                </p>
              )}
            </div>

            {/* Legal disclaimer */}
            <div className="mt-7 flex gap-3 rounded-2xl border border-[#C87950]/25 bg-[#A64B2A]/10 p-4 backdrop-blur-xl">
              <Info className="mt-1 h-5 w-5 shrink-0 text-[#E0A27B]" />

              <p className="text-sm leading-6 text-[#C4B2A1]">
                This is an automated preliminary match based on the selected
                incident category. It does not establish that an offence
                occurred or that a particular section definitely applies.
                A qualified Pakistani lawyer must review the facts, evidence,
                current legislation and relevant court decisions.
              </p>
            </div>

            {/* Reset button */}
            <button
              type="button"
              onClick={resetCase}
              className="mt-7 rounded-xl border border-[#C87950]/40 bg-[#A64B2A]/10 px-5 py-3 text-sm font-semibold text-[#E0A27B] backdrop-blur-xl transition duration-300 hover:border-[#C87950]/70 hover:bg-[#A64B2A]/20"
            >
              Start a new assessment
            </button>

          </section>
        )}

        {/* Footer */}
        <div className="mt-10 border-t border-[#C6A889]/15 pt-6 text-center">
          <p className="text-xs tracking-wide text-[#A9917E]">
            HEX-GUARD • CYBER LAW CASE MATCHER
          </p>
          <p className="mt-2 text-xs text-[#806C5C]">
            Preliminary legal information — not a substitute for professional legal advice.
          </p>
        </div>

      </div>
    </main>
  );
}
