"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  GitMerge,
  Info,
  SkipForward,
  Sparkles,
  Timer,
  TrendingDown,
} from "lucide-react";
import type {
  AttentionSpanData,
  DeepCutsSlice,
  WrappedCutoffPreset,
  WrappedRankEntry,
  WrappedYearData,
} from "@/types/deepCuts";
import type { SelectedEntity } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { WRAPPED_CUTOFF_PRESETS } from "@/lib/deepCutsAggregator";
import { formatSeconds } from "@/lib/format";

interface SkipsReleasesSectionProps {
  deepCuts: DeepCutsSlice;
  attentionSpan: AttentionSpanData;
  wrappedBlindSpot: Record<string, WrappedYearData>;
  years: string[];
  selectedYear: string;
  mergeDuplicates: boolean;
  onToggleMergeDuplicates: () => void;
  onSelectEntity: (entity: SelectedEntity) => void;
}

const CUTOFF_LABELS: Record<WrappedCutoffPreset, string> = {
  "10-31": "Oct 31",
  "11-10": "Nov 10",
  "11-15": "Nov 15",
  "11-20": "Nov 20",
  "11-30": "Nov 30",
};

const SPLIT_COLORS = ["#22E58B", "#F5A623", "#38BDF8", "#A78BFA", "#FF6B6B"];

