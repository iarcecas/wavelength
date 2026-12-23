"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { HelpCircle } from "lucide-react";

interface InfoTooltipProps {
  text: string;
  title?: string;
  className?: string;
}

export function InfoTooltip({
  text,
  title,
  className = "",
}: InfoTooltipProps) {
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    below: boolean;
  } | null>(null);

  const openFromEl = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const clampedLeft = Math.max(
      140,
      Math.min(vw - 140, rect.left + rect.width / 2)
    );
    const below = rect.top < 120;
    setPos({
      left: clampedLeft,
      top: below ? rect.bottom + 8 : rect.top - 8,
      below,
    });
  };

  const tooltipPortal =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {pos && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.13, ease: "easeOut" }}
                className={`pointer-events-none fixed z-[9999] w-64 -translate-x-1/2 rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2.5 text-left text-[11px] font-normal normal-case leading-relaxed tracking-normal text-[#E4E4E7] shadow-2xl shadow-black/90 ${
                  pos.below ? "" : "-translate-y-full"
                }`}
                style={{ left: pos.left, top: pos.top }}
              >
                {title && (
                  <div className="mb-0.5 font-semibold text-[#FAFAFA]">
                    {title}
                  </div>
                )}
                <div>{text}</div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={title ? `${title}: ${text}` : text}
      onClick={(e) => {
        e.stopPropagation();
        if (pos) setPos(null);
        else openFromEl(e.currentTarget);
      }}
      onMouseEnter={(e) => openFromEl(e.currentTarget)}
      onMouseLeave={() => setPos(null)}
      onFocus={(e) => openFromEl(e.currentTarget)}
      onBlur={() => setPos(null)}
      className={`inline-flex cursor-help items-center align-middle text-[#71717A] transition-colors hover:text-[#22E58B] focus:text-[#22E58B] focus:outline-none ${className}`}
    >
      <HelpCircle className="h-3.5 w-3.5" />
      {tooltipPortal}
    </span>
  );
}
