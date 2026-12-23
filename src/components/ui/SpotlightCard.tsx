"use client";

import { useCallback, useRef } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: "mint" | "coral" | "amber";
  onClick?: () => void;
}

const ACCENT_RGB: Record<NonNullable<SpotlightCardProps["accent"]>, string> = {
  mint: "34, 229, 139",
  coral: "255, 107, 107",
  amber: "245, 166, 35",
};

export function SpotlightCard({
  children,
  className = "",
  accent = "mint",
  onClick,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rgb = ACCENT_RGB[accent];

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    el.style.setProperty("--spot-opacity", "1");
  }, []);

  const handleMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--spot-opacity", "0");
  }, []);

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`group relative rounded-2xl border border-white/[0.08] bg-[#111114] transition-colors duration-200 ${
        onClick ? "cursor-pointer hover:border-white/[0.15]" : ""
      } ${className}`}
      style={
        {
          "--mx": "50%",
          "--my": "50%",
          "--spot-opacity": "0",
        } as React.CSSProperties
      }
    >
      {/* Subtle cursor-tracking radial spotlight (clipped independently so popovers can overflow) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
      >
        <div
          className="absolute -inset-px rounded-2xl transition-opacity duration-300"
          style={{
            opacity: "var(--spot-opacity)",
            background: `radial-gradient(280px circle at var(--mx) var(--my), rgba(${rgb}, 0.045), transparent 65%)`,
          }}
        />
        <div
          className="absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            opacity: "var(--spot-opacity)",
            background: `radial-gradient(180px circle at var(--mx) var(--my), rgba(${rgb}, 0.02), transparent 60%)`,
          }}
        />
      </div>
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
