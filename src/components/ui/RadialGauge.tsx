"use client";

import { motion } from "motion/react";

interface RadialGaugeProps {
  value: number; // 0..100
  label: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  sublabel?: string;
}

export function RadialGauge({
  value,
  label,
  size = 112,
  strokeWidth = 9,
  color = "#22E58B",
  sublabel,
}: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const targetOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular-nums text-2xl font-bold tracking-tight text-[#FAFAFA]">
            {Math.round(clamped)}
          </span>
          {sublabel && (
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
              {sublabel}
            </span>
          )}
        </div>
      </div>
      <span className="text-xs font-medium text-[#A1A1AA]">{label}</span>
    </div>
  );
}
