"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";

type BackToDashboardProps = {
  href?: string;
  label?: string;
  className?: string;
  accentColor?: string;
  borderColor?: string;
  bgColor?: string;
  textColor?: string;
  showDashboardIcon?: boolean;
};

export default function BackToDashboard({
  href = "/dashboard",
  label = "Back to Dashboard",
  className = "",
  accentColor,
  borderColor,
  bgColor,
  textColor,
  showDashboardIcon = true,
}: BackToDashboardProps) {
  const customStyle = {
    ...(accentColor ? { color: accentColor } : {}),
    ...(borderColor ? { borderColor } : {}),
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(textColor ? { color: textColor } : {}),
  };

  return (
    <Link
      href={href}
      style={Object.keys(customStyle).length > 0 ? customStyle : undefined}
      className={`hg-slide-right hg-btn group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white/90 shadow-lg shadow-black/20 backdrop-blur-xl hover:border-white/35 hover:bg-white/[0.12] ${className}`}
    >
      <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
      {showDashboardIcon && (
        <LayoutDashboard className="h-3.5 w-3.5 opacity-80 transition-transform duration-300 group-hover:scale-110" />
      )}
      <span>{label}</span>
    </Link>
  );
}
