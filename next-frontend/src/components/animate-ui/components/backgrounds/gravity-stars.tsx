"use client";

import type { ReactNode } from "react";
import { AntigravityBg } from "@/components/AntigravityBg";

type Props = {
  className?: string;
  children?: ReactNode;
};

/**
 * Theme-matched gravity stars background used across dark LF pages.
 * Keeps visual language aligned with the yellow/black product palette.
 */
export function GravityStarsBackground({ className = "", children }: Props) {
  return (
    <div className={["pointer-events-none absolute inset-0 overflow-hidden", className].join(" ")}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(250,204,21,0.28),_transparent_54%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_rgba(245,158,11,0.2),_transparent_60%)]" />
      <div className="absolute inset-0 opacity-90">
        <AntigravityBg
          mode="dark"
          variant="dots"
          dotsOptions={{ size: 4, spacing: 32, showLines: false }}
          paletteOverride={["#FACC15", "#FDE047", "#F59E0B", "#FB923C", "#FBBF24"]}
        />
      </div>
      <div className="absolute inset-0 opacity-45 mix-blend-screen blur-[0.35px]">
        <AntigravityBg mode="dark" paletteOverride={["#FCD34D", "#F59E0B", "#FACC15", "#FDBA74", "#FDE68A"]} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_54%,_rgba(5,8,15,0.42)_100%)]" />
      {children ? <div className="pointer-events-auto relative z-10">{children}</div> : null}
    </div>
  );
}