export function SkipsReleasesSection({
  deepCuts,
  attentionSpan,
  wrappedBlindSpot,
  years,
  selectedYear,
  mergeDuplicates,
  onToggleMergeDuplicates,
  onSelectEntity,
}: SkipsReleasesSectionProps) {
  const { skipTiming, duplicateSplits } = deepCuts;
  const wrappedYears = useMemo(
    () => Object.keys(wrappedBlindSpot).sort(),
    [wrappedBlindSpot]
  );
  const [wrappedYear, setWrappedYear] = useState<string>(
    wrappedYears[wrappedYears.length - 1] ?? ""
  );
  const effectiveWrappedYear =
    selectedYear !== "all" && wrappedBlindSpot[selectedYear]
      ? selectedYear
      : wrappedBlindSpot[wrappedYear]
      ? wrappedYear
      : wrappedYears[wrappedYears.length - 1] ?? "";

  const [cutoffPreset, setCutoffPreset] =
    useState<WrappedCutoffPreset>("11-15");
  const [wrappedKind, setWrappedKind] = useState<"tracks" | "artists">("tracks");

  const activeWrapped = effectiveWrappedYear
    ? wrappedBlindSpot[effectiveWrappedYear]
    : null;

  const comparisonRows = useMemo(() => {
    if (!activeWrapped) return { before: [] as WrappedRankEntry[], full: [] as WrappedRankEntry[], beforeRank: new Map<string, number>(), fullRank: new Map<string, number>() };
    const beforeAll =
      wrappedKind === "tracks"
        ? activeWrapped.cutoffs[cutoffPreset].beforeTopTracks
        : activeWrapped.cutoffs[cutoffPreset].beforeTopArtists;
    const fullAll =
      wrappedKind === "tracks"
        ? activeWrapped.fullTopTracks
        : activeWrapped.fullTopArtists;

    const beforeRank = new Map<string, number>();
    beforeAll.forEach((e, i) => beforeRank.set(e.key, i + 1));
    const fullRank = new Map<string, number>();
    fullAll.forEach((e, i) => fullRank.set(e.key, i + 1));

    return {
      before: beforeAll.slice(0, 5),
      full: fullAll.slice(0, 5),
      beforeRank,
      fullRank,
    };
  }, [activeWrapped, cutoffPreset, wrappedKind]);

  return (
    <div id="dc-skips" className="scroll-mt-36 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#FF6B6B]" />
          <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
            Skips, Releases &amp; Year-End
          </h2>
        </div>
        {years.length >= 2 && (
          <div
            title="Spotify exports from roughly 2015 to late 2022 often logged skipped=false even on manual skips. All skip metrics here count skipped=true OR reason_end in ['fwdbtn','endplay']."
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#16161A] px-3 py-1 text-[11px] text-[#A1A1AA]"
          >
            <Info className="h-3 w-3 text-[#22E58B]" />
            Cross-year skip fix active
          </div>
        )}
      </div>

      {/* 11. Instant Veto vs Outro Skipper */}
      <RevealSection>
        <SpotlightCard accent="coral" className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SkipForward className="h-4 w-4 text-[#FF6B6B]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Instant Veto vs. Outro Skipper
                </h3>
                <p className="text-xs text-[#71717A]">
                  {skipTiming.totalSkips.toLocaleString()} counted skips split by how long you waited
                </p>
              </div>
            </div>
          </div>

          {skipTiming.totalSkips === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No counted skips found in this date slice.
            </div>
          ) : (
            <div className="space-y-5">
              {/* 3-segment stacked bar */}
              <div>
                <div className="mb-2 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-[#FF6B6B] font-semibold">
                      Instant Veto (&lt;10s)
                    </div>
                    <div className="tabular-nums text-lg font-extrabold text-[#FAFAFA]">
                      {skipTiming.instantVetoPct.toFixed(1)}%
                    </div>
                    <div className="tabular-nums text-[10px] text-[#71717A]">
                      {skipTiming.instantVetoCount.toLocaleString()} skips
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[#F5A623] font-semibold">
                      Mid-Track Bail (10–90s)
                    </div>
                    <div className="tabular-nums text-lg font-extrabold text-[#FAFAFA]">
                      {skipTiming.midBailPct.toFixed(1)}%
                    </div>
                    <div className="tabular-nums text-[10px] text-[#71717A]">
                      {skipTiming.midBailCount.toLocaleString()} skips
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#22E58B] font-semibold">
                      Outro Skipper (≥90s)
                    </div>
                    <div className="tabular-nums text-lg font-extrabold text-[#FAFAFA]">
                      {skipTiming.outroSkipPct.toFixed(1)}%
                    </div>
                    <div className="tabular-nums text-[10px] text-[#71717A]">
                      {skipTiming.outroSkipCount.toLocaleString()} skips
                    </div>
                  </div>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    className="h-full bg-[#FF6B6B]"
                    initial={{ width: 0 }}
                    animate={{ width: `${skipTiming.instantVetoPct}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.div
                    className="h-full bg-[#F5A623]"
                    initial={{ width: 0 }}
                    animate={{ width: `${skipTiming.midBailPct}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.div
                    className="h-full bg-[#22E58B]"
                    initial={{ width: 0 }}
                    animate={{ width: `${skipTiming.outroSkipPct}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#FF6B6B]">
                    Top Instant Vetoes (&lt;10s)
                  </div>
                  <div className="space-y-1.5">
                    {skipTiming.topInstantVetoes.length === 0 ? (
                      <div className="text-xs text-[#71717A]">
                        No repeat instant vetoes.
                      </div>
                    ) : (
                      skipTiming.topInstantVetoes.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() =>
                            onSelectEntity({ kind: "track", key: t.key })
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3 py-2 text-left text-xs transition-colors hover:border-[#FF6B6B]/35"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[#FAFAFA]">
                              {t.name}
                            </div>
                            <div className="truncate text-[10px] text-[#71717A]">
                              {t.artist}
                            </div>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <div className="font-bold text-[#FF6B6B]">
                              {t.count}×
                            </div>
                            <div className="text-[10px] text-[#71717A]">
                              avg {formatSeconds(t.avgMs)}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#22E58B]">
                    Top Outro Skips (≥90s)
                  </div>
                  <div className="space-y-1.5">
                    {skipTiming.topOutroSkips.length === 0 ? (
                      <div className="text-xs text-[#71717A]">
                        No repeat outro skips.
                      </div>
                    ) : (
                      skipTiming.topOutroSkips.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() =>
                            onSelectEntity({ kind: "track", key: t.key })
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3 py-2 text-left text-xs transition-colors hover:border-[#22E58B]/35"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[#FAFAFA]">
                              {t.name}
                            </div>
                            <div className="truncate text-[10px] text-[#71717A]">
                              {t.artist}
                            </div>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <div className="font-bold text-[#22E58B]">
                              {t.count}×
                            </div>
                            <div className="text-[10px] text-[#71717A]">
                              avg {formatSeconds(t.avgMs)}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* 12. Attention Span Over Time */}
      <RevealSection delay={0.05}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Attention Span Over Time
                </h3>
                <p className="text-xs text-[#71717A]">
                  All-time average play duration (seconds) vs. annual skip rate %
                </p>
              </div>
            </div>
            {attentionSpan.trendSummary && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5A623]/30 bg-[#F5A623]/10 px-3 py-1 text-xs font-semibold text-[#F5A623]">
                <TrendingDown className="h-3.5 w-3.5" />
                {attentionSpan.trendSummary}
              </span>
            )}
          </div>

          {attentionSpan.yearly.length < 2 ? (
            <div className="py-10 text-center text-xs text-[#71717A]">
              Needs at least 2 years of listening history to compare attention span over time.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={attentionSpan.yearly}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.05)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="year"
                    tick={{ fill: "#71717A", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: "#22E58B", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}s`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: "#FF6B6B", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as (typeof attentionSpan.yearly)[number];
                      return (
                        <div className="rounded-xl border border-white/[0.12] bg-[#16161A] px-3 py-2 text-xs shadow-xl">
                          <div className="font-semibold text-[#FAFAFA]">
                            {pt.year}
                          </div>
                          <div className="tabular-nums mt-0.5 text-[#22E58B]">
                            Avg play: {formatSeconds(pt.avgMs)} ({pt.avgSeconds}s)
                          </div>
                          <div className="tabular-nums text-[#FF6B6B]">
                            Skip rate: {pt.skipRate}%
                          </div>
                          <div className="tabular-nums text-[#71717A]">
                            {pt.plays.toLocaleString()} plays
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="avgSeconds"
                    fill="rgba(34,229,139,0.28)"
                    stroke="#22E58B"
                    radius={[6, 6, 0, 0]}
                    barSize={36}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="skipRate"
                    stroke="#FF6B6B"
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: "#FF6B6B", stroke: "#09090B", strokeWidth: 1.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* 13. The Wrapped Blind Spot */}
      <RevealSection delay={0.07}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F5A623]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  The &ldquo;Wrapped Blind Spot&rdquo;
                </h3>
                <p className="text-xs text-[#71717A]">
                  Compare Jan 1–{CUTOFF_LABELS[cutoffPreset]} against the full year (incl. late Nov &amp; Dec)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                {(["tracks", "artists"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setWrappedKind(k)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                      wrappedKind === k
                        ? "bg-white/[0.14] text-[#FAFAFA]"
                        : "text-[#71717A] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {wrappedYears.length === 0 || !activeWrapped ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              Not enough plays in any single year to compare Wrapped cutoffs.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Year picker + cutoff slider */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5">
                <div className="flex flex-wrap gap-1">
                  {wrappedYears.map((y) => {
                    const active = effectiveWrappedYear === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setWrappedYear(y)}
                        className={`relative rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? "text-[#09090B]"
                            : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="wrapped-year-pill"
                            transition={{ type: "spring", stiffness: 450, damping: 35 }}
                            className="absolute inset-0 rounded-md bg-[#F5A623]"
                          />
                        )}
                        <span className="relative z-10">{y}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-[#71717A]">Approx. cutoff:</span>
                  <div className="flex gap-1">
                    {WRAPPED_CUTOFF_PRESETS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCutoffPreset(p)}
                        className={`tabular-nums rounded px-2 py-0.5 font-medium transition-colors ${
                          cutoffPreset === p
                            ? "bg-[#22E58B]/15 text-[#22E58B]"
                            : "text-[#71717A] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {CUTOFF_LABELS[p]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${effectiveWrappedYear}-${cutoffPreset}-${wrappedKind}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="grid grid-cols-1 gap-4 md:grid-cols-2"
                >
                  {/* Before Cutoff */}
                  <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                      Jan 1 – {CUTOFF_LABELS[cutoffPreset]}, {effectiveWrappedYear}
                    </div>
                    <div className="space-y-2">
                      {comparisonRows.before.map((item, idx) => {
                        const rank = idx + 1;
                        const fRank = comparisonRows.fullRank.get(item.key);
                        const snubbed = !fRank || fRank > 5;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              onSelectEntity({
                                kind: wrappedKind === "tracks" ? "track" : "artist",
                                key: item.key,
                              })
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#111114] px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="tabular-nums w-4 text-xs font-bold text-[#71717A]">
                                {rank}
                              </span>
                              <Artwork
                                variant={wrappedKind === "tracks" ? "track" : "artist"}
                                size="sm"
                                name={item.name}
                                artist={item.subtitle ?? item.name}
                                uri={wrappedKind === "tracks" ? item.key : null}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                                  {item.name}
                                </div>
                                {item.subtitle && (
                                  <div className="truncate text-[10px] text-[#71717A]">
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {snubbed && (
                                <span className="rounded bg-[#FF6B6B]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FF6B6B]">
                                  Bumped
                                </span>
                              )}
                              <span className="tabular-nums text-[11px] text-[#A1A1AA]">
                                {item.plays}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Year */}
                  <div className="rounded-xl border border-[#22E58B]/20 bg-[#22E58B]/[0.03] p-4">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#22E58B]">
                      Full Year {effectiveWrappedYear} (incl. late Nov &amp; Dec)
                    </div>
                    <div className="space-y-2">
                      {comparisonRows.full.map((item, idx) => {
                        const rank = idx + 1;
                        const bRank = comparisonRows.beforeRank.get(item.key);
                        const isNew = !bRank || bRank > 5;
                        const diff = bRank ? bRank - rank : 0;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              onSelectEntity({
                                kind: wrappedKind === "tracks" ? "track" : "artist",
                                key: item.key,
                              })
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#111114] px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="tabular-nums w-4 text-xs font-bold text-[#22E58B]">
                                {rank}
                              </span>
                              <Artwork
                                variant={wrappedKind === "tracks" ? "track" : "artist"}
                                size="sm"
                                name={item.name}
                                artist={item.subtitle ?? item.name}
                                uri={wrappedKind === "tracks" ? item.key : null}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                                  {item.name}
                                </div>
                                {item.subtitle && (
                                  <div className="truncate text-[10px] text-[#71717A]">
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {isNew ? (
                                <span className="rounded bg-[#F5A623]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#F5A623]">
                                  Late Surge
                                </span>
                              ) : diff > 0 ? (
                                <span className="tabular-nums rounded bg-[#22E58B]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#22E58B]">
                                  +{diff}
                                </span>
                              ) : diff < 0 ? (
                                <span className="tabular-nums rounded bg-[#FF6B6B]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#FF6B6B]">
                                  {diff}
                                </span>
                              ) : null}
                              <span className="tabular-nums text-[11px] font-medium text-[#FAFAFA]">
                                {item.plays}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* 14. Duplicate / Clean-vs-Explicit Splits */}
      <RevealSection delay={0.09}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitMerge className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Duplicate &amp; Release Splits
                </h3>
                <p className="text-xs text-[#71717A]">
                  {duplicateSplits.totalFragmentedTracks} tracks split across multiple URIs (single / deluxe / clean)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMergeDuplicates}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                mergeDuplicates
                  ? "border-[#22E58B]/40 bg-[#22E58B]/12 text-[#22E58B]"
                  : "border-white/[0.1] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <GitMerge className="h-3.5 w-3.5" />
              Merge duplicate releases: {mergeDuplicates ? "ON" : "OFF"}
            </button>
          </div>

          {duplicateSplits.splits.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No duplicate URI splits detected in this date slice.
            </div>
          ) : (
            <div className="space-y-3">
              {duplicateSplits.splits.slice(0, 8).map((sp) => (
                <div
                  key={sp.normalizedKey}
                  className="rounded-xl border border-white/[0.06] bg-[#16161A] p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({ kind: "track", key: sp.primaryKey })
                      }
                      className="min-w-0 text-left transition-colors hover:text-[#22E58B]"
                    >
                      <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                        {sp.name}
                      </div>
                      <div className="truncate text-xs text-[#71717A]">
                        {sp.artist} · {sp.totalPlays} combined plays
                      </div>
                    </button>
                    <span className="tabular-nums shrink-0 rounded-full bg-[#F5A623]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5A623]">
                      {sp.uriCount} URIs
                    </span>
                  </div>

                  {/* Horizontal split bar */}
                  <div className="mb-2 flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    {sp.variants.map((v, vi) => (
                      <div
                        key={v.uri}
                        style={{
                          width: `${(v.plays / sp.totalPlays) * 100}%`,
                          backgroundColor: SPLIT_COLORS[vi % SPLIT_COLORS.length],
                        }}
                        title={`${v.album}: ${v.plays} plays`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {sp.variants.map((v, vi) => (
                      <span
                        key={v.uri}
                        className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: SPLIT_COLORS[vi % SPLIT_COLORS.length],
                          }}
                        />
                        <span className="max-w-[180px] truncate">{v.album}</span>
                        <span className="tabular-nums text-[#71717A]">
                          ({v.plays})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>
    </div>
  );
}
