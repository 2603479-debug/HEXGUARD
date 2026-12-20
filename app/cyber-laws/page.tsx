
"use client";

import { useMemo, useState } from "react";
import BackToDashboard from "../components/BackToDashboard";
import {
  Search,
  Scale,
  Shield,
  BookOpen,
  FileText,
  ExternalLink,
  ChevronRight,
  Gavel,
  Info,
} from "lucide-react";

const laws = [
  {
    id: 1,
    name: "Prevention of Electronic Crimes Act",
    shortName: "PECA 2016",
    year: "2016 — amended 2025",
    category: "Cybercrime",
    description:
      "Pakistan's main federal law dealing with offences involving electronic systems, digital information and online activity.",
    sections: [
      {
        number: "Section 3",
        title: "Unauthorized access to information system or data",
        detail:
          "Concerns intentionally accessing an information system or data without authorization, subject to the section's legal requirements.",
      },
      {
        number: "Section 4",
        title: "Unauthorized copying or transmission of data",
        detail:
          "Concerns unauthorized copying or transmission of data, where the statutory elements are established.",
      },
      {
        number: "Section 14",
        title: "Electronic fraud",
        detail:
          "May be relevant to certain dishonest or fraudulent activity carried out through an information system.",
      },
      {
        number: "Section 20",
        title: "Offences against dignity of a natural person",
        detail:
          "May be relevant to certain intentional online acts involving publicly exhibiting or transmitting information that harms a person's reputation or privacy, as defined by the law.",
      },
      {
        number: "Section 21",
        title: "Offences against modesty of a natural person and minor",
        detail:
          "May be relevant to specified conduct involving sexually explicit images, videos or related material. The precise statutory conditions matter.",
      },
      {
        number: "Section 24",
        title: "Cyberstalking",
        detail:
          "May apply to specified repeated or otherwise prohibited conduct carried out through an information system, depending on the facts.",
      },
      {
        number: "Section 26A",
        title: "False and fake information",
        detail:
          "Inserted through the 2025 amendment. Its application requires careful review of the exact statutory wording and facts.",
      },
    ],
    source:
      "https://www.pakistancode.gov.pk/pdffiles/administrator6a061efe0ed5bd153fa8b79b8eb4cba7.pdf",
    sourceLabel: "Read PECA 2016",
    amendment:
      "https://na.gov.pk/uploads/documents/679b243193585_457.pdf",
  },
  {
    id: 2,
    name: "Qanun-e-Shahadat Order",
    shortName: "QSO 1984",
    year: "1984",
    category: "Digital Evidence",
    description:
      "Pakistan's law of evidence. Certain provisions are relevant when electronic records, documents or evidence from modern devices are presented in court.",
    sections: [
      {
        number: "Article 164",
        title: "Evidence available through modern devices or techniques",
        detail:
          "Allows a court, where appropriate and depending on the circumstances, to permit evidence made available through modern devices or techniques.",
      },
      {
        number: "Article 78-A",
        title: "Proof of electronic signature and electronic document",
        detail:
          "Addresses proof requirements where an electronic signature or electronic document is disputed.",
      },
    ],
    amendment: "",
    source: "https://pakistancode.gov.pk/english/index",
    sourceLabel: "Find Qanun-e-Shahadat",
  },
  {
    id: 3,
    name: "Pakistan Penal Code",
    shortName: "PPC 1860",
    year: "1860",
    category: "Criminal Law",
    description:
      "Pakistan's general criminal law. Depending on the facts, provisions may be relevant alongside cybercrime legislation.",
    sections: [
      {
        number: "General reference",
        title: "Fraud, intimidation and other offences",
        detail:
          "The relevant PPC provision depends on the conduct alleged. A lawyer should verify the ingredients of any proposed offence before it is included in an assessment.",
      },
    ],
    amendment: "",
    source: "https://pakistancode.gov.pk/english/index",
    sourceLabel: "Find Pakistan Penal Code",
  },
  {
    id: 4,
    name: "Constitution of the Islamic Republic of Pakistan",
    shortName: "Constitution 1973",
    year: "1973",
    category: "Constitutional Rights",
    description:
      "The Constitution provides fundamental rights that may be relevant to privacy, dignity, equality and freedom of expression in appropriate cases.",
    sections: [
      {
        number: "Article 14",
        title: "Inviolability of dignity of man",
        detail:
          "Recognizes the inviolability of human dignity and, subject to the constitutional text, the privacy of the home.",
      },
      {
        number: "Article 19",
        title: "Freedom of speech",
        detail:
          "Protects freedom of speech subject to the restrictions provided in the Constitution.",
      },
      {
        number: "Article 25",
        title: "Equality of citizens",
        detail:
          "Provides for equality of citizens and equal protection of law.",
      },
    ],
    amendment: "",
    source: "https://pakistancode.gov.pk/english/index",
    sourceLabel: "Read Constitution",
  },
];

