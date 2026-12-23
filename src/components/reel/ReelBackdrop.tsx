"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type ThermalVariant =
  | "warp-streaks"
  | "liquid-ripples"
  | "edge-blooms"
  | "thermal-globe";

export interface SlideTheme {
  id: string;
  name: string;
  variant: ThermalVariant;
  accent: string;
  secondary: string;
}

export const SLIDE_THEMES: SlideTheme[] = [
  { id: "scale", name: "Scale", variant: "warp-streaks", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "top-artist", name: "Top Artist", variant: "liquid-ripples", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "top-song", name: "Top Song", variant: "edge-blooms", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "peak-intensity", name: "Peak Intensity", variant: "thermal-globe", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "rhythm", name: "Rhythm", variant: "edge-blooms", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "extremes", name: "Extremes", variant: "thermal-globe", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "eras", name: "Eras", variant: "liquid-ripples", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "roast", name: "Archetype", variant: "warp-streaks", accent: "#C8C6FF", secondary: "#DFDDFF" },
  { id: "poster", name: "Poster", variant: "liquid-ripples", accent: "#C8C6FF", secondary: "#DFDDFF" },
];

function ThermalSvgDefs() {
  return (
    <defs>
      {/* Signature Spotify Wrapped thermal iridescent multi-stop gradients */}
      <radialGradient id="thermalGlobeGrad" cx="42%" cy="55%" r="58%">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="28%" stopColor="#FACC15" />
        <stop offset="52%" stopColor="#A3E635" />
        <stop offset="72%" stopColor="#E0F2FE" />
        <stop offset="88%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#4C2A85" />
      </radialGradient>

      <radialGradient id="thermalGoldCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="35%" stopColor="#FDE047" />
        <stop offset="58%" stopColor="#A3E635" />
        <stop offset="76%" stopColor="#E0F2FE" />
        <stop offset="90%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="rgba(76,42,133,0)" />
      </radialGradient>

      <linearGradient id="thermalRippleA" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4C2A85" />
        <stop offset="24%" stopColor="#3B82F6" />
        <stop offset="46%" stopColor="#F0F9FF" />
        <stop offset="66%" stopColor="#A3E635" />
        <stop offset="86%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>

      <linearGradient id="thermalRippleB" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#A3E635" />
        <stop offset="32%" stopColor="#E0F2FE" />
        <stop offset="62%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#4C2A85" />
      </linearGradient>

      <radialGradient id="violetMistBottom" cx="50%" cy="100%" r="65%">
        <stop offset="0%" stopColor="rgba(108, 78, 198, 0.44)" />
        <stop offset="55%" stopColor="rgba(76, 42, 133, 0.22)" />
        <stop offset="100%" stopColor="rgba(19, 18, 24, 0)" />
      </radialGradient>

      <radialGradient id="globeHalo" cx="50%" cy="32%" r="48%">
        <stop offset="0%" stopColor="rgba(139, 92, 246, 0.42)" />
        <stop offset="65%" stopColor="rgba(76, 42, 133, 0.16)" />
        <stop offset="100%" stopColor="rgba(19, 18, 24, 0)" />
      </radialGradient>

      <filter id="thermalBlurSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="8" />
      </filter>

      <filter id="thermalBlurHeavy" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="20" />
      </filter>
    </defs>
  );
}

