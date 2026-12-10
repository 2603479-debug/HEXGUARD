
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  MailSearch,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

type Finding = {
  level: "high" | "medium" | "info";
  title: string;
  detail: string;
};

type AuthCheck = {
  method: string;
  result: string;
  detail: string;
};

type Analysis = {
  from: string[];
  replyTo: string[];
  returnPath: string[];
  received: string[];
  authChecks: AuthCheck[];
  findings: Finding[];
  verdict: string;
  risk: string;
};

function parseHeaders(raw: string): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  const lines = raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");

  const unfolded: string[] = [];

  for (const line of lines) {
    if (/^[ \t]/.test(line) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += " " + line.trim();
    } else {
      unfolded.push(line);
    }
  }

  for (const line of unfolded) {
    const separator = line.indexOf(":");

    if (separator <= 0) continue;

    const name = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (!/^[a-z0-9-]+$/.test(name)) continue;

    if (!result[name]) result[name] = [];

    result[name].push(value);
  }

  return result;
}

function extractDomain(value: string): string {
  const match = value.match(
    /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@([A-Z0-9.-]+\.[A-Z]{2,})/i
  );

  return match?.[1]?.toLowerCase() ?? "";
}

function extractAuthenticationResults(
  fields: Record<string, string[]>
): AuthCheck[] {
  const checks: AuthCheck[] = [];

  const headers = fields["authentication-results"] ?? [];

  for (const header of headers) {
    const patterns = [
      {
        method: "SPF",
        regex: /(?:^|[;\s])spf=(pass|fail|softfail|neutral|none|temperror|permerror)\b/gi,
      },
      {
        method: "DKIM",
        regex: /(?:^|[;\s])dkim=(pass|fail|none|temperror|permerror)\b/gi,
      },
      {
        method: "DMARC",
        regex: /(?:^|[;\s])dmarc=(pass|fail|bestguesspass|none|temperror|permerror)\b/gi,
      },
    ];

    for (const pattern of patterns) {
      pattern.regex.lastIndex = 0;

      let match: RegExpExecArray | null;

      while ((match = pattern.regex.exec(header)) !== null) {
        checks.push({
          method: pattern.method,
          result: match[1].toLowerCase(),
          detail: header,
        });
      }
    }
  }

  return checks;
}

function analyzeEmail(raw: string): Analysis {
  const fields = parseHeaders(raw);

  const from = fields.from ?? [];
  const replyTo = fields["reply-to"] ?? [];
  const returnPath = fields["return-path"] ?? [];
  const received = fields.received ?? [];

  const authChecks = extractAuthenticationResults(fields);
  const findings: Finding[] = [];

  const fromDomain = from.length ? extractDomain(from[0]) : "";
  const replyDomain = replyTo.length ? extractDomain(replyTo[0]) : "";
  const returnDomain = returnPath.length
    ? extractDomain(returnPath[0])
    : "";

  if (!from.length) {
    findings.push({
      level: "medium",
      title: "Sender information missing",
      detail: "No From header was found in the supplied text.",
    });
  }

  if (replyTo.length && fromDomain && replyDomain) {
    if (fromDomain !== replyDomain) {
      findings.push({
        level: "high",
        title: "Reply-To domain mismatch",
        detail: `The visible sender domain is ${fromDomain}, but replies are directed to ${replyDomain}. Verify this destination independently.`,
      });
    } else {
      findings.push({
        level: "info",
        title: "Reply-To domain matches",
        detail: "The Reply-To domain matches the visible From domain.",
      });
    }
  }

  if (returnDomain && fromDomain && returnDomain !== fromDomain) {
    findings.push({
      level: "medium",
      title: "Return-Path domain differs",
      detail: `The Return-Path domain is ${returnDomain}, while the From domain is ${fromDomain}. This can be legitimate, but deserves review.`,
    });
  }

  if (!replyTo.length) {
    findings.push({
      level: "info",
      title: "No separate Reply-To header",
      detail: "No Reply-To field was supplied. Replies normally use the From address.",
    });
  }

  if (!received.length) {
    findings.push({
      level: "medium",
      title: "No Received headers found",
      detail: "The supplied text contains no Received fields, so the delivery path cannot be reviewed.",
    });
  } else {
    findings.push({
      level: "info",
      title: `${received.length} Received entries found`,
      detail: "These entries describe the recorded mail delivery path. Read them from the bottom upward, while treating untrusted lower entries cautiously.",
    });
  }

  for (const method of ["SPF", "DKIM", "DMARC"]) {
    const results = authChecks.filter((check) => check.method === method);

    if (!results.length) {
      findings.push({
        level: "medium",
        title: `${method} result not found`,
        detail: `No ${method} result was found in the supplied Authentication-Results headers. This does not necessarily mean authentication failed.`,
      });
      continue;
    }

    const result = results[0].result;

    if (result === "pass" || result === "bestguesspass") {
      findings.push({
        level: "info",
        title: `${method} passed`,
        detail: `The supplied header reports ${method}=${result}.`,
      });
    } else if (result === "fail" || result === "softfail") {
      findings.push({
        level: "high",
        title: `${method} authentication concern`,
        detail: `The supplied header reports ${method}=${result}. Investigate the sender and receiving server's authentication results.`,
      });
    } else {
      findings.push({
        level: "medium",
        title: `${method} inconclusive`,
        detail: `The supplied header reports ${method}=${result}. This result is not a confirmed pass.`,
      });
    }
  }

  const highCount = findings.filter(
    (finding) => finding.level === "high"
  ).length;

  const mediumCount = findings.filter(
    (finding) => finding.level === "medium"
  ).length;

  let verdict = "No major issues identified";
  let risk = "Lower risk indicators";

  if (highCount >= 2 || (highCount >= 1 && mediumCount >= 2)) {
    verdict = "High concern";
    risk = "High risk indicators";
  } else if (highCount >= 1 || mediumCount >= 2) {
    verdict = "Suspicious - investigate";
    risk = "Moderate risk indicators";
  }

  return {
    from,
    replyTo,
    returnPath,
    received,
    authChecks,
    findings,
    verdict,
    risk,
  };
}

