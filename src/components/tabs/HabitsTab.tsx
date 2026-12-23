"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calendar,
  Clock,
  Shuffle,
  SkipForward,
  TrendingUp,
} from "lucide-react";
import type { SelectedEntity, SummarySlice, ViewMode } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { TakeawayBanner } from "@/components/ui/TakeawayBanner";
import { getHabitsHeadline } from "@/lib/headlines";
import {
  formatDateShort,
  formatHourLabel,
  formatMinutes,
  formatSeconds,
} from "@/lib/format";

interface HabitsTabProps {
  slice: SummarySlice;
  years: string[];
  selectedYear: string;
  viewMode: ViewMode;
  onSelectEntity: (entity: SelectedEntity) => void;
}

const HEATMAP_COLORS = [
  "#18181D",
  "#104930",
  "#147A4E",
  "#1BB06E",
  "#22E58B",
];

function getHeatLevel(ms: number, maxMs: number): number {
  if (ms <= 0 || maxMs <= 0) return 0;
  const ratio = ms / maxMs;
  if (ratio < 0.15) return 1;
  if (ratio < 0.35) return 2;
  if (ratio < 0.65) return 3;
  return 4;
}

export function HabitsTab({
  slice,
  years,
  selectedYear,
  viewMode,
  onSelectEntity,
}: HabitsTabProps) {
  const [skipMode, setSkipMode] = useState<"tracks" | "artists">("tracks");
  const latestYear = years[years.length - 1] ?? String(new Date().getFullYear());
  const [heatmapYear, setHeatmapYear] = useState<string>(
    selectedYear !== "all" ? selectedYear : latestYear
  );
  const effectiveHeatmapYear = selectedYear !== "all" ? selectedYear : heatmapYear;
  const [hoveredDay, setHoveredDay] = useState<{
    date: string;
    ms: number;
    plays: number;
    topTrack: string;
    topArtist: string;
    left: number;
    top: number;
    below: boolean;
  } | null>(null);

  const {
    kpis,
    skipGraveyard,
    reasonStart,
    reasonEnd,
    hourly,
    dayOfWeek,
    dailyHeatmap,
  } = slice;

  const shuffleTotal = kpis.shufflePlays + kpis.linearPlays;
  const shufflePct = shuffleTotal > 0 ? (kpis.shufflePlays / shuffleTotal) * 100 : 0;
  const linearPct = 100 - shufflePct;

  const totalStartReasons = reasonStart.reduce((a, b) => a + b.count, 0) || 1;
  const totalEndReasons = reasonEnd.reduce((a, b) => a + b.count, 0) || 1;

  const peakHour = useMemo(() => {
    let best = hourly[0];
    for (const h of hourly) {
      if (h.ms > best.ms) best = h;
    }
    return best;
  }, [hourly]);

  const hourlyData = hourly.map((h) => ({
    ...h,
    minutes: formatMinutes(h.ms),
    short: h.hour % 3 === 0 ? formatHourLabel(h.hour).replace(" ", "") : "",
    isPeak: h.hour === peakHour.hour,
  }));

  const dowTotal = dayOfWeek.weekdayMs + dayOfWeek.weekendMs || 1;
  const weekdayPct = (dayOfWeek.weekdayMs / dowTotal) * 100;
  const weekendPct = 100 - weekdayPct;

  // Build GitHub-style calendar grid for effectiveHeatmapYear
  const calendarGrid = useMemo(() => {
    const y = Number(effectiveHeatmapYear);
    const jan1 = new Date(Date.UTC(y, 0, 1));
    const dec31 = new Date(Date.UTC(y, 11, 31));
    const startPad = jan1.getUTCDay(); // 0=Sun..6=Sat

    const cells: Array<{
      date: string | null;
      ms: number;
      plays: number;
      topTrack: string;
      topArtist: string;
    }> = [];
    for (let i = 0; i < startPad; i++) {
      cells.push({ date: null, ms: 0, plays: 0, topTrack: "", topArtist: "" });
    }

    let maxMs = 0;
    const cursor = new Date(jan1);
    while (cursor <= dec31) {
      const ds = cursor.toISOString().slice(0, 10);
      const entry = dailyHeatmap[ds];
      const ms = entry?.ms ?? 0;
      if (ms > maxMs) maxMs = ms;
      cells.push({
        date: ds,
        ms,
        plays: entry?.plays ?? 0,
        topTrack: entry?.topTrack ?? "",
        topArtist: entry?.topArtist ?? "",
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const weeks: Array<typeof cells> = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return { weeks, maxMs };
  }, [dailyHeatmap, effectiveHeatmapYear]);

  const skipList =
    skipMode === "tracks" ? skipGraveyard.tracks : skipGraveyard.artists;

  return (
    <div className="space-y-6">
      <TakeawayBanner headline={getHabitsHeadline(slice)} />

      {/* Calendar Heatmap */}
      <RevealSection>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Daily Listening Heatmap
                </h2>
                <p className="text-xs text-[#71717A]">
                  Hover any day for exact minutes and top track of the day
                </p>
              </div>
            </div>
            {selectedYear === "all" && (
              <div className="flex flex-wrap gap-1">
                {years.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setHeatmapYear(y)}
                    className={`tabular-nums rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      effectiveHeatmapYear === y
                        ? "bg-[#22E58B] text-[#09090B]"
                        : "border border-white/[0.08] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative overflow-x-auto pb-2">
            <div className="inline-flex gap-[3px]">
              {calendarGrid.weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {week.map((cell, di) => {
                    if (!cell.date) {
                      return (
                        <div
                          key={`pad-${wi}-${di}`}
                          className="h-[13px] w-[13px] rounded-[3px] bg-transparent"
                        />
                      );
                    }
                    const lvl = getHeatLevel(cell.ms, calendarGrid.maxMs);
                    return (
                      <div
                        key={cell.date}
                        onMouseEnter={(e) => {
                          const cr = e.currentTarget.getBoundingClientRect();
                          const vw = window.innerWidth;
                          const clampedLeft = Math.max(
                            116,
                            Math.min(vw - 116, cr.left + cr.width / 2)
                          );
                          const below = cr.top < 115;
                          setHoveredDay({
                            date: cell.date!,
                            ms: cell.ms,
                            plays: cell.plays,
                            topTrack: cell.topTrack,
                            topArtist: cell.topArtist,
                            left: clampedLeft,
                            top: below ? cr.bottom + 10 : cr.top - 10,
                            below,
                          });
                        }}
                        onMouseLeave={() => setHoveredDay(null)}
                        className="h-[13px] w-[13px] cursor-pointer rounded-[3px] transition-transform hover:scale-125 hover:ring-1 hover:ring-white/40"
                        style={{ backgroundColor: HEATMAP_COLORS[lvl] }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            {hoveredDay && (
              <div
                className={`pointer-events-none fixed z-50 w-52 -translate-x-1/2 rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2 text-xs shadow-2xl shadow-black/80 ${
                  hoveredDay.below ? "" : "-translate-y-full"
                }`}
                style={{ left: hoveredDay.left, top: hoveredDay.top }}
              >
                <div className="font-semibold text-[#FAFAFA]">
                  {formatDateShort(hoveredDay.date)}
                </div>
                <div className="tabular-nums mt-0.5 text-[#22E58B]">
                  {formatMinutes(hoveredDay.ms).toLocaleString()} min ·{" "}
                  {hoveredDay.plays} plays
                </div>
                {hoveredDay.topTrack && (
                  <div className="mt-0.5 truncate text-[#A1A1AA]">
                    #1: {hoveredDay.topTrack}{" "}
                    <span className="text-[#71717A]">
                      — {hoveredDay.topArtist}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-[#71717A]">
            <span>Less</span>
            {HEATMAP_COLORS.map((c) => (
              <span
                key={c}
                className="h-3 w-3 rounded-[3px]"
                style={{ backgroundColor: c }}
              />
            ))}
            <span>More</span>
          </div>
        </SpotlightCard>
      </RevealSection>

      {/* 24-Hour Clock & Day of Week */}
      <RevealSection delay={0.05}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <SpotlightCard className="p-5 sm:p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#22E58B]" />
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                    24-Hour Listening Clock
                  </h2>
                  <p className="text-xs text-[#71717A]">
                    Peak listening window:{" "}
                    <span className="text-[#22E58B] font-medium">
                      {formatHourLabel(peakHour.hour)}
                    </span>{" "}
                    (UTC)
                  </p>
                </div>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={hourlyData}
                  margin={{ top: 6, right: 4, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="short"
                    tick={{ fill: "#71717A", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fill: "#71717A", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as (typeof hourlyData)[number];
                      return (
                        <div className="rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2 text-xs shadow-2xl shadow-black/80">
                          <div className="font-semibold text-[#FAFAFA]">
                            {formatHourLabel(pt.hour)}
                          </div>
                          <div className="tabular-nums mt-0.5 font-medium text-[#22E58B]">
                            Total: {pt.minutes.toLocaleString()} min
                          </div>
                          <div className="tabular-nums text-[#A1A1AA]">
                            {pt.plays.toLocaleString()} plays
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                    {hourlyData.map((entry) => (
                      <Cell
                        key={entry.hour}
                        fill={entry.isPeak ? "#22E58B" : "rgba(34,229,139,0.28)"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#22E58B]" />
              <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                Day-of-Week Matrix
              </h2>
            </div>

            <div className="mb-4 rounded-xl border border-white/[0.06] bg-[#16161A] p-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-medium text-[#FAFAFA]">
                  Weekdays{" "}
                  <span className="tabular-nums text-[#22E58B]">
                    {weekdayPct.toFixed(0)}%
                  </span>
                </span>
                <span className="font-medium text-[#FAFAFA]">
                  <span className="tabular-nums text-[#F5A623]">
                    {weekendPct.toFixed(0)}%
                  </span>{" "}
                  Weekend
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="bg-[#22E58B]"
                  style={{ width: `${weekdayPct}%` }}
                />
                <div
                  className="bg-[#F5A623]"
                  style={{ width: `${weekendPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {(() => {
                const maxD = Math.max(...dayOfWeek.days.map((d) => d.ms), 1);
                return dayOfWeek.days.map((d) => (
                  <div key={d.day} className="flex items-center gap-2.5 text-xs">
                    <span className="w-8 font-medium text-[#A1A1AA]">
                      {d.shortLabel}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full ${
                          d.weekday ? "bg-[#22E58B]/80" : "bg-[#F5A623]/80"
                        }`}
                        style={{ width: `${(d.ms / maxD) * 100}%` }}
                      />
                    </div>
                    <span className="tabular-nums w-12 text-right text-[#71717A]">
                      {formatMinutes(d.ms)}m
                    </span>
                  </div>
                ));
              })()}
            </div>
          </SpotlightCard>
        </div>
      </RevealSection>

      {/* Shuffle vs Purist + Reasons */}
      <RevealSection delay={0.08}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Shuffle className="h-4 w-4 text-[#22E58B]" />
            <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
              Shuffle vs. Purist Gauge
            </h2>
            <InfoTooltip text="Compares how often you listened on Shuffle versus playing albums and playlists in their original order." />
          </div>

          <div className="mb-6">
            <div className="mb-2 flex items-end justify-between">
              <div>
                <div className="text-xs text-[#71717A]">Shuffle Mode</div>
                <div className="tabular-nums text-2xl font-extrabold text-[#22E58B]">
                  {shufflePct.toFixed(1)}%
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#71717A]">Linear / Album Order</div>
                <div className="tabular-nums text-2xl font-extrabold text-[#FAFAFA]">
                  {linearPct.toFixed(1)}%
                </div>
              </div>
            </div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                className="h-full bg-[#22E58B]"
                initial={{ width: 0 }}
                animate={{ width: `${shufflePct}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.div
                className="h-full bg-white/30"
                initial={{ width: 0 }}
                animate={{ width: `${linearPct}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>

          {viewMode === "deep" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Why Tracks Started
              </div>
              <div className="space-y-2">
                {reasonStart.slice(0, 6).map((r) => {
                  const pct = (r.count / totalStartReasons) * 100;
                  return (
                    <div key={r.reason} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#FAFAFA]">{r.label}</span>
                        <span className="tabular-nums text-[#71717A]">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-[#22E58B]/75"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Why Tracks Ended
              </div>
              <div className="space-y-2">
                {reasonEnd.slice(0, 6).map((r) => {
                  const pct = (r.count / totalEndReasons) * 100;
                  const isSkip = r.reason === "fwdbtn" || r.reason === "endplay";
                  return (
                    <div key={r.reason} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#FAFAFA]">{r.label}</span>
                        <span className="tabular-nums text-[#71717A]">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${
                            isSkip ? "bg-[#FF6B6B]/80" : "bg-white/40"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* The Skip Graveyard */}
      <RevealSection delay={0.1}>
        <SpotlightCard accent="coral" className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SkipForward className="h-4 w-4 text-[#FF6B6B]" />
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  The Skip Graveyard
                </h2>
                <p className="text-xs text-[#71717A]">
                  Tracks and artists dismissed via skip flag or early exit (&lt;30s)
                </p>
              </div>
            </div>
            <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
              {(["tracks", "artists"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSkipMode(m)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    skipMode === m
                      ? "bg-[#FF6B6B] text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-[#71717A]">
                  <th className="py-2.5 pr-3 font-medium">
                    {skipMode === "tracks" ? "Track" : "Artist"}
                  </th>
                  <th className="py-2.5 pr-3 text-right font-medium">Skips</th>
                  <th className="py-2.5 pr-3 text-right font-medium">
                    Skip Rate
                  </th>
                  <th className="py-2.5 text-right font-medium">
                    <span className="inline-flex items-center justify-end gap-1">
                      Avg Before Skip
                      <InfoTooltip text="Average time you listened to this song or artist before hitting skip." />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {skipList.slice(0, 12).map((item) => (
                  <tr
                    key={item.key}
                    onClick={() =>
                      onSelectEntity({ kind: item.kind, key: item.key })
                    }
                    className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Artwork
                          variant={item.kind}
                          size="sm"
                          name={item.name}
                          artist={item.artist ?? item.name}
                          uri={item.kind === "track" ? item.key : null}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#FAFAFA]">
                            {item.name}
                          </div>
                          {item.artist && (
                            <div className="truncate text-xs text-[#71717A]">
                              {item.artist}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="tabular-nums py-3 pr-3 text-right font-bold text-[#FF6B6B]">
                      {item.skipCount}
                    </td>
                    <td className="tabular-nums py-3 pr-3 text-right text-[#FAFAFA]">
                      {item.skipRate.toFixed(1)}%
                    </td>
                    <td className="tabular-nums py-3 text-right text-[#A1A1AA]">
                      {formatSeconds(item.avgMsBeforeSkip)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </RevealSection>
    </div>
  );
}
