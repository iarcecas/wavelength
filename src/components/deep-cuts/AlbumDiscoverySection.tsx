"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Compass,
  Disc3,
  Layers,
  Library,
  Sparkles,
  Target,
} from "lucide-react";
import type { DeepCutsSlice } from "@/types/deepCuts";
import type { SelectedEntity } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { formatDurationCompact, formatIsoWeekLabel } from "@/lib/format";

interface AlbumDiscoverySectionProps {
  deepCuts: DeepCutsSlice;
  selectedYear: string;
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function AlbumDiscoverySection({
  deepCuts,
  selectedYear,
  onSelectEntity,
}: AlbumDiscoverySectionProps) {
  const { albumDepth, discographyDepth, discoveryVsComfort, weeklyVariety } =
    deepCuts;
  const [discGranularity, setDiscGranularity] = useState<"month" | "year">(
    "month"
  );
  const isAllTime = selectedYear === "all";
  const effectiveGranularity = isAllTime ? discGranularity : "month";

  const depthList = discographyDepth.merged;

  const discSeries =
    effectiveGranularity === "month"
      ? discoveryVsComfort.byMonth
      : discoveryVsComfort.byYear;

  const weeklyChartData = weeklyVariety.weeks.map((w) => ({
    ...w,
    axisLabel: formatIsoWeekLabel(w.week, isAllTime ? "short" : "shortNoYear"),
    longLabel: formatIsoWeekLabel(w.week, "long"),
  }));

  return (
    <div id="dc-discovery" className="scroll-mt-36 space-y-5">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[#22E58B]" />
        <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
          Album &amp; Discovery Depth
        </h2>
      </div>

      {/* 7. Album Purist vs Cherry-Picker */}
      <RevealSection>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  Album Purist
                  <InfoTooltip text="Albums you tend to play straight through in order — Shuffle off and letting songs roll naturally from one track to the next." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  Played linearly with sequential <code className="text-[#A1A1AA]">trackdone</code> flow
                </p>
              </div>
            </div>
            {albumDepth.puristAlbums.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#71717A]">
                No albums meet the 3-track / 5-play threshold here.
              </div>
            ) : (
              <div className="space-y-3">
                {albumDepth.puristAlbums.slice(0, 6).map((a) => (
                  <div
                    key={`${a.artist}-${a.album}`}
                    className="rounded-xl border border-white/[0.06] bg-[#16161A] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectEntity({ kind: "artist", key: a.artist })
                        }
                        className="flex min-w-0 items-center gap-2.5 text-left transition-colors hover:text-[#22E58B]"
                      >
                        <Artwork
                          variant="artist"
                          size="sm"
                          name={a.artist}
                          artist={a.artist}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {a.album}
                          </div>
                          <div className="truncate text-[11px] text-[#71717A]">
                            {a.artist} · {a.uniqueTracks} tracks · {a.totalPlays} plays
                          </div>
                        </div>
                      </button>
                      <span className="tabular-nums shrink-0 rounded-md bg-[#22E58B]/12 px-2 py-0.5 text-[11px] font-bold text-[#22E58B]">
                        {a.linearPct.toFixed(0)}% linear
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <motion.div
                        className="h-full rounded-full bg-[#22E58B]"
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.min(100, a.linearPct)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>

          <SpotlightCard accent="amber" className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Disc3 className="h-4 w-4 text-[#F5A623]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  Cherry-Picked Albums
                  <InfoTooltip text="Albums where almost all of your listens went to just one standout track instead of the rest of the album." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  Play volume heavily concentrated into one breakout song
                </p>
              </div>
            </div>
            {albumDepth.cherryPickedAlbums.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#71717A]">
                No albums meet the minimum play threshold here.
              </div>
            ) : (
              <div className="space-y-3">
                {albumDepth.cherryPickedAlbums.slice(0, 6).map((a) => (
                  <div
                    key={`${a.artist}-${a.album}`}
                    className="rounded-xl border border-white/[0.06] bg-[#16161A] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectEntity({ kind: "track", key: a.topTrackKey })
                        }
                        className="flex min-w-0 items-center gap-2.5 text-left transition-colors hover:text-[#F5A623]"
                      >
                        <Artwork
                          variant="track"
                          size="sm"
                          name={a.topTrackName}
                          artist={a.artist}
                          uri={a.topTrackKey}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {a.album}
                          </div>
                          <div className="truncate text-[11px] text-[#71717A]">
                            {a.artist} · Top: {a.topTrackName}
                          </div>
                        </div>
                      </button>
                      <span className="tabular-nums shrink-0 rounded-md bg-[#F5A623]/12 px-2 py-0.5 text-[11px] font-bold text-[#F5A623]">
                        {a.topTrackSharePct.toFixed(0)}% 1 song
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <motion.div
                        className="h-full rounded-full bg-[#F5A623]"
                        initial={{ width: 0 }}
                        whileInView={{
                          width: `${Math.min(100, a.topTrackSharePct)}%`,
                        }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>
        </div>
      </RevealSection>

      {/* 8. Discography Depth */}
      <RevealSection delay={0.05}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Library className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Discography Depth
                </h3>
                <p className="text-xs text-[#71717A]">
                  Ranked by average plays per unique song (10+ plays, duplicate releases merged)
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-[#71717A]">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Artist</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    <span className="inline-flex items-center justify-end gap-1">
                      Plays / Track
                      <InfoTooltip text="Average plays per unique song. Higher means you heavily replay their songs; lower means you spread plays across more of their catalog." />
                    </span>
                  </th>
                  <th className="py-2 pr-3 text-right font-medium">
                    Unique Tracks
                  </th>
                  <th className="py-2 pr-3 text-right font-medium">Plays</th>
                  <th className="py-2 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {depthList.slice(0, 10).map((item, idx) => (
                  <tr
                    key={item.artist}
                    onClick={() =>
                      onSelectEntity({ kind: "artist", key: item.artist })
                    }
                    className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="tabular-nums py-2.5 pr-3 text-xs text-[#71717A]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Artwork
                          variant="artist"
                          size="sm"
                          name={item.artist}
                          artist={item.artist}
                        />
                        <span className="truncate font-semibold text-[#FAFAFA]">
                          {item.artist}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <span
                        className={`tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.ratio >= 45
                            ? "bg-[#F5A623]/15 text-[#F5A623]"
                            : "bg-[#22E58B]/15 text-[#22E58B]"
                        }`}
                      >
                        {item.ratio.toFixed(1)}×
                      </span>
                    </td>
                    <td className="tabular-nums py-2.5 pr-3 text-right text-[#A1A1AA]">
                      {item.uniqueTracks}
                    </td>
                    <td className="tabular-nums py-2.5 pr-3 text-right text-[#A1A1AA]">
                      {item.totalPlays.toLocaleString()}
                    </td>
                    <td className="tabular-nums py-2.5 text-right text-[#A1A1AA]">
                      {formatDurationCompact(item.totalMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </RevealSection>

      {/* 9. Discovery vs Comfort Ratio */}
      <RevealSection delay={0.07}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  Discovery vs. Comfort Ratio
                  <InfoTooltip text="Discovery is the very first time you ever played a song. Comfort is replaying a song you already knew." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  True first-ever listens (across All Time) vs. comfort replays —{" "}
                  <span className="tabular-nums text-[#22E58B] font-medium">
                    {discoveryVsComfort.discoveryPct.toFixed(1)}% discovery
                  </span>
                </p>
              </div>
            </div>

            {isAllTime && (
              <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                {(["month", "year"] as const).map((g) => {
                  const active = effectiveGranularity === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setDiscGranularity(g)}
                      className={`relative rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                        active
                          ? "text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="discovery-granularity-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 35 }}
                          className="absolute inset-0 rounded-md bg-[#22E58B]"
                        />
                      )}
                      <span className="relative z-10">{g}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {discSeries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#71717A]">
              No discovery data available for this range.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#22E58B]">
                  <span className="h-2 w-2 rounded-full bg-[#22E58B]" />
                  Discovery %
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#F5A623]">
                  <span className="h-2 w-2 rounded-full bg-[#F5A623]" />
                  Comfort %
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={discSeries}
                    margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="discMint" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22E58B" stopOpacity={0.38} />
                        <stop offset="95%" stopColor="#22E58B" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="comfortAmber" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F5A623" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#F5A623" stopOpacity={0.02} />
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
                      minTickGap={24}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fill: "#71717A", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof discSeries)[number];
                        return (
                          <div className="rounded-xl border border-white/[0.12] bg-[#16161A] px-3 py-2 text-xs shadow-xl">
                            <div className="font-semibold text-[#FAFAFA]">
                              {p.period}
                            </div>
                            <div className="tabular-nums mt-1 text-[#22E58B]">
                              Discovery: {p.discoveryPct}% ({p.discoveryPlays})
                            </div>
                            <div className="tabular-nums text-[#F5A623]">
                              Comfort: {p.comfortPct}% ({p.comfortPlays})
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="discoveryPct"
                      stroke="#22E58B"
                      strokeWidth={2}
                      fill="url(#discMint)"
                    />
                    <Area
                      type="monotone"
                      dataKey="comfortPct"
                      stroke="#F5A623"
                      strokeWidth={2}
                      fill="url(#comfortAmber)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* 10. Weekly Artist Variety */}
      <RevealSection delay={0.09}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#22E58B]" />
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                Weekly Artist Variety
                <InfoTooltip text="How many different artists you listened to each week. Most Varied = widest mix; Most Focused = one artist dominated the week." />
              </h3>
              <p className="text-xs text-[#71717A]">
                Unique artists heard per ISO week (weeks with 5+ plays)
              </p>
            </div>
          </div>

          {weeklyChartData.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#71717A]">
              Not enough weekly activity to compute variety.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {weeklyVariety.mostEclectic && (
                  <div className="rounded-xl border border-[#22E58B]/25 bg-[#22E58B]/[0.05] p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#22E58B]">
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5" /> Most Varied Week
                      </span>
                      <span className="tabular-nums text-right">
                        {formatIsoWeekLabel(weeklyVariety.mostEclectic.week, "long")}
                      </span>
                    </div>
                    <div className="tabular-nums mt-2 text-2xl font-extrabold text-[#FAFAFA]">
                      {weeklyVariety.mostEclectic.uniqueArtists} artists
                    </div>
                    <div className="mt-1 text-xs text-[#A1A1AA]">
                      {weeklyVariety.mostEclectic.plays} plays ·{" "}
                      {weeklyVariety.mostEclectic.sampleArtists.join(", ")}
                    </div>
                  </div>
                )}

                {weeklyVariety.mostTunnelVision && (
                  <div className="rounded-xl border border-[#F5A623]/25 bg-[#F5A623]/[0.05] p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#F5A623]">
                      <span className="inline-flex items-center gap-1.5">
                        <Target className="h-3.5 w-3.5" /> Most Focused Week
                      </span>
                      <span className="tabular-nums text-right">
                        {formatIsoWeekLabel(
                          weeklyVariety.mostTunnelVision.week,
                          "long"
                        )}
                      </span>
                    </div>
                    <div className="tabular-nums mt-2 text-2xl font-extrabold text-[#FAFAFA]">
                      {weeklyVariety.mostTunnelVision.topArtistSharePct.toFixed(0)}%{" "}
                      <span className="text-base font-semibold text-[#F5A623]">
                        {weeklyVariety.mostTunnelVision.topArtist}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#A1A1AA]">
                      {weeklyVariety.mostTunnelVision.uniqueArtists} unique
                      artists across {weeklyVariety.mostTunnelVision.plays} plays
                    </div>
                  </div>
                )}
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={weeklyChartData}
                    margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.05)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="axisLabel"
                      tick={{ fill: "#71717A", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={42}
                    />
                    <YAxis
                      tick={{ fill: "#71717A", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const w = payload[0].payload as (typeof weeklyChartData)[number];
                        return (
                          <div className="rounded-xl border border-white/[0.12] bg-[#16161A] px-3 py-2 text-xs shadow-xl">
                            <div className="font-semibold text-[#FAFAFA]">
                              {w.longLabel}
                            </div>
                            <div className="tabular-nums mt-0.5 text-[#22E58B]">
                              {w.uniqueArtists} unique artists · {w.plays} plays
                            </div>
                            <div className="mt-0.5 text-[#A1A1AA]">
                              Top: {w.topArtist} ({w.topArtistSharePct.toFixed(0)}%)
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="uniqueArtists"
                      stroke="#22E58B"
                      strokeWidth={1.8}
                      dot={false}
                      activeDot={{ r: 4, fill: "#22E58B" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </SpotlightCard>
      </RevealSection>
    </div>
  );
}