function ThermalCanvas({
  variant,
  reduced,
}: {
  variant: ThermalVariant;
  reduced: boolean;
}) {
  switch (variant) {
    // Reference Card 1 — Top-peeking thermal globe with soft violet aura
    case "thermal-globe":
      return (
        <svg
          viewBox="0 0 440 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <ThermalSvgDefs />
          {/* Violet atmospheric halo behind globe */}
          <ellipse cx="220" cy="110" rx="260" ry="200" fill="url(#globeHalo)" />

          {/* Dark sphere peeking from top edge */}
          <circle cx="220" cy="-12" r="218" fill="#101014" />

          {/* Clipped thermal continents / heat blobs inside the globe */}
          <clipPath id="globeClip">
            <circle cx="220" cy="-12" r="216" />
          </clipPath>
          <motion.g
            clipPath="url(#globeClip)"
            animate={reduced ? undefined : { x: [-6, 8, -6] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* Upper-left green/white/blue thermal landmass */}
            <path
              d="M70 -40 C 125 25, 115 95, 165 130 C 195 152, 232 140, 222 92 C 212 42, 255 15, 225 -50 Z"
              fill="url(#thermalRippleB)"
              filter="url(#thermalBlurSoft)"
              opacity="0.92"
            />
            <path
              d="M115 10 C 145 45, 138 92, 168 112 C 188 124, 205 110, 198 78 C 192 48, 175 18, 115 10 Z"
              fill="url(#thermalGoldCore)"
              opacity="0.65"
            />

            {/* Lower-right glowing amber/gold/lime thermal landmass */}
            <path
              d="M235 90 C 265 40, 345 30, 392 85 C 430 130, 385 215, 310 205 C 250 196, 215 140, 235 90 Z"
              fill="url(#thermalGlobeGrad)"
              filter="url(#thermalBlurSoft)"
              opacity="0.95"
            />
            <path
              d="M268 105 C 292 72, 342 68, 366 105 C 384 132, 354 176, 310 168 C 272 162, 252 132, 268 105 Z"
              fill="#FACC15"
              filter="url(#thermalBlurSoft)"
              opacity="0.72"
            />
            <path
              d="M292 118 C 306 100, 334 98, 346 118 C 354 132, 338 152, 314 148 C 296 144, 284 132, 292 118 Z"
              fill="#F59E0B"
              filter="url(#thermalBlurSoft)"
              opacity="0.82"
            />
          </motion.g>

          {/* Subtle glowing rim */}
          <circle
            cx="220"
            cy="-12"
            r="217"
            fill="none"
            stroke="rgba(200,198,255,0.22)"
            strokeWidth="1.5"
          />

          {/* Bottom violet mist */}
          <rect x="0" y="340" width="440" height="420" fill="url(#violetMistBottom)" />
        </svg>
      );

    // Reference Card 2 — Top liquid iridescent chrome/thermal ripples framing centered portrait
    case "liquid-ripples":
      return (
        <svg
          viewBox="0 0 440 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <ThermalSvgDefs />
          {/* Soft violet halo behind top ripples */}
          <ellipse cx="220" cy="150" rx="260" ry="200" fill="url(#globeHalo)" opacity="0.85" />

          {/* Sweeping liquid chrome/thermal wave bands across top half */}
          <motion.g
            animate={reduced ? undefined : { y: [-4, 6, -4] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M-60 95 C 40 -20, 140 165, 240 50 C 330 -50, 410 110, 500 20"
              fill="none"
              stroke="url(#thermalRippleA)"
              strokeWidth="44"
              strokeLinecap="round"
              filter="url(#thermalBlurSoft)"
              opacity="0.88"
            />
            <path
              d="M-60 185 C 55 85, 130 250, 235 135 C 330 30, 405 185, 500 105"
              fill="none"
              stroke="url(#thermalRippleB)"
              strokeWidth="36"
              strokeLinecap="round"
              filter="url(#thermalBlurSoft)"
              opacity="0.82"
            />
            <path
              d="M-60 265 C 40 180, 145 315, 245 215 C 340 120, 415 265, 500 190"
              fill="none"
              stroke="url(#thermalRippleA)"
              strokeWidth="22"
              strokeLinecap="round"
              filter="url(#thermalBlurSoft)"
              opacity="0.65"
            />
            {/* Crisp white-cyan sheen edges */}
            <path
              d="M-60 95 C 40 -20, 140 165, 240 50 C 330 -50, 410 110, 500 20"
              fill="none"
              stroke="rgba(240,249,255,0.55)"
              strokeWidth="2.5"
            />
            <path
              d="M-60 185 C 55 85, 130 250, 235 135 C 330 30, 405 185, 500 105"
              fill="none"
              stroke="rgba(240,249,255,0.4)"
              strokeWidth="2"
            />
          </motion.g>

          {/* Soft dark fade into matte charcoal lower half */}
          <linearGradient id="rippleFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#131218" stopOpacity="0" />
            <stop offset="46%" stopColor="#131218" stopOpacity="0.82" />
            <stop offset="68%" stopColor="#131218" stopOpacity="1" />
          </linearGradient>
          <rect x="0" y="160" width="440" height="320" fill="url(#rippleFade)" />

          {/* Bottom violet mist */}
          <rect x="0" y="340" width="440" height="420" fill="url(#violetMistBottom)" />
        </svg>
      );

    // Reference Card 3 — Radial violet/cobalt/thermal light-speed streaks bursting from center
    case "warp-streaks":
      return (
        <svg
          viewBox="0 0 440 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <ThermalSvgDefs />
          {/* Ambient cobalt-violet center glow */}
          <radialGradient id="warpGlow" cx="50%" cy="46%" r="58%">
            <stop offset="0%" stopColor="rgba(19, 18, 24, 0.9)" />
            <stop offset="45%" stopColor="rgba(59, 130, 246, 0.25)" />
            <stop offset="80%" stopColor="rgba(76, 42, 133, 0.35)" />
            <stop offset="100%" stopColor="rgba(19, 18, 24, 0.6)" />
          </radialGradient>
          <rect x="0" y="0" width="440" height="760" fill="url(#warpGlow)" />

          {/* Radial light-speed streaks */}
          <motion.g
            animate={reduced ? undefined : { scale: [1, 1.06, 1], opacity: [0.82, 1, 0.82] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "220px 350px" }}
          >
            {Array.from({ length: 24 }).map((_, i) => {
              const deg = i * 15;
              const rad = (deg * Math.PI) / 180;
              const r1 = i % 3 === 0 ? 118 : 148;
              const r2 = i % 2 === 0 ? 480 : 380;
              const x1 = 220 + Math.cos(rad) * r1;
              const y1 = 350 + Math.sin(rad) * r1;
              const x2 = 220 + Math.cos(rad) * r2;
              const y2 = 350 + Math.sin(rad) * r2;
              const isThermal = i === 2 || i === 13 || i === 19;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isThermal
                      ? "url(#thermalRippleA)"
                      : i % 2 === 0
                      ? "rgba(139, 92, 246, 0.58)"
                      : "rgba(96, 165, 250, 0.44)"
                  }
                  strokeWidth={isThermal ? 18 : i % 3 === 0 ? 14 : 6}
                  strokeLinecap="round"
                  filter={isThermal ? "url(#thermalBlurSoft)" : "url(#thermalBlurSoft)"}
                />
              );
            })}
            {/* Small glowing star specks like Card 3 */}
            <circle cx="96" cy="236" r="2.5" fill="#FDE68A" opacity="0.85" />
            <circle cx="352" cy="492" r="2" fill="#E0F2FE" opacity="0.8" />
            <circle cx="318" cy="184" r="2" fill="#C8C6FF" opacity="0.7" />
          </motion.g>

          {/* Dark center pocket so stacked periwinkle numbers read effortlessly */}
          <radialGradient id="warpCenter" cx="50%" cy="46%" r="36%">
            <stop offset="0%" stopColor="rgba(19, 18, 24, 0.92)" />
            <stop offset="68%" stopColor="rgba(19, 18, 24, 0.55)" />
            <stop offset="100%" stopColor="rgba(19, 18, 24, 0)" />
          </radialGradient>
          <rect x="0" y="0" width="440" height="760" fill="url(#warpCenter)" />

          {/* Bottom violet mist */}
          <rect x="0" y="340" width="440" height="420" fill="url(#violetMistBottom)" />
        </svg>
      );

    // Reference Card 4 — Molten thermal blobs creeping in from left & right edges
    case "edge-blooms":
    default:
      return (
        <svg
          viewBox="0 0 440 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <ThermalSvgDefs />

          {/* Left edge thermal bloom */}
          <motion.g
            animate={reduced ? undefined : { y: [-8, 8, -8] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M-30 165 C 40 160, 72 225, 42 290 C 12 352, 62 395, 40 460 C 20 515, -35 510, -45 450 Z"
              fill="url(#thermalRippleA)"
              filter="url(#thermalBlurSoft)"
              opacity="0.88"
            />
            <path
              d="M-24 220 C 18 220, 32 260, 14 298 C -6 335, 28 380, 12 425 L-35 415 Z"
              fill="#F59E0B"
              filter="url(#thermalBlurSoft)"
              opacity="0.6"
            />
          </motion.g>

          {/* Right edge thermal bloom */}
          <motion.g
            animate={reduced ? undefined : { y: [8, -8, 8] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M475 185 C 402 180, 368 250, 398 318 C 428 385, 372 440, 402 505 C 425 555, 480 545, 490 480 Z"
              fill="url(#thermalRippleB)"
              filter="url(#thermalBlurSoft)"
              opacity="0.86"
            />
            <path
              d="M465 250 C 422 252, 405 292, 424 328 C 446 370, 406 418, 426 462 L480 452 Z"
              fill="#FACC15"
              filter="url(#thermalBlurSoft)"
              opacity="0.58"
            />
          </motion.g>

          {/* Soft violet radial halo behind center (zero hard edge seam) */}
          <radialGradient id="edgeCenterHalo" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="rgba(108, 78, 198, 0.22)" />
            <stop offset="65%" stopColor="rgba(76, 42, 133, 0.08)" />
            <stop offset="100%" stopColor="rgba(19, 18, 24, 0)" />
          </radialGradient>
          <rect x="0" y="0" width="440" height="760" fill="url(#edgeCenterHalo)" />

          {/* Bottom violet mist */}
          <rect x="0" y="340" width="440" height="420" fill="url(#violetMistBottom)" />
        </svg>
      );
  }
}

interface ReelBackdropProps {
  theme: SlideTheme;
  bgArtUrl?: string | null;
}

export function ReelBackdrop({ theme }: ReelBackdropProps) {
  const prefersReduced = useReducedMotion() ?? false;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#131218]"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={theme.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="absolute inset-0"
        >
          <ThermalCanvas variant={theme.variant} reduced={prefersReduced} />
        </motion.div>
      </AnimatePresence>

      {/* Tactile monochrome analog film grain matching the Wrapped reference */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.28] mix-blend-soft-light"
        aria-hidden
      >
        <filter id="wrapped-thermal-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="1.65" intercept="-0.32" />
            <feFuncG type="linear" slope="1.65" intercept="-0.32" />
            <feFuncB type="linear" slope="1.65" intercept="-0.32" />
          </feComponentTransfer>
        </filter>
        <rect width="100%" height="100%" filter="url(#wrapped-thermal-grain)" />
      </svg>
      {/* Subtle bright grain sparkle pass so grain reads across bright aurora waves too */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.075] mix-blend-screen"
        aria-hidden
      >
        <rect width="100%" height="100%" filter="url(#wrapped-thermal-grain)" />
      </svg>
    </div>
  );
}