const categories = [
  "All",
  "Cybercrime",
  "Digital Evidence",
  "Criminal Law",
  "Constitutional Rights",
];

export default function CyberLawsPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedLaw, setSelectedLaw] = useState<number | null>(null);

  const filteredLaws = useMemo(() => {
    const query = search.toLowerCase().trim();

    return laws.filter((law) => {
      const matchesCategory =
        activeCategory === "All" || law.category === activeCategory;

      const searchableText = [
        law.name,
        law.shortName,
        law.category,
        law.description,
        ...law.sections.map(
          (section) =>
            `${section.number} ${section.title} ${section.detail}`
        ),
      ]
        .join(" ")
        .toLowerCase();

      return matchesCategory && searchableText.includes(query);
    });
  }, [search, activeCategory]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#100B16] px-4 py-12 text-[#F5EEFF] sm:px-8">

      {/* Background Glow Effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 top-0 h-[28rem] w-[28rem] rounded-full bg-[#8055A8]/24 blur-[130px]" />
        <div className="hg-float-slow absolute -right-40 top-1/3 h-[26rem] w-[26rem] rounded-full bg-[#D8B4FE]/14 blur-[135px]" />
        <div className="hg-float-fast absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#3B2057]/35 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">

        <div className="mb-8">
          <BackToDashboard
            href="/dashboard"
            label="Back to Dashboard"
            borderColor="rgba(185, 154, 217, 0.35)"
            bgColor="rgba(128, 85, 168, 0.16)"
            textColor="#E9D5FF"
          />
        </div>

        {/* Header */}
        <div className="hg-fade-up mb-12">
          <div className="mb-6 flex items-center gap-3">
            <div className="hg-icon-bob rounded-xl border border-[#B99AD9]/35 bg-[#8055A8]/20 p-3 shadow-lg shadow-[#8055A8]/15 backdrop-blur-xl">
              <Scale className="h-7 w-7 text-[#DCC5F5]" />
            </div>

            <span className="text-sm font-semibold uppercase tracking-[0.25em] text-[#C6A9E4]">
              HEX-GUARD LEGAL CENTER
            </span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Cyber Law{" "}
            <span className="hg-gradient-text bg-gradient-to-r from-[#F3E8FF] via-[#B99AD9] to-[#8055A8] bg-clip-text text-transparent">
              Library
            </span>
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-7 text-[#B6A9C4]">
            Explore Pakistani cybercrime laws, relevant legal provisions
            and digital evidence rules. Search by law, section number
            or topic.
          </p>

          <div className="mt-7 h-px w-full bg-gradient-to-r from-[#B99AD9]/60 via-[#8055A8]/25 to-transparent" />
        </div>

        {/* Search */}
        <div className="mb-7 rounded-2xl border border-[#B99AD9]/20 bg-[#E6D6F5]/[0.045] p-3 shadow-2xl shadow-[#8055A8]/10 backdrop-blur-2xl">
          <div className="flex items-center gap-3 px-2">
            <Search className="h-5 w-5 shrink-0 text-[#C6A9E4]" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search laws, sections or topics..."
              className="w-full bg-transparent py-3 text-[#F5EEFF] outline-none placeholder:text-[#897A98]"
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                className="text-sm text-[#C6A9E4] transition hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Categories */}
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full border px-4 py-2 text-sm transition-all duration-300 ${
                activeCategory === category
                  ? "border-[#DCC5F5]/70 bg-[#B99AD9]/25 text-[#F5EEFF] shadow-lg shadow-[#8055A8]/15 backdrop-blur-xl"
                  : "border-[#B99AD9]/15 bg-[#E6D6F5]/[0.035] text-[#B6A9C4] hover:border-[#B99AD9]/50 hover:bg-[#8055A8]/15 hover:text-white"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Results Count */}
        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm text-[#B6A9C4]">
            {filteredLaws.length} legal resources found
          </p>

          <span className="text-xs text-[#897A98]">
            Jurisdiction: Pakistan
          </span>
        </div>

        {/* Law Cards */}
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredLaws.map((law) => (
            <article
              key={law.id}
              className="rounded-2xl border border-[#B99AD9]/15 bg-gradient-to-br from-[#8055A8]/20 via-[#E6D6F5]/[0.045] to-[#3B2057]/25 p-6 shadow-xl shadow-black/20 backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-[#B99AD9]/45 hover:shadow-[#8055A8]/10"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="rounded-xl border border-[#B99AD9]/25 bg-[#8055A8]/20 p-3 backdrop-blur-xl">
                  <BookOpen className="h-6 w-6 text-[#DCC5F5]" />
                </div>

                <span className="rounded-full border border-[#B99AD9]/20 bg-[#8055A8]/15 px-3 py-1 text-xs text-[#DCC5F5] backdrop-blur-xl">
                  {law.category}
                </span>
              </div>

              <p className="mb-2 text-sm font-semibold text-[#C6A9E4]">
                {law.shortName} · {law.year}
              </p>

              <h2 className="text-xl font-bold text-[#F5EEFF]">
                {law.name}
              </h2>

              <p className="mt-3 min-h-16 text-sm leading-6 text-[#B6A9C4]">
                {law.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  onClick={() =>
                    setSelectedLaw(
                      selectedLaw === law.id ? null : law.id
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-[#DCC5F5]/40 bg-gradient-to-r from-[#B99AD9] to-[#8055A8] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#8055A8]/20 transition hover:brightness-110"
                >
                  {selectedLaw === law.id
                    ? "Hide sections"
                    : "Explore sections"}

                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${
                      selectedLaw === law.id ? "rotate-90" : ""
                    }`}
                  />
                </button>

                <a
                  href={law.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#B99AD9]/25 bg-[#E6D6F5]/[0.04] px-4 py-2.5 text-sm text-[#DCC5F5] backdrop-blur-xl transition hover:border-[#B99AD9]/60 hover:bg-[#8055A8]/15 hover:text-white"
                >
                  Official law source
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              {/* Expanded Sections */}
              {selectedLaw === law.id && (
                <div className="mt-6 space-y-3 border-t border-[#B99AD9]/20 pt-5">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold text-[#DCC5F5]">
                    <FileText className="h-4 w-4" />
                    Relevant provisions and topics
                  </h3>

                  {law.sections.map((section) => (
                    <div
                      key={section.number}
                      className="rounded-xl border border-[#B99AD9]/15 bg-[#100B16]/60 p-4 backdrop-blur-xl transition hover:border-[#B99AD9]/40"
                    >
                      <p className="text-sm font-bold text-[#C6A9E4]">
                        {section.number}
                      </p>

                      <h4 className="mt-1 font-semibold text-[#F5EEFF]">
                        {section.title}
                      </h4>

                      <p className="mt-2 text-sm leading-6 text-[#B6A9C4]">
                        {section.detail}
                      </p>
                    </div>
                  ))}

                  {law.amendment && (
                    <a
                      href={law.amendment}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-[#DCC5F5] transition hover:text-white hover:underline"
                    >
                      Read the 2025 amendment
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Empty Search State */}
        {filteredLaws.length === 0 && (
          <div className="rounded-2xl border border-[#B99AD9]/15 bg-[#E6D6F5]/[0.04] px-6 py-12 text-center backdrop-blur-xl">
            <Search className="mx-auto mb-4 h-9 w-9 text-[#A88BC5]" />

            <h3 className="text-lg font-semibold text-[#F5EEFF]">
              No matching laws found
            </h3>

            <p className="mt-2 text-sm text-[#B6A9C4]">
              Try another keyword, section number or category.
            </p>
          </div>
        )}

        {/* Legal Notice */}
        <div className="mt-10 rounded-2xl border border-[#B99AD9]/20 bg-gradient-to-r from-[#8055A8]/15 to-[#E6D6F5]/[0.04] p-5 shadow-lg shadow-black/10 backdrop-blur-2xl">
          <div className="flex items-start gap-3">
            <Info className="mt-1 h-5 w-5 shrink-0 text-[#DCC5F5]" />

            <div>
              <h3 className="font-semibold text-[#E6D6F5]">
                Important legal notice
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#B6A9C4]">
                This library provides general legal information, not a
                final legal opinion. A provision may or may not apply
                depending on the facts, evidence, amendments and judicial
                interpretation. Verify the current official law and
                consult a qualified Pakistani lawyer before relying on
                it in a case.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-[#B99AD9]/15 pt-7 text-xs text-[#897A98]">
          <Shield className="h-4 w-4" />
          <span>HEX-GUARD</span>
          <span>·</span>
          <Gavel className="h-4 w-4" />
          <span>Pakistan Legal Information Center</span>
        </div>

      </div>
    </main>
  );
}
