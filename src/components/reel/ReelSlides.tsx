"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, RotateCcw } from "lucide-react";
import type { HighlightReelCompositionProps } from "@/lib/reelSchemas";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import type { SlideTheme } from "./ReelBackdrop";
import {
  POSTER_THEMES,
  downloadPosterPng,
  type PosterTheme,
} from "./ReelCardCanvas";

function ReelImg({
  url,
  name,
  className,
  circle = false,
}: {
  url: string | null | undefined;
  name: string;
  className: string;
  circle?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  if (!url || failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-[#6C4EC6]/45 to-[#131218] font-black text-[#DFDDFF] ${
          circle ? "rounded-full" : "rounded-md"
        } ${className}`}
      >
        {initials || "?"}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 object-cover ${
        circle ? "rounded-full" : "rounded-md"
      } ${className}`}
    />
  );
}

/** Signature tiny outlined top badge + understated bottom corner footer */
function SlideChrome({
  periodLabel,
  children,
}: {
  periodLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col justify-between py-2">
      {/* Top tiny outlined rectangular badge with subtle backing for bright waves */}
      <div className="flex justify-center pt-1">
        <span className="border border-[#C8C6FF]/45 bg-[#131218]/65 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#DFDDFF] backdrop-blur-sm">
          WAVELENGTH
        </span>
      </div>

      {/* Main open canvas content */}
      <div className="my-auto flex flex-1 flex-col justify-center py-4">
        {children}
      </div>

      {/* Understated bottom corner footer */}
      <div className="flex items-center justify-between pt-1 text-[10px] font-semibold tracking-wider text-[#C8C6FF]/65">
        <span className="inline-flex items-center gap-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/wavelength-logo.png"
            alt=""
            className="h-3.5 w-3.5 object-contain opacity-90"
          />
          Wavelength
        </span>
        <span className="uppercase opacity-80">WRAPPED · {periodLabel}</span>
      </div>
    </div>
  );
}

interface SlideProps {
  data: HighlightReelCompositionProps;
  theme: SlideTheme;
  onReplay?: () => void;
  onClose?: () => void;
  onPosterThemeChange?: (theme: PosterTheme) => void;
  posterTheme?: PosterTheme;
}

