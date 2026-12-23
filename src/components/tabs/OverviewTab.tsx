"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock,
  Disc3,
  Flame,
  Headphones,
  Mic2,
  Play,
  Podcast,
} from "lucide-react";
import type {
  NonMusicStats,
  SelectedEntity,
  SummarySlice,
} from "@/types/summary";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealSection } from "@/components/ui/RevealSection";
import { TakeawayBanner } from "@/components/ui/TakeawayBanner";
import { getOverviewHeadline } from "@/lib/headlines";
import {
  formatDateShort,
  formatDays,
  formatDurationCompact,
  formatMinutes,
  formatMonthShort,
} from "@/lib/format";

interface OverviewTabProps {
  slice: SummarySlice;
  nonMusic: NonMusicStats;
  selectedYear: string;
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function OverviewTab({
  slice,
  nonMusic,
  selectedYear,
  onSelectEntity,
}: OverviewTabProps) {
  const { kpis, topArtists, topTracks, monthlyTimeline } = slice;

  const totalMinutes = formatMinutes(kpis.totalMs);
  const chartData = monthlyTimeline.map((m) => ({
    month: m.month,
    label: formatMonthShort(m.month),
    minutes: formatMinutes(m.ms),
    plays: m.plays,
    topArtist: m.topArtist,
  }));

  const maxArtistMs = topArtists[0]?.ms ?? 1;
  const maxTrackMs = topTracks[0]?.ms ?? 1;

  return (
    <div className="space-y-6">
      <TakeawayBanner headline={getOverviewHeadline(slice, selectedYear)} />

      {/* KPI Bento Grid */}
      <RevealSection>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span>Listening Time</span>
              <Clock className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={totalMinutes} />
              <span className="ml-1.5 text-sm font-medium text-[#71717A]">
                min
              </span>
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {formatDays(kpis.totalMs)} of continuous music
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span>Total Plays</span>
              <Play className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={kpis.totalPlays} />
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              Skip rate: <span className="text-[#FF6B6B]">{kpis.skipRate.toFixed(1)}%</span>{" "}
              across {kpis.totalAttempts.toLocaleString()} attempts
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                Library Breadth
                <InfoTooltip text="How many different artists, songs, and albums you listened to in this time range." />
              </span>
              <Headphones className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={kpis.uniqueArtists} />
              <span className="ml-1.5 text-sm font-medium text-[#71717A]">
                artists
              </span>
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {kpis.uniqueTracks.toLocaleString()} tracks ·{" "}
              {kpis.uniqueAlbums.toLocaleString()} albums
            </div>
          </SpotlightCard>

          <SpotlightCard accent="amber" className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                Longest Streak
                <InfoTooltip text="Your longest stretch of days in a row where you played at least one song every day." />
              </span>
              <Flame className="h-4 w-4 text-[#F5A623]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={kpis.longestStreakDays} />
              <span className="ml-1.5 text-sm font-medium text-[#71717A]">
                days
              </span>
            </div>
            <div className="tabular-nums mt-1.5 flex items-center gap-1 text-xs text-[#71717A]">
              <CalendarDays className="h-3 w-3 shrink-0" />
              {kpis.longestStreakStart && kpis.longestStreakEnd
                ? `${formatDateShort(kpis.longestStreakStart)} – ${formatDateShort(
                    kpis.longestStreakEnd
                  )}`
                : "No streak recorded"}
            </div>
          </SpotlightCard>
        </div>
      </RevealSection>

      {/* Monthly Listening Area Chart */}
      <RevealSection delay={0.05}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                Monthly Listening Telemetry
              </h2>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Total minutes streamed per month with top artist context
              </p>
            </div>
            <div className="tabular-nums text-xs text-[#A1A1AA]">
              {chartData.length} months tracked
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="overviewMint" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22E58B" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#22E58B" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717A", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: "#71717A", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as (typeof chartData)[number];
                    return (
                      <div className="rounded-xl border border-white/[0.12] bg-[#16161A] px-3.5 py-2.5 text-xs shadow-xl shadow-black/60">
                        <div className="font-semibold text-[#FAFAFA]">
                          {p.month}
                        </div>
                        <div className="tabular-nums mt-1 text-[#22E58B]">
                          {p.minutes.toLocaleString()} min ·{" "}
                          {p.plays.toLocaleString()} plays
                        </div>
                        <div className="mt-0.5 text-[#A1A1AA]">
                          #1: <span className="text-[#FAFAFA]">{p.topArtist}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#22E58B"
                  strokeWidth={2.2}
                  fill="url(#overviewMint)"
                  activeDot={{ r: 5, fill: "#22E58B", stroke: "#09090B", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>
      </RevealSection>

      {/* Top 5 Artists & Top 5 Tracks */}
      <RevealSection delay={0.08}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Top 5 Artists */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mic2 className="h-4 w-4 text-[#22E58B]" />
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Top 5 Artists
                </h2>
              </div>
              <span className="text-[11px] text-[#71717A]">
                Click for telemetry drawer
              </span>
            </div>
            <div className="space-y-2.5">
              {topArtists.slice(0, 5).map((a, idx) => {
                const pct = Math.max(4, (a.ms / maxArtistMs) * 100);
                return (
                  <button
                    key={a.name}
                    type="button"
                    onClick={() =>
                      onSelectEntity({ kind: "artist", key: a.name })
                    }
                    className="group/row relative flex w-full flex-col gap-1.5 overflow-hidden rounded-xl border border-white/[0.06] bg-[#16161A] p-3 text-left transition-colors hover:border-[#22E58B]/35 hover:bg-[#1C1C22]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="tabular-nums w-5 text-xs font-bold text-[#22E58B]">
                          0{idx + 1}
                        </span>
                        <Artwork
                          variant="artist"
                          size="md"
                          name={a.name}
                          artist={a.name}
                          hoverZoom
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {a.name}
                          </div>
                          <div className="truncate text-[11px] text-[#71717A]">
                            Top: {a.topTrack || "—"} · {a.uniqueDays} days
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <div className="tabular-nums text-sm font-bold text-[#FAFAFA]">
                            {formatDurationCompact(a.ms)}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#71717A]">
                            {a.plays.toLocaleString()} plays
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#71717A] transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-[#22E58B]" />
                      </div>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-[#22E58B]/80"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>

          {/* Top 5 Tracks */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Disc3 className="h-4 w-4 text-[#22E58B]" />
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Top 5 Tracks
                </h2>
              </div>
              <span className="text-[11px] text-[#71717A]">
                Click for telemetry drawer
              </span>
            </div>
            <div className="space-y-2.5">
              {topTracks.slice(0, 5).map((t, idx) => {
                const pct = Math.max(4, (t.ms / maxTrackMs) * 100);
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => onSelectEntity({ kind: "track", key: t.key })}
                    className="group/row relative flex w-full flex-col gap-1.5 overflow-hidden rounded-xl border border-white/[0.06] bg-[#16161A] p-3 text-left transition-colors hover:border-[#22E58B]/35 hover:bg-[#1C1C22]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="tabular-nums w-5 text-xs font-bold text-[#22E58B]">
                          0{idx + 1}
                        </span>
                        <Artwork
                          variant="track"
                          size="md"
                          name={t.name}
                          artist={t.artist}
                          uri={t.uri}
                          hoverZoom
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {t.name}
                          </div>
                          <div className="truncate text-[11px] text-[#71717A]">
                            {t.artist} · {t.uniqueDays} days
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <div className="tabular-nums text-sm font-bold text-[#FAFAFA]">
                            {formatDurationCompact(t.ms)}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#71717A]">
                            {t.plays.toLocaleString()} plays
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#71717A] transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-[#22E58B]" />
                      </div>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-[#22E58B]/80"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>
        </div>
      </RevealSection>

      {/* Non-music metadata badges */}
      {(nonMusic.podcastPlays > 0 || nonMusic.audiobookPlays > 0) && (
        <RevealSection delay={0.1}>
          <div className="flex flex-wrap gap-2">
            {nonMusic.podcastPlays > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#22E58B]/20 bg-[#22E58B]/[0.07] px-3 py-1.5 text-xs text-[#22E58B]">
                <Podcast className="h-3.5 w-3.5" />
                <span className="tabular-nums font-medium">
                  {nonMusic.podcastPlays.toLocaleString()} podcast plays
                </span>
              </div>
            )}
            {nonMusic.audiobookPlays > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5A623]/20 bg-[#F5A623]/[0.07] px-3 py-1.5 text-xs text-[#F5A623]">
                <BookOpen className="h-3.5 w-3.5" />
                <span className="tabular-nums font-medium">
                  {nonMusic.audiobookPlays.toLocaleString()} audiobook plays
                </span>
              </div>
            )}
          </div>
        </RevealSection>
      )}
    </div>
  );
}
