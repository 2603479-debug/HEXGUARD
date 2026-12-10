"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Language = "en" | "ur" | "roman";

const dictionary: Record<Language, Record<string, string>> = {
  en: {
    home:"Home", language:"Language", english:"English", urdu:"اردو", roman:"Roman Urdu",
    privacy:"Your data stays in your browser unless you explicitly choose to upload it.",
    back:"Back to HEX-GUARD", loading:"Loading...",
  },
  ur: {
    home:"صفحۂ اول", language:"زبان", english:"English", urdu:"اردو", roman:"رومن اردو",
    privacy:"آپ کا ڈیٹا براؤزر میں رہتا ہے، جب تک آپ خود اسے اپ لوڈ نہ کریں۔",
    back:"HEX-GUARD پر واپس جائیں", loading:"لوڈ ہو رہا ہے...",
  },
  roman: {
    home:"Home", language:"Zabaan", english:"English", urdu:"Urdu", roman:"Roman Urdu",
    privacy:"Aap ka data browser mein rehta hai jab tak aap khud upload na karein.",
    back:"HEX-GUARD par wapas", loading:"Load ho raha hai...",
  },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("hexguard-language");
    if (saved === "ur" || saved === "roman" || saved === "en") setLanguageState(saved);
  }, []);

  function setLanguage(next: Language) {
    setLanguageState(next);
    window.localStorage.setItem("hexguard-language", next);
    document.documentElement.lang = next === "ur" ? "ur" : "en";
    document.documentElement.dir = next === "ur" ? "rtl" : "ltr";
  }

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key: string) => dictionary[language][key] ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useHexLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useHexLanguage must be used inside LanguageProvider");
  return context;
}
