"use client";

import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Ban,
  Calendar,
  Clock,
  Disc3,
  Flame,
  GitMerge,
  Library,
  Mic2,
  MousePointerClick,
  Repeat,
  Shuffle,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import type {
  EntityIndex,
  ExcludedTrackEntry,
  SelectedEntity,
  SummarySlice,
} from "@/types/summary";
import type { AiLaunchRequest } from "@/lib/aiSchemas";
import {
  formatDateShort,
  formatDurationCompact,
  formatHourLabel,
  formatMonthLabel,
  formatMonthShort,
  formatPercent,
} from "@/lib/format";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { useArtwork } from "@/hooks/useArtwork";

interface EntityDetailDrawerProps {
  selected: SelectedEntity | null;
  entityIndex: EntityIndex;
  slice: SummarySlice;
  selectedYear: string;
  onClose: () => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  onLaunchAi: (request: AiLaunchRequest) => void;
  onExcludeTrack: (track: ExcludedTrackEntry) => void;
  onExcludeArtist: (artistName: string) => void;
}

export function EntityDetailDrawer({
  selected,
  entityIndex,
  slice,
  selectedYear,
  onClose,
  onSelectEntity,
  onLaunchAi,
  onExcludeTrack,
  onExcludeArtist,
}: EntityDetailDrawerProps) {
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, onClose]);

  const artist =
    selected?.kind === "artist" ? entityIndex.artists[selected.key] : null;
  const track =
    selected?.kind === "track" ? entityIndex.tracks[selected.key] : null;
  const isOpen = Boolean(selected && (artist || track));

  const artistRank = useMemo(() => {
    if (!artist) return null;
    const topIdx = slice.topArtists.findIndex((a) => a.name === artist.name);
    if (topIdx >= 0) return topIdx + 1;
    if (selectedYear === "all") {
      const sorted = Object.values(entityIndex.artists).sort(
        (a, b) => b.totalMs - a.totalMs
      );
      const idx = sorted.findIndex((a) => a.name === artist.name);
      if (idx >= 0) return idx + 1;
    }
    return null;
  }, [artist, slice.topArtists, selectedYear, entityIndex.artists]);

  const timelineLabel = selectedYear === "all" ? "All Time" : selectedYear;

  const { url: heroBgUrl } = useArtwork({
    variant: artist ? "artist" : "track",
    name: artist ? artist.name : track?.name ?? "",
    artist: artist ? artist.name : track?.artist,
    uri: track?.uri ?? track?.key ?? null,
    size: artist ? "xl" : "md",
    enabled: isOpen,
  });

  const sparkData = (artist?.monthly ?? track?.monthly ?? []).map((p) => ({
    month: p.month,
    label: formatMonthShort(p.month),
    minutes: Math.round(p.ms / 60000),
    plays: p.plays,
  }));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0E0E11] shadow-2xl shadow-black/80"
          >
            {/* Header with hero artwork & subtle blurred ambient glow */}
            <div className="relative flex items-start justify-between gap-4 overflow-hidden border-b border-white/[0.08] px-6 py-5">
              {heroBgUrl && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute -inset-6 opacity-20 blur-2xl"
                  style={{
                    backgroundImage: `url(${heroBgUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                />
              )}
              <div className="relative z-10 flex min-w-0 items-center gap-4">
                <Artwork
                  variant={artist ? "artist" : "track"}
                  size="hero"
                  name={artist ? artist.name : track?.name ?? ""}
                  artist={artist ? artist.name : track?.artist}
                  uri={track?.uri ?? track?.key ?? null}
                  eager
                />
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#22E58B]/25 bg-[#22E58B]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#22E58B]">
                      {artist ? (
                        <>
                          <Mic2 className="h-3 w-3" /> Artist Telemetry
                        </>
                      ) : (
                        <>
                          <Disc3 className="h-3 w-3" /> Track Telemetry
                        </>
                      )}
                    </div>
                    {artist && artistRank && (
                      <div className="tabular-nums inline-flex items-center rounded-full border border-[#22E58B]/35 bg-[#22E58B]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#22E58B]">
                        #{artistRank} in {timelineLabel}
                      </div>
                    )}
                  </div>
                  <h2 className="truncate text-xl font-bold tracking-tight text-[#FAFAFA]">
                    {artist ? artist.name : track?.name}
                  </h2>
                  {track && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({ kind: "artist", key: track.artist })
                      }
                      className="mt-0.5 block max-w-full truncate text-sm text-[#A1A1AA] transition-colors hover:text-[#22E58B]"
                    >
                      {track.artist} · {track.album}
                    </button>
                  )}
                  {artist && (
                    <p className="mt-0.5 text-sm text-[#A1A1AA]">
                      {artist.uniqueTracks} tracks recorded
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="relative z-10 rounded-xl border border-white/[0.08] bg-black/30 p-2 text-[#A1A1AA] backdrop-blur-sm transition-colors hover:bg-white/[0.1] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Mini KPI grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Total Time
                  </div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-[#FAFAFA]">
                    {formatDurationCompact(artist?.totalMs ?? track?.totalMs ?? 0)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    Plays
                  </div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-[#FAFAFA]">
                    {(artist?.plays ?? track?.plays ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-3.5">
                  <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#71717A]">
                    <span>Unique Days</span>
                    <InfoTooltip text="How many different calendar days you played this at least once." />
                  </div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-[#FAFAFA]">
                    {(artist?.uniqueDays ?? track?.uniqueDays ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-3.5">
                  <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#71717A]">
                    <SkipForward className="h-3 w-3 text-[#FF6B6B]" />
                    <span>Skip Rate</span>
                    <InfoTooltip text="Percent of times you skipped this instead of letting it finish." />
                  </div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-[#FF6B6B]">
                    {formatPercent(artist?.skipRate ?? track?.skipRate ?? 0)}
                  </div>
                </div>
              </div>

              {/* Detail rows */}
              <div className="rounded-xl border border-white/[0.07] bg-[#16161A] divide-y divide-white/[0.06]">
                <div className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-[#A1A1AA]">
                    <Calendar className="h-3.5 w-3.5 text-[#71717A]" /> First Listen
                  </span>
                  <span className="tabular-nums font-medium text-[#FAFAFA]">
                    {formatDateShort(artist?.firstListenTs ?? track?.firstListenTs)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-[#A1A1AA]">
                    <Flame className="h-3.5 w-3.5 text-[#F5A623]" /> Single-Day Binge
                  </span>
                  <span className="tabular-nums font-medium text-[#FAFAFA]">
                    {artist?.bingePlays ?? track?.bingePlays ?? 0} plays
                    {(artist?.bingeDate ?? track?.bingeDate) && (
                      <span className="ml-1.5 text-xs text-[#71717A]">
                        ({formatDateShort(artist?.bingeDate ?? track?.bingeDate)})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-[#A1A1AA]">
                    <Clock className="h-3.5 w-3.5 text-[#71717A]" /> Peak Hour
                  </span>
                  <span className="tabular-nums font-medium text-[#FAFAFA]">
                    {formatHourLabel(artist?.peakHour ?? track?.peakHour ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-[#A1A1AA]">
                    <Shuffle className="h-3.5 w-3.5 text-[#71717A]" /> Shuffle Share
                    <InfoTooltip text="How often this played while Shuffle mode was turned on." />
                  </span>
                  <span className="tabular-nums font-medium text-[#FAFAFA]">
                    {formatPercent(artist?.shuffleRate ?? track?.shuffleRate ?? 0, 0)}
                  </span>
                </div>
              </div>

              {/* Deep Cuts Contextual Insights */}
              {track && (
                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#22E58B]">
                    Deep Cuts Telemetry
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                        <Repeat className="h-3 w-3 text-[#22E58B]" /> Run It Back
                        <InfoTooltip text="Times you played this song twice in a row or hit the Back button to restart it." />
                      </div>
                      <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                        {track.runItBackCount}×
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                        <MousePointerClick className="h-3 w-3 text-[#22E58B]" /> On-Demand
                        <InfoTooltip text="How often you tapped this song yourself instead of autoplay playing it next." />
                      </div>
                      <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                        {formatPercent(track.onDemandPct, 0)}
                      </div>
                    </div>
                  </div>

                  {/* Skip Timing Mini Bar */}
                  {(() => {
                    const st = track.skipTiming;
                    const tot = st.instant + st.mid + st.outro;
                    if (tot <= 0) return null;
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-[#71717A]">
                          <span className="inline-flex items-center gap-1">
                            Skip Timing ({tot})
                            <InfoTooltip
                              title="When you skipped this song"
                              text="Red: under 10s (instant skip) · Amber: 10s–90s (bailed early) · Green: 90s+ (skipped the ending)."
                            />
                          </span>
                          <span className="tabular-nums">
                            <span className="text-[#FF6B6B]">{st.instant}</span> /{" "}
                            <span className="text-[#F5A623]">{st.mid}</span> /{" "}
                            <span className="text-[#22E58B]">{st.outro}</span>
                          </span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="bg-[#FF6B6B]"
                            style={{ width: `${(st.instant / tot) * 100}%` }}
                          />
                          <div
                            className="bg-[#F5A623]"
                            style={{ width: `${(st.mid / tot) * 100}%` }}
                          />
                          <div
                            className="bg-[#22E58B]"
                            style={{ width: `${(st.outro / tot) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Top Next Up Track */}
                  {track.topNextTrack && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({
                          kind: "track",
                          key: track.topNextTrack!.key,
                        })
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2 text-left transition-colors hover:border-[#22E58B]/35"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Artwork
                          variant="track"
                          size="sm"
                          name={track.topNextTrack.name}
                          artist={track.topNextTrack.artist}
                          uri={track.topNextTrack.key}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                            <ArrowRight className="h-3 w-3 text-[#22E58B]" /> Top Next Up
                          </div>
                          <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                            {track.topNextTrack.name}
                          </div>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 rounded-full bg-[#22E58B]/12 px-2 py-0.5 text-[10px] font-bold text-[#22E58B]">
                        {track.topNextTrack.count}×
                      </span>
                    </button>
                  )}

                  {/* Release Split Badge */}
                  {track.releaseSplitCount > 1 && (
                    <div
                      title={track.releaseSplitVariants
                        .map((v) => `${v.album} (${v.plays})`)
                        .join(" · ")}
                      className="space-y-1.5 rounded-lg border border-[#F5A623]/25 bg-[#F5A623]/[0.06] px-3 py-2"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F5A623]">
                        <GitMerge className="h-3.5 w-3.5" />
                        Split across {track.releaseSplitCount} URIs
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {track.releaseSplitVariants.map((v) => (
                          <span
                            key={v.uri}
                            className="tabular-nums rounded bg-black/25 px-1.5 py-0.5 text-[10px] text-[#E4E4E7]"
                          >
                            {v.album} ({v.plays})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {artist && (
                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#22E58B]">
                    Deep Cuts Telemetry
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                        <Library className="h-3 w-3 text-[#22E58B]" /> Depth Ratio
                        <InfoTooltip
                          title="Discography Depth"
                          text="Unique songs heard and average plays per song. Lower means you explore lots of their catalog; higher means you loop a few favorites."
                        />
                      </div>
                      <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                        {artist.uniqueTracksMerged} trk ·{" "}
                        {artist.uniqueTracksMerged > 0
                          ? (artist.plays / artist.uniqueTracksMerged).toFixed(1)
                          : "0"}
                        ×
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                        <MousePointerClick className="h-3 w-3 text-[#22E58B]" /> On-Demand
                        <InfoTooltip text="How often you tapped their songs directly instead of letting autoplay or a queue play them." />
                      </div>
                      <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                        {formatPercent(artist.onDemandPct, 0)}
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const st = artist.skipTiming;
                    const tot = st.instant + st.mid + st.outro;
                    if (tot <= 0) return null;
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-[#71717A]">
                          <span className="inline-flex items-center gap-1">
                            Skip Timing ({tot})
                            <InfoTooltip
                              title="When you skipped this song"
                              text="Red: under 10s (instant skip) · Amber: 10s–90s (bailed early) · Green: 90s+ (skipped the ending)."
                            />
                          </span>
                          <span className="tabular-nums">
                            <span className="text-[#FF6B6B]">{st.instant}</span> /{" "}
                            <span className="text-[#F5A623]">{st.mid}</span> /{" "}
                            <span className="text-[#22E58B]">{st.outro}</span>
                          </span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="bg-[#FF6B6B]"
                            style={{ width: `${(st.instant / tot) * 100}%` }}
                          />
                          <div
                            className="bg-[#F5A623]"
                            style={{ width: `${(st.mid / tot) * 100}%` }}
                          />
                          <div
                            className="bg-[#22E58B]"
                            style={{ width: `${(st.outro / tot) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {artist.topNextArtist && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({
                          kind: "artist",
                          key: artist.topNextArtist!.name,
                        })
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#111114] px-3 py-2 text-left transition-colors hover:border-[#22E58B]/35"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Artwork
                          variant="artist"
                          size="sm"
                          name={artist.topNextArtist.name}
                          artist={artist.topNextArtist.name}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#71717A]">
                            <ArrowRight className="h-3 w-3 text-[#22E58B]" /> Top Next Artist
                          </div>
                          <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                            {artist.topNextArtist.name}
                          </div>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 rounded-full bg-[#22E58B]/12 px-2 py-0.5 text-[10px] font-bold text-[#22E58B]">
                        {artist.topNextArtist.count}×
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Monthly Sparkline */}
              <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    Monthly Trajectory
                  </span>
                  <span className="text-xs text-[#71717A]">
                    Peak: {formatMonthLabel(artist?.peakMonth ?? track?.peakMonth)}
                  </span>
                </div>
                {sparkData.length > 0 ? (
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={sparkData}
                        margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="drawerMint" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22E58B" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#22E58B" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="label"
                          tick={{ fill: "#71717A", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={24}
                        />
                        <YAxis
                          tick={{ fill: "#71717A", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const pt = payload[0].payload as (typeof sparkData)[number];
                            return (
                              <div className="rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2 text-xs shadow-2xl shadow-black/80">
                                <div className="font-semibold text-[#FAFAFA]">
                                  {formatMonthLabel(pt.month)}
                                </div>
                                <div className="tabular-nums mt-0.5 font-medium text-[#22E58B]">
                                  Listened: {pt.minutes.toLocaleString()} min
                                </div>
                                <div className="tabular-nums text-[#A1A1AA]">
                                  {pt.plays.toLocaleString()} plays
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="minutes"
                          stroke="#22E58B"
                          strokeWidth={2}
                          fill="url(#drawerMint)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-[#71717A]">
                    Not enough monthly history yet.
                  </div>
                )}
              </div>

              {/* Top tracks for artist */}
              {artist && artist.topTracks.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    Top Tracks
                  </div>
                  <div className="space-y-1.5">
                    {artist.topTracks.map((tt, idx) => (
                      <button
                        key={tt.key}
                        type="button"
                        onClick={() =>
                          onSelectEntity({ kind: "track", key: tt.key })
                        }
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5 text-left transition-colors hover:border-white/[0.14] hover:bg-[#1C1C22]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="tabular-nums w-4 text-xs font-medium text-[#71717A]">
                            {idx + 1}
                          </span>
                          <span className="truncate text-sm font-medium text-[#FAFAFA]">
                            {tt.name}
                          </span>
                        </div>
                        <span className="tabular-nums shrink-0 text-xs text-[#A1A1AA]">
                          {tt.plays} plays
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* One-click AI Studio Launch */}
              <div className="rounded-xl border border-[#22E58B]/20 bg-[#22E58B]/[0.05] p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#22E58B]">
                  <Sparkles className="h-3.5 w-3.5" /> Launch in AI Studio
                </div>
                {artist && (
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchAi({
                          templateId: "artist_deep_dive",
                          primaryKey: artist.name,
                        });
                        onClose();
                      }}
                      className="rounded-lg bg-[#22E58B] px-3 py-2 text-xs font-semibold text-[#09090B] transition-opacity hover:opacity-90"
                    >
                      Run Artist Deep-Dive
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onLaunchAi({
                            templateId: "stop_listening",
                            primaryKey: artist.name,
                            entityKind: "artist",
                          });
                          onClose();
                        }}
                        className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/[0.08]"
                      >
                        Why I Stopped
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLaunchAi({
                            templateId: "next_obsession",
                            primaryKey: artist.name,
                          });
                          onClose();
                        }}
                        className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/[0.08]"
                      >
                        Next Obsession
                      </button>
                    </div>
                  </div>
                )}
                {track && (
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchAi({
                          templateId: "song_autopsy",
                          primaryKey: track.key,
                        });
                        onClose();
                      }}
                      className="rounded-lg bg-[#22E58B] px-3 py-2 text-xs font-semibold text-[#09090B] transition-opacity hover:opacity-90"
                    >
                      Run Song Relationship Autopsy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchAi({
                          templateId: "stop_listening",
                          primaryKey: track.key,
                          entityKind: "track",
                        });
                        onClose();
                      }}
                      className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/[0.08]"
                    >
                      Why Did I Stop Listening?
                    </button>
                  </div>
                )}
              </div>

              {/* Exclude track / artist action */}
              {track && (
                <button
                  type="button"
                  onClick={() => {
                    onExcludeTrack({
                      key: track.key,
                      name: track.name,
                      artist: track.artist,
                    });
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF6B6B]/25 bg-[#FF6B6B]/[0.06] px-4 py-2.5 text-xs font-semibold text-[#FF6B6B] transition-colors hover:border-[#FF6B6B]/45 hover:bg-[#FF6B6B]/[0.12]"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Remove this song from data
                </button>
              )}
              {artist && (
                <button
                  type="button"
                  onClick={() => {
                    onExcludeArtist(artist.name);
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF6B6B]/25 bg-[#FF6B6B]/[0.06] px-4 py-2.5 text-xs font-semibold text-[#FF6B6B] transition-colors hover:border-[#FF6B6B]/45 hover:bg-[#FF6B6B]/[0.12]"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Remove this artist from data
                </button>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
