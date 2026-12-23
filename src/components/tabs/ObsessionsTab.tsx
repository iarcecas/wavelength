"use client";

import { useState } from "react";
import {
  Archive,
  Calendar,
  Clock,
  Flame,
  Heart,
  History,
  Repeat,
} from "lucide-react";
import type { SelectedEntity, SummarySlice } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { TakeawayBanner } from "@/components/ui/TakeawayBanner";
import { getObsessionsHeadline } from "@/lib/headlines";
import { formatDateShort, formatDurationCompact } from "@/lib/format";

interface ObsessionsTabProps {
  slice: SummarySlice;
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function ObsessionsTab({ slice, onSelectEntity }: ObsessionsTabProps) {
  const [loyaltyMode, setLoyaltyMode] = useState<"artists" | "tracks">(
    "artists"
  );
  const [buriedMode, setBuriedMode] = useState<"tracks" | "artists">("tracks");

  const {
    singleDayBinges,
    loyaltyArtists,
    loyaltyTracks,
    firstListenTimeline,
    buriedTreasure,
  } = slice;

  const buriedList =
    buriedMode === "tracks" ? buriedTreasure.tracks : buriedTreasure.artists;

  return (
    <div className="space-y-6">
      <TakeawayBanner headline={getObsessionsHeadline(slice)} />

      {/* Single-Day Binges */}
      <RevealSection>
        <SpotlightCard accent="amber" className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#F5A623]" />
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  Single-Day Binges
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Tracks looped the hardest inside a single calendar day
              </p>
            </div>
            <span className="tabular-nums text-xs text-[#71717A]">
              Top {Math.min(10, singleDayBinges.length)} days
            </span>
          </div>

          {singleDayBinges.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No repeated single-day tracks found in this slice.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {singleDayBinges.slice(0, 10).map((b, idx) => (
                <button
                  key={`${b.date}-${b.trackKey}`}
                  type="button"
                  onClick={() =>
                    onSelectEntity({ kind: "track", key: b.trackKey })
                  }
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] p-3.5 text-left transition-colors hover:border-[#F5A623]/40 hover:bg-[#1C1C22]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="tabular-nums w-5 shrink-0 text-xs font-bold text-[#F5A623]">
                      #{idx + 1}
                    </span>
                    <Artwork
                      variant="track"
                      size="md"
                      name={b.trackName}
                      artist={b.artistName}
                      uri={b.trackKey}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                        {b.trackName}
                      </div>
                      <div className="truncate text-xs text-[#71717A]">
                        {b.artistName} · {formatDateShort(b.date)}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="tabular-nums text-sm font-bold text-[#F5A623]">
                      {b.plays}×
                    </div>
                    <div className="tabular-nums text-[11px] text-[#71717A]">
                      {formatDurationCompact(b.ms)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* True Loyalty Score */}
      <RevealSection delay={0.05}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-[#22E58B]" />
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  True Loyalty Score
                </h2>
                <InfoTooltip text="Ranks artists and songs by how many different calendar days you came back to them, rather than one-day binges." />
              </div>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Ranked by unique calendar days played, not raw stream spikes
              </p>
            </div>
            <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
              {(["artists", "tracks"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLoyaltyMode(m)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    loyaltyMode === m
                      ? "bg-[#22E58B] text-[#09090B]"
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
                  <th className="py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 pr-3 font-medium">
                    {loyaltyMode === "artists" ? "Artist" : "Track"}
                  </th>
                  <th className="py-2.5 pr-3 text-right font-medium">
                    Unique Days
                  </th>
                  <th className="py-2.5 pr-3 text-right font-medium">Plays</th>
                  <th className="py-2.5 text-right font-medium">
                    <span className="inline-flex items-center justify-end gap-1">
                      Plays / Day
                      <InfoTooltip text="Average plays on days you listened. Close to 1× means a steady favorite; 2×+ means you tend to binge it in bursts." />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {(loyaltyMode === "artists" ? loyaltyArtists : loyaltyTracks)
                  .slice(0, 12)
                  .map((item, idx) => {
                    const isArtist = loyaltyMode === "artists";
                    const binge = item.ratio >= 2.2;
                    return (
                      <tr
                        key={isArtist ? item.name : (item as (typeof loyaltyTracks)[number]).key}
                        onClick={() =>
                          onSelectEntity(
                            isArtist
                              ? { kind: "artist", key: item.name }
                              : {
                                  kind: "track",
                                  key: (item as (typeof loyaltyTracks)[number])
                                    .key,
                                }
                          )
                        }
                        className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                      >
                        <td className="tabular-nums py-3 pr-3 text-xs font-medium text-[#71717A]">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <Artwork
                              variant={isArtist ? "artist" : "track"}
                              size="sm"
                              name={item.name}
                              artist={
                                isArtist
                                  ? item.name
                                  : (item as (typeof loyaltyTracks)[number]).artist
                              }
                              uri={
                                isArtist
                                  ? null
                                  : (item as (typeof loyaltyTracks)[number]).key
                              }
                            />
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#FAFAFA]">
                                {item.name}
                              </div>
                              {!isArtist && (
                                <div className="truncate text-xs text-[#71717A]">
                                  {(item as (typeof loyaltyTracks)[number]).artist}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="tabular-nums py-3 pr-3 text-right font-bold text-[#22E58B]">
                          {item.uniqueDays.toLocaleString()}d
                        </td>
                        <td className="tabular-nums py-3 pr-3 text-right text-[#A1A1AA]">
                          {item.plays.toLocaleString()}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              binge
                                ? "bg-[#F5A623]/12 text-[#F5A623]"
                                : "bg-[#22E58B]/12 text-[#22E58B]"
                            }`}
                          >
                            <Repeat className="h-2.5 w-2.5" />
                            {item.ratio.toFixed(2)}×
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </RevealSection>

      {/* First Listen Timeline & Buried Treasure */}
      <RevealSection delay={0.08}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* First Listen Timeline */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <History className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  First Listen Timeline
                </h2>
                <p className="text-xs text-[#71717A]">
                  The exact moment you discovered your top artists
                </p>
              </div>
            </div>
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {firstListenTimeline.slice(0, 15).map((item) => (
                <button
                  key={item.artist}
                  type="button"
                  onClick={() =>
                    onSelectEntity({ kind: "artist", key: item.artist })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5 text-left transition-colors hover:border-[#22E58B]/30 hover:bg-[#1C1C22]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Artwork
                      variant="artist"
                      size="sm"
                      name={item.artist}
                      artist={item.artist}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                        {item.artist}
                      </div>
                      <div className="truncate text-xs text-[#71717A]">
                        First track: {item.firstTrack}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="tabular-nums flex items-center justify-end gap-1 text-xs font-medium text-[#22E58B]">
                      <Calendar className="h-3 w-3" />
                      {formatDateShort(item.firstListenTs)}
                    </div>
                    <div className="tabular-nums text-[11px] text-[#71717A]">
                      {formatDurationCompact(item.totalMs)} total
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </SpotlightCard>

          {/* Buried Treasure */}
          <SpotlightCard accent="amber" className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-[#F5A623]" />
                <div>
                  <h2 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                    Buried Treasure
                    <InfoTooltip text="Songs or artists you played heavily in earlier years (10+ plays or 60+ min) that barely showed up in the last 12 months." />
                  </h2>
                  <p className="text-xs text-[#71717A]">
                    Heavy past favorites quiet over the last 12 months
                  </p>
                </div>
              </div>
              <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                {(["tracks", "artists"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBuriedMode(m)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                      buriedMode === m
                        ? "bg-[#F5A623] text-[#09090B]"
                        : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {buriedList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-[#71717A]">
                <Clock className="mb-2 h-6 w-6 opacity-40" />
                No buried treasures detected in this date window. Try switching
                to &ldquo;All Time&rdquo;.
              </div>
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {buriedList.slice(0, 12).map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() =>
                      onSelectEntity({
                        kind: b.kind === "track" ? "track" : "artist",
                        key: b.key,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5 text-left transition-colors hover:border-[#F5A623]/40 hover:bg-[#1C1C22]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Artwork
                        variant={b.kind === "track" ? "track" : "artist"}
                        size="sm"
                        name={b.name}
                        artist={b.artist ?? b.name}
                        uri={b.kind === "track" ? b.key : null}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                          {b.name}
                        </div>
                        <div className="truncate text-xs text-[#71717A]">
                          {b.artist ? `${b.artist} · ` : ""}Peak {b.peakYear} ·
                          Last {formatDateShort(b.lastListenTs)}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="tabular-nums text-xs font-bold text-[#F5A623]">
                        {b.priorPlays} prior
                      </div>
                      <div className="tabular-nums text-[11px] text-[#71717A]">
                        {b.recentPlays} last 12m
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SpotlightCard>
        </div>
      </RevealSection>
    </div>
  );
}
