"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Crown,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type {
  LifeEra,
  MonthlyPoint,
  RacingBarFrame,
  SelectedEntity,
} from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import {
  formatDurationCompact,
  formatMinutes,
  formatMonthLabel,
  formatMonthShort,
  hashColor,
} from "@/lib/format";

interface TimelineTabProps {
  frames: RacingBarFrame[];
  lifeEras: LifeEra[];
  monthlyTimeline: MonthlyPoint[];
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function TimelineTab({
  frames,
  lifeEras,
  monthlyTimeline,
  onSelectEntity,
}: TimelineTabProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(2);
  const [highlightedEraId, setHighlightedEraId] = useState<string | null>(null);

  const maxIdx = Math.max(0, frames.length - 1);
  const clampedIdx = Math.min(frameIndex, maxIdx);
  const currentFrame = frames[clampedIdx];

  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const intervalMs = speed === 4 ? 180 : speed === 2 ? 360 : 680;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, frames.length]);

  const maxCumulative = currentFrame?.topArtists[0]?.cumulativeMs ?? 1;

  const chartData = useMemo(
    () =>
      monthlyTimeline.map((m) => ({
        month: m.month,
        label: formatMonthShort(m.month),
        minutes: formatMinutes(m.ms),
        topArtist: m.topArtist,
      })),
    [monthlyTimeline]
  );

  const monthMinutesMap = useMemo(() => {
    const map = new Map<string, { label: string; minutes: number }>();
    for (const d of chartData) map.set(d.month, { label: d.label, minutes: d.minutes });
    return map;
  }, [chartData]);

  const eraByLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const era of lifeEras) {
      const pt = monthMinutesMap.get(era.month);
      if (pt && !map.has(pt.label)) {
        map.set(pt.label, `${era.month}-${era.type}`);
      }
    }
    return map;
  }, [lifeEras, monthMinutesMap]);

  const focusEraMilestone = (eraId: string) => {
    setHighlightedEraId(eraId);
    const el = document.getElementById(`era-card-${eraId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleTogglePlay = () => {
    if (!isPlaying && clampedIdx >= maxIdx) {
      setFrameIndex(0);
    }
    setIsPlaying((p) => !p);
  };

  return (
    <div className="space-y-6">
      {/* Artist Racing Bar Chart */}
      <RevealSection>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#22E58B]" />
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Cumulative Artist Race
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Top 10 cumulative listening minutes evolving month by month
              </p>
            </div>
            <div className="tabular-nums rounded-xl border border-[#22E58B]/25 bg-[#22E58B]/10 px-4 py-1.5 text-lg font-extrabold tracking-tight text-[#22E58B]">
              {currentFrame ? formatMonthLabel(currentFrame.month) : "—"}
            </div>
          </div>

          {/* Racing Bars */}
          <div className="space-y-2">
            {currentFrame?.topArtists.map((entry, rank) => {
              const pct = Math.max(4, (entry.cumulativeMs / maxCumulative) * 100);
              const color = hashColor(entry.name);
              return (
                <motion.button
                  key={entry.name}
                  type="button"
                  layout
                  transition={{
                    layout: { type: "spring", stiffness: 280, damping: 28 },
                  }}
                  onClick={() =>
                    onSelectEntity({ kind: "artist", key: entry.name })
                  }
                  className="group flex w-full items-center gap-3 rounded-xl px-2 py-1 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <span className="tabular-nums w-5 shrink-0 text-xs font-semibold text-[#71717A]">
                    {rank + 1}
                  </span>
                  <div className="flex w-40 shrink-0 items-center gap-2 sm:w-48">
                    <Artwork
                      variant="artist"
                      size="xs"
                      name={entry.name}
                      artist={entry.name}
                    />
                    <span className="truncate text-xs font-semibold text-[#FAFAFA]">
                      {entry.name}
                    </span>
                  </div>
                  <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-white/[0.04]">
                    <motion.div
                      className="h-full rounded-lg"
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        background: `linear-gradient(90deg, ${color}55 0%, ${color} 100%)`,
                      }}
                    />
                  </div>
                  <span className="tabular-nums w-24 shrink-0 text-right text-xs font-bold text-[#FAFAFA]">
                    {formatDurationCompact(entry.cumulativeMs)}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Controls & Scrubber */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.07] pt-4">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#22E58B] px-3.5 py-2 text-xs font-bold text-[#09090B] transition-opacity hover:opacity-90"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />{" "}
                  {clampedIdx >= maxIdx ? "Replay" : "Play Race"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setFrameIndex(0);
              }}
              className="rounded-xl border border-white/[0.1] bg-[#16161A] p-2 text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
              title="Reset to first month"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <input
              type="range"
              min={0}
              max={maxIdx}
              value={clampedIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setFrameIndex(Number(e.target.value));
              }}
              className="telemetry-slider min-w-[140px] flex-1"
            />

            <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`tabular-nums rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    speed === s
                      ? "bg-white/[0.14] text-[#FAFAFA]"
                      : "text-[#71717A] hover:text-[#FAFAFA]"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </SpotlightCard>
      </RevealSection>

      {/* Life Eras Timeline */}
      <RevealSection delay={0.06}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Life Eras Timeline
                </h2>
                <p className="text-xs text-[#71717A]">
                  Click any milestone dot on the chart to jump to its era card below
                </p>
              </div>
            </div>
            {highlightedEraId && (
              <button
                type="button"
                onClick={() => setHighlightedEraId(null)}
                className="rounded-lg border border-white/[0.1] bg-[#16161A] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
              >
                Clear highlight
              </button>
            )}
          </div>

          <div className="mb-6 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                onClick={(state) => {
                  const lbl = state?.activeLabel;
                  if (typeof lbl === "string") {
                    const eraId = eraByLabelMap.get(lbl);
                    if (eraId) focusEraMilestone(eraId);
                  }
                }}
              >
                <defs>
                  <linearGradient id="eraMint" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22E58B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#22E58B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717A", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: "#71717A", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof chartData)[number];
                    const hasEra = eraByLabelMap.has(d.label);
                    return (
                      <div className="rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2 text-xs shadow-2xl shadow-black/80">
                        <div className="font-semibold text-[#FAFAFA]">
                          {formatMonthLabel(d.month)}
                        </div>
                        <div className="tabular-nums mt-0.5 font-medium text-[#22E58B]">
                          Listened: {d.minutes.toLocaleString()} min
                        </div>
                        <div className="mt-0.5 text-[#A1A1AA]">
                          #1: <span className="text-[#FAFAFA]">{d.topArtist}</span>
                        </div>
                        {hasEra && (
                          <div className="mt-1 text-[10px] font-semibold text-[#F5A623]">
                            Click to jump to milestone ↓
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#22E58B"
                  strokeWidth={2}
                  fill="url(#eraMint)"
                />
                {lifeEras.map((era) => {
                  const pt = monthMinutesMap.get(era.month);
                  if (!pt) return null;
                  const eraId = `${era.month}-${era.type}`;
                  const isHighlighted = highlightedEraId === eraId;
                  return (
                    <ReferenceDot
                      key={eraId}
                      x={pt.label}
                      y={pt.minutes}
                      r={isHighlighted ? 7.5 : 5}
                      fill={
                        era.type === "volume_surge"
                          ? "#F5A623"
                          : era.type === "crown_change"
                          ? "#22E58B"
                          : "#FAFAFA"
                      }
                      stroke={isHighlighted ? "#FAFAFA" : "#09090B"}
                      strokeWidth={isHighlighted ? 2.5 : 1.5}
                      cursor="pointer"
                      onClick={() => focusEraMilestone(eraId)}
                    />
                  );
                })}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {lifeEras.map((era) => {
              const eraId = `${era.month}-${era.type}`;
              const isHighlighted = highlightedEraId === eraId;
              const isSurge = era.type === "volume_surge";
              const isCrown = era.type === "crown_change";
              return (
                <button
                  key={eraId}
                  id={`era-card-${eraId}`}
                  type="button"
                  onClick={() =>
                    era.topArtist && era.topArtist !== "—"
                      ? onSelectEntity({ kind: "artist", key: era.topArtist })
                      : undefined
                  }
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-300 ${
                    isHighlighted
                      ? isSurge
                        ? "border-[#F5A623] bg-[#F5A623]/[0.1] ring-2 ring-[#F5A623]/40 shadow-[0_0_24px_rgba(245,166,35,0.2)]"
                        : "border-[#22E58B] bg-[#22E58B]/[0.1] ring-2 ring-[#22E58B]/40 shadow-[0_0_24px_rgba(34,229,139,0.2)]"
                      : "border-white/[0.07] bg-[#16161A] hover:border-white/[0.16] hover:bg-[#1C1C22]"
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          isSurge
                            ? "bg-[#F5A623]/12 text-[#F5A623]"
                            : isCrown
                            ? "bg-[#22E58B]/12 text-[#22E58B]"
                            : "bg-white/[0.08] text-[#FAFAFA]"
                        }`}
                      >
                        {isSurge ? (
                          <TrendingUp className="h-2.5 w-2.5" />
                        ) : (
                          <Crown className="h-2.5 w-2.5" />
                        )}
                        {isSurge
                          ? "Volume Surge"
                          : isCrown
                          ? "Crown Change"
                          : "Era Start"}
                      </span>
                      <span className="tabular-nums text-[11px] text-[#71717A]">
                        {formatMonthLabel(era.month)}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#FAFAFA]">
                      {era.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                      {era.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </SpotlightCard>
      </RevealSection>
    </div>
  );
}
