"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { useHexLanguage, type Language } from "./hex-language";

export function FeatureFrame({ title, subtitle, children }: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const { language, setLanguage, t } = useHexLanguage();

  return (
    <main className="min-h-screen bg-[#040206] px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <Link href="/" className="flex items-center gap-3">
            <ShieldCheck className="text-[#64E9F5]" size={32} />
            <span className="font-black tracking-[0.18em]">HEX<span className="text-[#64E9F5]">GUARD</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <label htmlFor="hex-language" className="text-xs text-white/50">{t("language")}</label>
            <select id="hex-language" value={language} onChange={(event) => setLanguage(event.target.value as Language)}
              className="rounded-lg border border-white/15 bg-[#10091a] px-3 py-2 text-sm text-white">
              <option value="en">{t("english")}</option>
              <option value="ur">{t("urdu")}</option>
              <option value="roman">{t("roman")}</option>
            </select>
            <Link href="/" className="rounded-lg border border-[#64E9F5]/30 px-3 py-2 text-sm text-[#64E9F5]">{t("home")}</Link>
          </div>
        </header>
        <section className="mb-8">
          <p className="mb-2 text-xs font-bold tracking-[0.25em] text-[#64E9F5]">HEX-GUARD SECURITY CENTER</p>
          <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/55">{subtitle}</p>
        </section>
        {children}
        <p className="mt-10 border-t border-white/10 pt-5 text-xs text-white/40">{t("privacy")}</p>
      </div>
    </main>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-7">{children}</section>;
}

export const fieldClass = "w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-[#64E9F5]";
export const buttonClass = "rounded-xl bg-[#64E9F5] px-5 py-3 text-sm font-bold text-[#040206] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50";