// ============================================================
// SLIDE 1 — SCALE (Reference Card 3: stacked giant numbers over warp streaks)
// ============================================================
export function ScaleSlide({ data }: SlideProps) {
  const [unit, setUnit] = useState<"min" | "hrs" | "days">("min");
  const heroValue =
    unit === "min"
      ? data.totalMinutes
      : unit === "hrs"
      ? data.totalHours
      : data.totalDays;

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="flex flex-col items-center justify-center gap-8 text-center">
        {/* Tap-to-switch total listening time */}
        <motion.button
          type="button"
          onClick={() =>
            setUnit((u) => (u === "min" ? "hrs" : u === "hrs" ? "days" : "min"))
          }
          whileTap={{ scale: 0.96 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="cursor-pointer focus:outline-none"
          title="Tap to switch minutes / hours / days"
        >
          <div className="tabular-nums text-6xl font-black leading-none tracking-tight text-[#C8C6FF] drop-shadow-[0_0_24px_rgba(200,198,255,0.22)]">
            <AnimatedNumber
              value={heroValue}
              formatter={(v) =>
                unit === "days" ? v.toFixed(1) : Math.round(v).toLocaleString()
              }
            />
          </div>
          <div className="mt-1.5 text-xs font-medium tracking-wide text-[#DFDDFF]/75">
            {unit === "min" ? "Minutes" : unit === "hrs" ? "Hours" : "Full Days"}{" "}
            listened · tap to switch
          </div>
        </motion.button>

        {/* Total Plays */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.45 }}
        >
          <div className="tabular-nums text-6xl font-black leading-none tracking-tight text-[#C8C6FF]">
            {data.totalPlays.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs font-medium tracking-wide text-[#DFDDFF]/75">
            Total Plays
          </div>
        </motion.div>

        {/* Longest Streak */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.45 }}
        >
          <div className="tabular-nums text-6xl font-black leading-none tracking-tight text-[#C8C6FF]">
            {data.longestStreakDays}d
          </div>
          <div className="mt-1.5 text-xs font-medium tracking-wide text-[#DFDDFF]/75">
            Longest Daily Streak
          </div>
        </motion.div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 2 — #1 ARTIST (Reference Card 2: liquid ripples + circle portrait + open 2x2)
// ============================================================
export function TopArtistSlide({ data }: SlideProps) {
  const [revealed, setRevealed] = useState(false);
  const [showRunners, setShowRunners] = useState(false);
  const top1 = data.topArtists[0];

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <AnimatePresence mode="wait">
        {!revealed ? (
          <motion.div
            key="teaser"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            className="flex flex-col items-center justify-center text-center"
          >
            <div className="text-xs font-medium tracking-wider text-[#DFDDFF]/70">
              Your #1 Artist
            </div>
            <motion.button
              type="button"
              onClick={() => setRevealed(true)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="mt-6 flex h-44 w-44 cursor-pointer flex-col items-center justify-center rounded-full border border-[#C8C6FF]/50 bg-[#131218]/60 shadow-[0_0_50px_rgba(139,92,246,0.35)] backdrop-blur-sm"
            >
              <motion.span
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#C8C6FF]"
              >
                Tap to reveal
              </motion.span>
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="revealed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center text-center"
          >
            {/* Large centered circular portrait with soft lavender glow */}
            <motion.div
              initial={{ scale: 0.78, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="rounded-full p-0.5 shadow-[0_0_55px_rgba(200,198,255,0.3)] ring-1 ring-[#C8C6FF]/40"
            >
              <ReelImg
                url={top1?.artworkUrl}
                name={top1?.name ?? "?"}
                circle
                className="h-44 w-44 text-5xl"
              />
            </motion.div>

            <h3 className="mt-6 text-lg font-extrabold uppercase tracking-[0.14em] text-[#DFDDFF]">
              {top1?.name ?? "—"}
            </h3>

            {!showRunners && top1 ? (
              <div className="mt-6 grid w-full max-w-[290px] grid-cols-2 gap-x-6 gap-y-6 text-center">
                <div>
                  <div className="tabular-nums text-4xl font-black tracking-tight text-[#C8C6FF]">
                    {Math.round(top1.ms / 60000).toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[#DFDDFF]/70">
                    Minutes
                  </div>
                </div>
                <div>
                  <div className="tabular-nums text-4xl font-black tracking-tight text-[#C8C6FF]">
                    {top1.plays.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[#DFDDFF]/70">
                    Plays
                  </div>
                </div>
                <div>
                  <div className="tabular-nums text-4xl font-black tracking-tight text-[#C8C6FF]">
                    {top1.uniqueDays.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[#DFDDFF]/70">
                    Days
                  </div>
                </div>
                <div>
                  <div className="tabular-nums text-4xl font-black tracking-tight text-[#C8C6FF]">
                    #1
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[#DFDDFF]/70">
                    Rank
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 w-full max-w-[300px] divide-y divide-dotted divide-[#C8C6FF]/25">
                {data.topArtists.slice(1, 5).map((a, idx) => (
                  <div
                    key={a.name}
                    className="flex items-center justify-between gap-3 py-2 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="tabular-nums w-4 text-xs font-bold text-[#C8C6FF]/70">
                        {idx + 2}
                      </span>
                      <ReelImg
                        url={a.artworkUrl}
                        name={a.name}
                        circle
                        className="h-6 w-6 text-[9px]"
                      />
                      <span className="truncate text-sm font-bold text-[#DFDDFF]">
                        {a.name}
                      </span>
                    </div>
                    <span className="tabular-nums shrink-0 text-xs text-[#C8C6FF]/75">
                      {Math.round(a.ms / 60000).toLocaleString()} min
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowRunners((s) => !s)}
              className="mt-6 cursor-pointer border-b border-dotted border-[#C8C6FF]/45 pb-0.5 text-[11px] font-semibold tracking-wider text-[#C8C6FF]/85 transition-opacity hover:opacity-100"
            >
              {showRunners ? "Show #1 stats" : "View #2–#5 artists"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 3 — #1 SONG & ALBUM (Reference Card 4: edge blooms + centered cover + big stat)
// ============================================================
export function TopTrackAlbumSlide({ data }: SlideProps) {
  const topTrack = data.topTracks[0];
  const topAlbum = data.topAlbums[0];

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="flex flex-col items-center text-center">
        {topTrack && (
          <>
            <div className="text-xs font-medium text-[#DFDDFF]/75">Top song</div>
            <h3 className="mt-1 max-w-full truncate text-xl font-black uppercase tracking-[0.06em] text-[#DFDDFF]">
              {topTrack.name}
            </h3>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="mt-5 shadow-[0_18px_50px_rgba(0,0,0,0.65)] ring-1 ring-white/15"
            >
              <ReelImg
                url={topTrack.artworkUrl}
                name={topTrack.name}
                className="h-44 w-56 rounded-sm text-3xl"
              />
            </motion.div>

            <div className="mt-6 text-xs font-medium text-[#DFDDFF]/75">
              {topTrack.artist}
            </div>
            <div className="tabular-nums mt-1 text-5xl font-black tracking-tight text-[#C8C6FF]">
              {topTrack.plays.toLocaleString()}
            </div>
            <div className="mt-0.5 text-xs font-medium text-[#DFDDFF]/70">
              plays · {Math.round(topTrack.ms / 60000).toLocaleString()} min
            </div>
          </>
        )}

        {topAlbum && (
          <div className="mt-7 w-full max-w-[290px] border-t border-dotted border-[#C8C6FF]/28 pt-5">
            <div className="text-[11px] font-medium text-[#DFDDFF]/65">
              Top album
            </div>
            <div className="mt-1 truncate text-sm font-extrabold uppercase tracking-wider text-[#C8C6FF]">
              {topAlbum.album}
            </div>
            <div className="mt-0.5 truncate text-xs text-[#DFDDFF]/65">
              {topAlbum.artist} · {Math.round(topAlbum.ms / 60000).toLocaleString()} min
            </div>
          </div>
        )}
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 4 — PEAK INTENSITY (Reference Card 1: thermal globe + dotted-divider list)
// ============================================================
export function PeakObsessionSlide({ data }: SlideProps) {
  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="mt-14 flex flex-col items-center text-center">
        <div className="text-xs font-medium tracking-wider text-[#DFDDFF]/75">
          Peak intensity
        </div>

        <div className="mt-4 w-full max-w-[320px] divide-y divide-dotted divide-[#C8C6FF]/30">
          {data.highestMinuteDay && (
            <div className="py-4">
              <div className="text-[11px] font-medium text-[#DFDDFF]/70">
                Biggest single day · {data.highestMinuteDay.dateLabel}
              </div>
              <div className="tabular-nums mt-1 text-4xl font-black tracking-tight text-[#C8C6FF]">
                {data.highestMinuteDay.minutes.toLocaleString()} min
              </div>
              <div className="mt-1 truncate text-xs uppercase tracking-wider text-[#DFDDFF]/80">
                {data.highestMinuteDay.topTrack}
              </div>
            </div>
          )}

          {data.topBinge && (
            <div className="py-4">
              <div className="text-[11px] font-medium text-[#DFDDFF]/70">
                24-hour loop record
              </div>
              <div className="tabular-nums mt-1 text-4xl font-black tracking-tight text-[#C8C6FF]">
                {data.topBinge.plays.toLocaleString()} plays
              </div>
              <div className="mt-1 truncate text-xs uppercase tracking-wider text-[#DFDDFF]/80">
                {data.topBinge.trackName}
              </div>
            </div>
          )}

          {data.loyaltyArtist && (
            <div className="py-4">
              <div className="text-[11px] font-medium text-[#DFDDFF]/70">
                Highest loyalty
              </div>
              <div className="mt-1 truncate text-3xl font-black uppercase tracking-wide text-[#C8C6FF]">
                {data.loyaltyArtist.name}
              </div>
              <div className="tabular-nums mt-1 text-xs text-[#DFDDFF]/80">
                {data.loyaltyArtist.uniqueDays.toLocaleString()} unique days
              </div>
            </div>
          )}
        </div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 5 — RHYTHM & SEASONS (Edge blooms + open typography)
// ============================================================
export function RhythmSeasonsSlide({ data }: SlideProps) {
  const topBucketIdx = data.timeOfDay.reduce(
    (bestIdx, b, idx, arr) => (b.pct > (arr[bestIdx]?.pct ?? -1) ? idx : bestIdx),
    0
  );
  const [activeTod, setActiveTod] = useState(topBucketIdx);
  const selectedTod = data.timeOfDay[activeTod] ?? data.timeOfDay[0];

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="flex flex-col items-center text-center">
        <div className="text-xs font-medium text-[#DFDDFF]/70">
          Peak listening hour
        </div>
        <div className="tabular-nums mt-1 text-5xl font-black tracking-tight text-[#C8C6FF]">
          {data.peakHourLabel}
        </div>

        {/* 4 sleek floating vertical bars */}
        <div className="mt-7 grid h-28 w-full max-w-[300px] grid-cols-4 items-end gap-3.5">
          {data.timeOfDay.map((b, idx) => {
            const active = idx === activeTod;
            const barH = Math.max(18, Math.min(100, b.pct * 2.1));
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveTod(idx)}
                className="flex h-full cursor-pointer flex-col items-center justify-end gap-2"
              >
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${barH}%` }}
                  transition={{ type: "spring", stiffness: 210, damping: 18 }}
                  className="w-full rounded-sm transition-opacity"
                  style={{
                    backgroundColor: active
                      ? "#C8C6FF"
                      : "rgba(200, 198, 255, 0.24)",
                  }}
                />
                <span
                  className={`text-[10px] font-semibold tracking-wider ${
                    active ? "text-[#DFDDFF]" : "text-[#DFDDFF]/70"
                  }`}
                >
                  {b.label.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="tabular-nums mt-2 text-xs text-[#C8C6FF]/90">
          {selectedTod?.label}: {selectedTod?.pct.toFixed(0)}% of your time
        </div>

        {/* Dotted divider + open 2x2 Seasons */}
        <div className="mt-6 grid w-full max-w-[300px] grid-cols-2 gap-x-6 gap-y-4 border-t border-dotted border-[#C8C6FF]/30 pt-5">
          {data.seasons.map((s) => (
            <div key={s.id} className="text-center">
              <div className="text-[10px] font-medium uppercase tracking-widest text-[#DFDDFF]/75">
                {s.label} · {s.pct.toFixed(0)}%
              </div>
              <div className="mt-0.5 truncate text-sm font-extrabold text-[#C8C6FF]">
                {s.topArtist}
              </div>
            </div>
          ))}
        </div>

        {/* Minimal Shuffle vs Linear line */}
        <div className="mt-6 flex items-center gap-4 border-t border-dotted border-[#C8C6FF]/25 pt-4 text-xs font-semibold text-[#DFDDFF]/80">
          <span className="tabular-nums">{data.shufflePct}% Shuffle</span>
          <span className="opacity-35">·</span>
          <span className="tabular-nums">{100 - data.shufflePct}% Linear</span>
        </div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 6 — DISCOVERY & EXTREMES (Thermal globe + clean open metrics)
// ============================================================
export function ExtremesSlide({ data }: SlideProps) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const discOffset =
    circumference * (1 - Math.min(100, Math.max(0, data.discoveryPct)) / 100);

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="mt-24 flex flex-col items-center text-center">
        {/* Discovery ring + Skip Rate side by side */}
        <div className="grid w-full max-w-[310px] grid-cols-2 items-center gap-4">
          <div className="flex flex-col items-center">
            <div className="relative h-24 w-24">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(200,198,255,0.16)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#C8C6FF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: discOffset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="tabular-nums text-2xl font-black text-[#C8C6FF]">
                  {data.discoveryPct.toFixed(0)}%
                </span>
              </div>
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-[#DFDDFF]/70">
              Discovery
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="tabular-nums text-5xl font-black leading-none text-[#C8C6FF]">
              {data.skipRate.toFixed(0)}%
            </div>
            <span className="mt-2 text-[11px] font-medium text-[#DFDDFF]/70">
              Skip rate
            </span>
          </div>
        </div>

        {/* Dotted divider stats */}
        <div className="mt-7 w-full max-w-[300px] divide-y divide-dotted divide-[#C8C6FF]/28 border-t border-dotted border-[#C8C6FF]/28">
          {data.longestSession && (
            <div className="py-3.5">
              <div className="text-[11px] font-medium text-[#DFDDFF]/65">
                Longest session
              </div>
              <div className="tabular-nums mt-0.5 text-xl font-black text-[#C8C6FF]">
                {data.longestSession.minutes.toLocaleString()} min
              </div>
            </div>
          )}

          {data.longestSilence && (
            <div className="py-3.5">
              <div className="text-[11px] font-medium text-[#DFDDFF]/65">
                Longest silence · {data.longestSilence.days.toFixed(0)} days
              </div>
              <div className="mt-1 truncate text-sm font-extrabold uppercase tracking-wide text-[#DFDDFF]">
                {data.longestSilence.comebackTrack}
              </div>
            </div>
          )}

          {data.travelSummary && (
            <div className="py-3.5 text-xs font-semibold text-[#C8C6FF]/85">
              {data.travelSummary.tripCount}{" "}
              {data.travelSummary.tripCount === 1 ? "trip" : "trips"} ·{" "}
              {data.travelSummary.topCountry}
            </div>
          )}
        </div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 7 — AI MUSICAL ERAS & VIBE (Liquid ripples + open editorial layout)
// ============================================================
export function AiErasVibeSlide({ data }: SlideProps) {
  const { musicalEras, vibeSynthesis } = data.aiStory;
  const [activeEra, setActiveEra] = useState(0);
  const currentEra = musicalEras[activeEra] ?? musicalEras[0];

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="mt-16 flex flex-col items-center text-center">
        <div className="text-xs font-medium text-[#DFDDFF]/70">
          Musical eras · {vibeSynthesis.tempoVibe}
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {musicalEras.map((era, idx) => {
            const active = idx === activeEra;
            return (
              <button
                key={`${era.name}-${idx}`}
                type="button"
                onClick={() => setActiveEra(idx)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                  active
                    ? "bg-[#C8C6FF] text-[#131218]"
                    : "border border-[#C8C6FF]/30 text-[#DFDDFF]/65 hover:text-[#DFDDFF]"
                }`}
              >
                {era.name}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {currentEra && (
            <motion.div
              key={currentEra.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mt-7 px-3"
            >
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#C8C6FF]/70">
                {currentEra.periodLabel}
              </div>
              <h3 className="mt-2 text-3xl font-black tracking-tight text-[#C8C6FF]">
                {currentEra.mood}
              </h3>
              <p className="mt-2 text-sm font-medium text-[#DFDDFF]/80">
                {currentEra.soundtrackNote}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 w-full max-w-[300px] border-t border-dotted border-[#C8C6FF]/28 pt-5">
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-wider text-[#DFDDFF]/75">
            {[...vibeSynthesis.subgenres, ...vibeSynthesis.themes]
              .slice(0, 6)
              .map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
          </div>
        </div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 8 — AI ARCHETYPE & ROAST (Warp streaks + dotted anomaly rows)
// ============================================================
export function AiArchetypeRoastSlide({ data }: SlideProps) {
  const { archetype, anomalyRoast } = data.aiStory;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <SlideChrome periodLabel={data.periodLabel}>
      <div className="flex flex-col items-center text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#DFDDFF]/70">
          {archetype.badge}
        </div>
        <h3 className="mt-2 text-4xl font-black leading-tight tracking-tight text-[#C8C6FF]">
          {archetype.title}
        </h3>
        <div className="mt-2 text-xs font-medium text-[#DFDDFF]/75">
          {archetype.explanation}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#C8C6FF]/80">
          {archetype.traits.slice(0, 3).map((tr, i) => (
            <span key={tr}>
              {i > 0 && <span className="mr-3 opacity-35">·</span>}
              {tr}
            </span>
          ))}
        </div>

        <p className="mt-7 max-w-[300px] text-sm font-bold italic text-[#DFDDFF]">
          “{anomalyRoast.headline}”
        </p>

        <div className="mt-6 w-full max-w-[310px] divide-y divide-dotted divide-[#C8C6FF]/28 border-t border-dotted border-[#C8C6FF]/28">
          {anomalyRoast.callouts.slice(0, 3).map((c, idx) => {
            const active = openIdx === idx;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => setOpenIdx(active ? null : idx)}
                className="w-full cursor-pointer py-3 text-center"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#DFDDFF]/80">{c.label}</span>
                  <span className="tabular-nums text-[#C8C6FF]">{c.stat}</span>
                </div>
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="overflow-hidden pt-1 text-left text-xs text-[#DFDDFF]/65"
                    >
                      {c.quip}
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            );
          })}
        </div>
      </div>
    </SlideChrome>
  );
}

// ============================================================
// SLIDE 9 — SUMMARY POSTER (Card 2 preview + 4 colorways + Save PNG)
// ============================================================
export function PosterSummarySlide({
  data,
  onReplay,
  onClose,
  posterTheme = POSTER_THEMES[0],
  onPosterThemeChange,
}: SlideProps) {
  const topArtist = data.topArtists[0];
  const topTrack = data.topTracks[0];

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 py-2">
      {/* Live Card-2-style Poster Preview */}
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-white/12 p-5 text-center shadow-2xl"
        style={{ backgroundColor: posterTheme.bg }}
      >
        {/* Top liquid ripples preview */}
        <svg
          viewBox="0 0 360 150"
          preserveAspectRatio="none"
          className="pointer-events-none absolute left-0 right-0 top-0 h-28 w-full opacity-80"
          aria-hidden
        >
          <defs>
            <linearGradient id={`pGrad-${posterTheme.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              {posterTheme.rippleStops.map((c, i) => (
                <stop
                  key={i}
                  offset={`${(i / (posterTheme.rippleStops.length - 1)) * 100}%`}
                  stopColor={c}
                />
              ))}
            </linearGradient>
          </defs>
          <path
            d="M-30 35 C 60 -20, 120 110, 210 40 C 290 -20, 340 80, 400 20"
            fill="none"
            stroke={`url(#pGrad-${posterTheme.id})`}
            strokeWidth="28"
            strokeLinecap="round"
            style={{ filter: "blur(6px)" }}
          />
          <path
            d="M-30 95 C 70 40, 150 135, 240 80 C 310 35, 360 110, 400 65"
            fill="none"
            stroke={`url(#pGrad-${posterTheme.id})`}
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.7"
            style={{ filter: "blur(6px)" }}
          />
        </svg>

        {/* Bottom mist glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36"
          style={{
            background: `radial-gradient(ellipse at 50% 100%, ${posterTheme.mistBottom}, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <span
            className="border bg-[#131218]/70 px-2.5 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.2em] backdrop-blur-sm"
            style={{
              borderColor: `${posterTheme.text}60`,
              color: posterTheme.text,
            }}
          >
            WAVELENGTH · {data.periodLabel}
          </span>

          {topArtist && (
            <div className="mt-4 rounded-full p-0.5 ring-1 ring-white/25 shadow-xl">
              <ReelImg
                url={topArtist.artworkUrl}
                name={topArtist.name}
                circle
                className="h-20 w-20 text-xl"
              />
            </div>
          )}

          <div
            className="mt-3 text-sm font-extrabold uppercase tracking-[0.14em]"
            style={{ color: posterTheme.text }}
          >
            {topArtist?.name ?? "—"}
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-y-3 gap-x-4 text-center">
            {[
              { value: data.totalMinutes.toLocaleString(), label: "Minutes" },
              { value: data.totalPlays.toLocaleString(), label: "Plays" },
              { value: data.uniqueArtists.toLocaleString(), label: "Artists" },
              { value: `${data.longestStreakDays}d`, label: "Streak" },
            ].map((s) => (
              <div key={s.label}>
                <div
                  className="tabular-nums text-2xl font-black leading-none"
                  style={{ color: posterTheme.text }}
                >
                  {s.value}
                </div>
                <div
                  className="mt-0.5 text-[10px] font-medium"
                  style={{ color: posterTheme.muted }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {topTrack && (
            <div
              className="mt-4 w-full border-t border-dotted pt-2.5 text-[11px]"
              style={{
                borderColor: `${posterTheme.text}33`,
                color: posterTheme.muted,
              }}
            >
              #1: <span style={{ color: posterTheme.text }}>{topTrack.name}</span>{" "}
              ({topTrack.plays} plays)
            </div>
          )}
        </div>
      </div>

      {/* 4 subtle thermal swatches + Save PNG + Replay / Dashboard */}
      <div className="w-full space-y-2.5">
        <div className="flex items-center justify-center gap-3">
          {POSTER_THEMES.map((pt) => {
            const active = pt.id === posterTheme.id;
            return (
              <button
                key={pt.id}
                type="button"
                title={pt.label}
                aria-label={`Use ${pt.label} colorway`}
                onClick={() => onPosterThemeChange?.(pt)}
                className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                  active ? "scale-115 border-white" : "border-white/25 hover:scale-105"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${pt.rippleStops[1]} 0%, ${pt.rippleStops[3]} 55%, ${pt.rippleStops[4]} 100%)`,
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => downloadPosterPng(data, posterTheme)}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#131218] transition-opacity hover:opacity-90"
          style={{ backgroundColor: posterTheme.text }}
        >
          <Download className="h-3.5 w-3.5" />
          Save PNG
        </button>

        <div className="flex items-center justify-center gap-5 text-xs font-medium text-[#C8C6FF]/70">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#DFDDFF]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer transition-colors hover:text-[#DFDDFF]"
            >
              Back to Dashboard →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