const exampleHeaders = `From: Security Team <security@example.com>
Reply-To: support@example.com
Return-Path: <bounce@example.com>
Authentication-Results: mx.example.com; spf=pass; dkim=pass; dmarc=pass
Received: from mail.example.com (mail.example.com [192.0.2.10])
 by mx.example.net with ESMTPS id example123;
 Tue, 10 Dec 2026 10:00:00 +0000
Subject: Example security notification
Date: Tue, 10 Dec 2026 10:00:00 +0000`;

export default function EmailHeaderAnalyzerPage() {
  const [headers, setHeaders] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");

  function handleAnalyze() {
    setError("");
    setAnalysis(null);

    if (!headers.trim()) {
      setError("Please paste the raw email headers first.");
      return;
    }

    if (!headers.includes(":")) {
      setError("The supplied text does not look like email headers.");
      return;
    }

    const result = analyzeEmail(headers);
    setAnalysis(result);
  }

  function loadExample() {
    setHeaders(exampleHeaders);
    setAnalysis(null);
    setError("");
  }

  function clearInput() {
    setHeaders("");
    setAnalysis(null);
    setError("");
  }

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[#64E9F5] hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header className="mb-10">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-2xl border border-[#64E9F5]/30 bg-[#3B0F6A]/40 p-3">
              <MailSearch className="h-9 w-9 text-[#64E9F5]" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-widest text-[#64E9F5]">
                HEXGUARD EMAIL SECURITY
              </p>
              <h1 className="text-3xl font-extrabold md:text-4xl">
                Email Header Analyzer
              </h1>
            </div>
          </div>

          <p className="max-w-3xl leading-7 text-gray-400">
            Inspect sender identity, Reply-To information, SPF, DKIM,
            DMARC authentication results, and recorded email delivery
            servers to identify suspicious indicators.
          </p>
        </header>

        <section className="rounded-3xl border border-[#3B0F6A] bg-white/[0.04] p-6 backdrop-blur-xl md:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Raw Email Headers</h2>
              <p className="mt-1 text-sm text-gray-400">
                Paste the complete original email headers below.
              </p>
            </div>

            <button
              onClick={loadExample}
              className="rounded-xl border border-[#64E9F5]/30 px-4 py-2 text-sm text-[#64E9F5] hover:bg-[#64E9F5]/10"
            >
              Load Example
            </button>
          </div>

          <textarea
            value={headers}
            onChange={(event) => setHeaders(event.target.value)}
            placeholder={`From: sender@example.com
Reply-To: another@example.com
Authentication-Results: ...
Received: from ...`}
            className="min-h-[280px] w-full resize-y rounded-2xl border border-white/10 bg-[#08060D] p-4 font-mono text-sm leading-6 text-gray-200 outline-none placeholder:text-gray-600 focus:border-[#64E9F5]/60"
            spellCheck={false}
          />

          {error && (
            <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={handleAnalyze}
              className="flex items-center gap-2 rounded-xl bg-[#64E9F5] px-6 py-3 font-bold text-[#040206] transition hover:bg-white"
            >
              <ShieldCheck size={18} />
              Analyze Headers
            </button>

            <button
              onClick={clearInput}
              className="rounded-xl border border-white/15 px-6 py-3 text-gray-300 transition hover:bg-white/10"
            >
              Clear
            </button>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Privacy: Analysis is performed in your browser. This page does
            not upload or save the pasted headers.
          </p>
        </section>

        {analysis && (
          <section className="mt-10 space-y-6">
            <div className="rounded-3xl border border-[#3B0F6A] bg-gradient-to-br from-[#3B0F6A]/30 to-white/[0.03] p-6">
              <div className="flex items-start gap-4">
                {analysis.verdict === "High concern" ? (
                  <ShieldAlert className="h-9 w-9 shrink-0 text-red-400" />
                ) : analysis.verdict === "Suspicious - investigate" ? (
                  <AlertTriangle className="h-9 w-9 shrink-0 text-yellow-300" />
                ) : (
                  <CheckCircle2 className="h-9 w-9 shrink-0 text-[#64E9F5]" />
                )}

                <div>
                  <p className="text-sm text-gray-400">
                    Overall header assessment
                  </p>
                  <h2 className="mt-1 text-2xl font-bold">
                    {analysis.verdict}
                  </h2>
                  <p className="mt-2 text-sm text-gray-300">
                    {analysis.risk}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {[
                { title: "From", values: analysis.from },
                { title: "Reply-To", values: analysis.replyTo },
                { title: "Return-Path", values: analysis.returnPath },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                >
                  <h3 className="mb-3 font-bold text-[#64E9F5]">
                    {item.title}
                  </h3>
                  {item.values.length ? (
                    item.values.map((value, index) => (
                      <p
                        key={index}
                        className="break-all text-sm text-gray-300"
                      >
                        {value}
                      </p>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Not provided</p>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <h2 className="mb-5 text-xl font-bold">
                Authentication Results
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                {["SPF", "DKIM", "DMARC"].map((method) => {
                  const check = analysis.authChecks.find(
                    (item) => item.method === method
                  );

                  const passed =
                    check?.result === "pass" ||
                    check?.result === "bestguesspass";

                  return (
                    <div
                      key={method}
                      className="rounded-xl border border-white/10 bg-[#08060D] p-4"
                    >
                      <p className="text-sm text-gray-400">{method}</p>
                      <p
                        className={`mt-2 text-lg font-bold ${
                          !check
                            ? "text-gray-400"
                            : passed
                              ? "text-green-300"
                              : "text-yellow-300"
                        }`}
                      >
                        {check?.result?.toUpperCase() ?? "NOT FOUND"}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500">
                These results are read from the supplied
                Authentication-Results fields. The tool cannot independently
                verify which mail server added them or cryptographically
                validate SPF, DKIM, or DMARC from pasted headers alone.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <h2 className="mb-5 text-xl font-bold">
                Security Findings
              </h2>

              <div className="space-y-4">
                {analysis.findings.map((finding, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-white/10 bg-[#08060D] p-4"
                  >
                    <div className="flex items-center gap-2">
                      {finding.level === "high" ? (
                        <AlertTriangle className="h-5 w-5 text-red-400" />
                      ) : finding.level === "medium" ? (
                        <CircleHelp className="h-5 w-5 text-yellow-300" />
                      ) : (
                        <CheckCircle2 className="h-5 w-5 text-[#64E9F5]" />
                      )}

                      <h3 className="font-semibold">{finding.title}</h3>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-gray-400">
                      {finding.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <h2 className="mb-4 text-xl font-bold">
                Received Server Information
              </h2>

              {analysis.received.length ? (
                <div className="space-y-3">
                  {analysis.received.map((server, index) => (
                    <div
                      key={index}
                      className="rounded-xl bg-[#08060D] p-4"
                    >
                      <p className="mb-2 text-xs font-semibold text-[#64E9F5]">
                        Received entry {index + 1}
                      </p>
                      <p className="break-words font-mono text-sm leading-6 text-gray-300">
                        {server}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">
                  No Received entries were found.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-5">
              <div className="flex gap-3">
                <AlertTriangle className="h-6 w-6 shrink-0 text-yellow-300" />
                <div>
                  <h3 className="font-bold text-yellow-200">
                    Important Security Notice
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-gray-300">
                    This is a preliminary header assessment, not a guarantee
                    that an email is safe or malicious. Header fields can be
                    forged, and authentication passing does not rule out
                    phishing or compromised sender accounts. Do not click
                    suspicious links or open unexpected attachments.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-sm text-gray-500">
          HEXGUARD — Email Security Analysis
          <p className="mt-2 text-xs text-[#64E9F5]">
            Your Digital Safety Companion
          </p>
        </footer>
      </div>
    </main>
  );
}
