import { NextResponse } from "next/server";

const CISA_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

interface CISAVulnerability {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
  notes?: string;
}

interface CISAFeed {
  title?: string;
  catalogVersion?: string;
  dateReleased?: string;
  count?: number;
  vulnerabilities?: CISAVulnerability[];
}

export async function GET() {
  try {
    const response = await fetch(CISA_URL, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "User-Agent": "HEXGUARD-Threat-Intelligence-Dashboard",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`CISA feed request failed: ${response.status}`);
    }

    const data: CISAFeed = await response.json();

    if (!Array.isArray(data.vulnerabilities)) {
      throw new Error("Invalid CISA feed format");
    }

    const vulnerabilities = [...data.vulnerabilities]
      .sort(
        (a, b) =>
          new Date(b.dateAdded).getTime() -
          new Date(a.dateAdded).getTime()
      )
      .slice(0, 60)
      .map((item) => ({
        id: item.cveID,
        title: item.vulnerabilityName || item.cveID,
        vendor: item.vendorProject,
        product: item.product,
        dateAdded: item.dateAdded,
        description: item.shortDescription,
        requiredAction: item.requiredAction,
        dueDate: item.dueDate,
        ransomware:
          item.knownRansomwareCampaignUse?.toLowerCase() === "known",
        notes: item.notes || "",
        category: "Known Exploited Vulnerability",
        source: "CISA",
        sourceUrl: `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?field_cve=${encodeURIComponent(
          item.cveID
        )}`,
      }));

    return NextResponse.json({
      success: true,
      feedName: "CISA Known Exploited Vulnerabilities Catalog",
      source: "Cybersecurity and Infrastructure Security Agency",
      sourceUrl:
        "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
      catalogVersion: data.catalogVersion || null,
      dateReleased: data.dateReleased || null,
      totalAvailable: data.count ?? data.vulnerabilities.length,
      totalReturned: vulnerabilities.length,
      lastUpdated: new Date().toISOString(),
      geographicScope: "Global",
      notice:
        "These are global vulnerability alerts. They do not establish that an attack has occurred in Pakistan.",
      vulnerabilities,
    });
  } catch (error) {
    console.error("HEXGUARD Threat Intelligence API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to retrieve threat intelligence data. Please try again later.",
        vulnerabilities: [],
      },
      { status: 502 }
    );
  }
}