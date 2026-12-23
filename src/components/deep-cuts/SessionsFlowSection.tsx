"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Disc3,
  Layers,
  Loader2,
  MousePointerClick,
  Repeat,
  RotateCcw,
  Zap,
} from "lucide-react";
import type { DeepCutsSlice } from "@/types/deepCuts";
import type { SelectedEntity, ViewMode } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import {
  formatDateShort,
  formatDurationCompact,
  formatLocalDateTimeShort,
  formatLocalTimeShort,
  formatMinutes,
} from "@/lib/format";

const SESSION_GAP_PRESETS = [5, 10, 15, 30, 60] as const;

interface SessionsFlowSectionProps {
  deepCuts: DeepCutsSlice;
  part?: "all" | "sessions" | "flow";
  viewMode?: ViewMode;
  isRecomputing: boolean;
  onChangeSessionGap: (minutes: number) => Promise<boolean>;
  onSelectEntity: (entity: SelectedEntity) => void;
}

type PairMode = "all" | "autoFlow" | "manual";

export function SessionsFlowSection({
  deepCuts,
  part = "all",
  viewMode = "deep",
  isRecomputing,
  onChangeSessionGap,
  onSelectEntity,
}: SessionsFlowSectionProps) {
  const { sessions, playbackPairs, runItBack, onDemand } = deepCuts;
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [pairMode, setPairMode] = useState<PairMode>("all");
  const [pairKind, setPairKind] = useState<"tracks" | "artists">("tracks");
  const [customGap, setCustomGap] = useState<string>(
    String(sessions.thresholdMinutes)
  );

  useEffect(() => {
    setCustomGap(String(sessions.thresholdMinutes));
  }, [sessions.thresholdMinutes]);

  const parsedCustomGap = Number(customGap);
  const isCustomGapValid =
    customGap.trim() !== "" &&
    Number.isFinite(parsedCustomGap) &&
    Number.isInteger(parsedCustomGap) &&
    parsedCustomGap >= 1 &&
    parsedCustomGap <= 180;
  const canApplyCustomGap =
    isCustomGapValid &&
    parsedCustomGap !== sessions.thresholdMinutes &&
    !isRecomputing;

  const handleApplyCustomGap = () => {
    if (!canApplyCustomGap) return;
    void onChangeSessionGap(parsedCustomGap);
  };

  const trackPairsList = playbackPairs.tracksMerged[pairMode];
  const artistPairsList = playbackPairs.artists[pairMode];
  const runList = runItBack.topMerged;

  const showSessions = part === "all" || part === "sessions";
  const showFlow = part === "all" || part === "flow";

  return (
    <div id={showSessions ? "dc-sessions" : "dc-flow"} className="scroll-mt-36 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#22E58B]" />
          <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
            {showSessions && showFlow
              ? "Sessions, Flow & Replays"
              : showSessions
              ? "Marathon Sessions"
              : "Playback Flow & Replays"}
          </h2>
          {showSessions && viewMode === "simple" && (
            <span className="tabular-nums rounded-full border border-white/[0.08] bg-[#16161A] px-2.5 py-0.5 text-[11px] text-[#71717A]">
              {sessions.thresholdMinutes}m gap
            </span>
          )}
        </div>

        {showSessions && viewMode === "deep" && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA]">
            {isRecomputing ? (
              <Loader2 className="h-3 w-3 animate-spin text-[#22E58B]" />
            ) : null}
            Session gap:
          </span>

          <div className="flex items-center gap-1">
            {SESSION_GAP_PRESETS.map((preset) => {
              const active = sessions.thresholdMinutes === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={isRecomputing}
                  onClick={() => {
                    if (!active) void onChangeSessionGap(preset);
                  }}
                  className={`tabular-nums rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                    active
                      ? "bg-[#22E58B] text-[#09090B]"
                      : "bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {preset}m
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleApplyCustomGap();
            }}
            className="flex items-center gap-1.5 border-l border-white/[0.08] pl-2"
          >
            <input
              type="number"
              min={1}
              max={180}
              step={1}
              value={customGap}
              disabled={isRecomputing}
              onChange={(e) => setCustomGap(e.target.value)}
              aria-label="Custom session gap in minutes"
              className="tabular-nums w-14 rounded-md border border-white/[0.1] bg-[#16161A] px-2 py-0.5 text-[11px] font-semibold text-[#FAFAFA] outline-none focus:border-[#22E58B]/60 disabled:opacity-50"
            />
            <span className="text-[11px] text-[#71717A]">min</span>
            <button
              type="submit"
              disabled={!canApplyCustomGap}
              className="rounded-md bg-[#22E58B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#22E58B] transition-colors hover:bg-[#22E58B]/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Apply
            </button>
          </form>
        </div>
        )}
      </div>

      {/* 1. Marathon Sessions KPIs */}
      {showSessions && (
      <>
      <RevealSection>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                Longest Nonstop Marathon
                <InfoTooltip
                  text={`Songs played less than ${sessions.thresholdMinutes} ${
                    sessions.thresholdMinutes === 1 ? "minute" : "minutes"
                  } apart count as one session. Duration shows actual music played, not paused gaps.`}
                />
              </span>
              <Clock className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber
                value={
                  sessions.longestSession
                    ? formatMinutes(sessions.longestSession.durationMs)
                    : 0
                }
              />
              <span className="ml-1.5 text-sm font-medium text-[#71717A]">
                min
              </span>
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {sessions.longestSession
                ? `${sessions.longestSession.playCount} plays · ${formatDateShort(
                    sessions.longestSession.startIso
                  )}`
                : "No session recorded"}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span>Avg Session Length</span>
              <Layers className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={formatMinutes(sessions.avgSessionMs)} />
              <span className="ml-1.5 text-sm font-medium text-[#71717A]">
                min
              </span>
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {sessions.totalSessions.toLocaleString()} total sessions
            </div>
          </SpotlightCard>

          <SpotlightCard accent="amber" className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                One-Song Visits
                <InfoTooltip
                  text={`How often you opened Spotify, played just a single song, and stopped for at least ${sessions.thresholdMinutes} ${
                    sessions.thresholdMinutes === 1 ? "minute" : "minutes"
                  }.`}
                />
              </span>
              <Zap className="h-4 w-4 text-[#F5A623]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber
                value={sessions.oneSongPct}
                formatter={(n) => `${n.toFixed(1)}%`}
              />
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {sessions.oneSongVisits.toLocaleString()} single-track visits
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                Run It Back Moments
                <InfoTooltip text="Total times you played the same song twice in a row or pressed the Back button to restart it." />
              </span>
              <Repeat className="h-4 w-4 text-[#22E58B]" />
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              <AnimatedNumber value={runItBack.totalMoments} />
            </div>
            <div className="tabular-nums mt-1.5 text-xs text-[#71717A]">
              {runItBack.backToBackCount.toLocaleString()} loops ·{" "}
              {runItBack.rewindCount.toLocaleString()} rewinds
            </div>
          </SpotlightCard>
        </div>
      </RevealSection>

      {/* Collapsible Sessions Explorer */}
      <RevealSection delay={0.04}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                Sessions Explorer
              </h3>
              <p className="text-xs text-[#71717A]">
                Top 10 longest continuous sessions — click any row to inspect the tracklist
              </p>
            </div>
            <span className="tabular-nums text-[11px] text-[#71717A]">
              {sessions.topSessions.length} sessions
            </span>
          </div>

          {sessions.topSessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              Not enough plays in this range to build sessions.
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.topSessions.map((s, idx) => {
                const isOpen = expandedSessionId === s.id;
                return (
                  <div
                    key={s.id}
                    className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#16161A]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSessionId(isOpen ? null : s.id)
                      }
                      className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#22E58B]/12 text-xs font-bold text-[#22E58B]">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                            {s.topArtists.join(" · ")}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#71717A]">
                            {formatLocalDateTimeShort(s.startIso)} →{" "}
                            {formatLocalDateTimeShort(s.endIso)}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right">
                          <div className="tabular-nums text-sm font-bold text-[#22E58B]">
                            {formatDurationCompact(s.durationMs)}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#71717A]">
                            {s.playCount} tracks
                          </div>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-[#71717A] transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#22E58B]" : ""
                          }`}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-white/[0.06]"
                        >
                          <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.04] px-4 py-2">
                            {s.tracks.map((tr, ti) => (
                              <button
                                key={`${tr.key}-${ti}`}
                                type="button"
                                onClick={() =>
                                  onSelectEntity({ kind: "track", key: tr.key })
                                }
                                className="flex w-full items-center justify-between gap-3 py-2 text-left text-xs transition-colors hover:text-[#22E58B]"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="tabular-nums w-5 text-[11px] text-[#71717A]">
                                    {ti + 1}.
                                  </span>
                                  <span className="truncate font-medium text-[#FAFAFA]">
                                    {tr.name}
                                  </span>
                                  <span className="truncate text-[#71717A]">
                                    {tr.artist}
                                  </span>
                                </div>
                                <span className="tabular-nums shrink-0 text-[11px] text-[#71717A]">
                                  {formatLocalTimeShort(tr.tsIso)} ·{" "}
                                  {formatDurationCompact(tr.ms)}
                                </span>
                              </button>
                            ))}
                            {s.totalTracksInSession > s.tracks.length && (
                              <div className="py-2 text-center text-[11px] text-[#71717A]">
                                Showing first {s.tracks.length} of{" "}
                                {s.totalTracksInSession} tracks
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>
      </>
      )}

      {/* 2. Playback Pairs */}
      {showFlow && (
      <>
      <RevealSection delay={0.06}>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                Playback Pairs (&ldquo;Next Up&rdquo; Chains)
                <InfoTooltip text="Songs or artists played right after each other in the same session. Auto-Flow = started automatically; Manual = you picked the next song." />
              </h3>
              <p className="text-xs text-[#71717A]">
                Most frequent consecutive transitions inside a session (self-loops counted in Run It Back)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                {(["tracks", "artists"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPairKind(k)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                      pairKind === k
                        ? "bg-white/[0.14] text-[#FAFAFA]"
                        : "text-[#71717A] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                {(
                  [
                    { id: "all", label: "All Chains" },
                    { id: "autoFlow", label: "Auto-Flow" },
                    { id: "manual", label: "Manual Picks" },
                  ] as const
                ).map((m) => {
                  const active = pairMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPairMode(m.id)}
                      className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="pairs-mode-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 35 }}
                          className="absolute inset-0 rounded-md bg-[#22E58B]"
                        />
                      )}
                      <span className="relative z-10">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {pairKind === "tracks" ? (
            trackPairsList.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#71717A]">
                No track transition chains found for this filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {trackPairsList.slice(0, 10).map((p, idx) => (
                  <div
                    key={`${p.fromKey}-${p.toKey}-${idx}`}
                    className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({ kind: "track", key: p.fromKey })
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left transition-colors hover:text-[#22E58B]"
                    >
                      <Artwork
                        variant="track"
                        size="sm"
                        name={p.fromName}
                        artist={p.fromArtist}
                        uri={p.fromKey}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                          {p.fromName}
                        </div>
                        <div className="truncate text-[10px] text-[#71717A]">
                          {p.fromArtist}
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 flex-col items-center">
                      <ArrowRight className="h-3.5 w-3.5 text-[#22E58B]" />
                      <span className="tabular-nums rounded-full bg-[#22E58B]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#22E58B]">
                        {p.count}×
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectEntity({ kind: "track", key: p.toKey })
                      }
                      className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right transition-colors hover:text-[#22E58B]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                          {p.toName}
                        </div>
                        <div className="truncate text-[10px] text-[#71717A]">
                          {p.toArtist}
                        </div>
                      </div>
                      <Artwork
                        variant="track"
                        size="sm"
                        name={p.toName}
                        artist={p.toArtist}
                        uri={p.toKey}
                      />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : artistPairsList.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No artist transition chains found for this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {artistPairsList.slice(0, 10).map((p, idx) => (
                <div
                  key={`${p.fromArtist}-${p.toArtist}-${idx}`}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity({ kind: "artist", key: p.fromArtist })
                    }
                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-[#FAFAFA] transition-colors hover:text-[#22E58B]"
                  >
                    <Artwork
                      variant="artist"
                      size="sm"
                      name={p.fromArtist}
                      artist={p.fromArtist}
                    />
                    <span className="truncate">{p.fromArtist}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ArrowRight className="h-3.5 w-3.5 text-[#22E58B]" />
                    <span className="tabular-nums rounded-full bg-[#22E58B]/12 px-2 py-0.5 text-[10px] font-bold text-[#22E58B]">
                      {p.count}×
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity({ kind: "artist", key: p.toArtist })
                    }
                    className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right text-xs font-semibold text-[#FAFAFA] transition-colors hover:text-[#22E58B]"
                  >
                    <span className="truncate">{p.toArtist}</span>
                    <Artwork
                      variant="artist"
                      size="sm"
                      name={p.toArtist}
                      artist={p.toArtist}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>

      {/* 3. Run It Back Leaderboard + 4. On-Demand vs Passive Gauge */}
      <RevealSection delay={0.08}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Run It Back */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="text-base font-bold tracking-tight text-[#FAFAFA]">
                  &ldquo;Run It Back&rdquo; Leaderboard
                </h3>
                <p className="text-xs text-[#71717A]">
                  Immediate back-to-back loops + <code className="text-[#A1A1AA]">backbtn</code> rewinds
                </p>
              </div>
            </div>

            {runList.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#71717A]">
                No immediate replays or rewinds found in this range.
              </div>
            ) : (
              <div className="space-y-2">
                {runList.slice(0, 8).map((item, idx) => (
                  <button
                    key={`${item.key}-${idx}`}
                    type="button"
                    onClick={() =>
                      onSelectEntity({ kind: "track", key: item.key })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5 text-left transition-colors hover:border-[#22E58B]/35 hover:bg-[#1C1C22]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Artwork
                        variant="track"
                        size="sm"
                        name={item.name}
                        artist={item.artist}
                        uri={item.key}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#FAFAFA]">
                          {item.name}
                        </div>
                        <div className="truncate text-[11px] text-[#71717A]">
                          {item.artist}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px]">
                      <span className="tabular-nums rounded-md bg-[#22E58B]/12 px-2 py-0.5 font-medium text-[#22E58B]">
                        {item.backToBack} loops
                      </span>
                      <span className="tabular-nums rounded-md bg-[#F5A623]/12 px-2 py-0.5 font-medium text-[#F5A623]">
                        {item.rewinds} rewinds
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SpotlightCard>

          {/* On-Demand vs Passive */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <MousePointerClick className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  On-Demand vs. Passive Plays
                  <InfoTooltip text="On-Demand means you tapped or searched the song yourself. Auto-Flow means Spotify played it automatically after the previous song ended." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  Deliberate <code className="text-[#A1A1AA]">clickrow</code> picks vs. passive <code className="text-[#A1A1AA]">trackdone</code> flow
                </p>
              </div>
            </div>

            {/* Split Bar */}
            <div className="mb-4 space-y-2">
              <div className="flex items-end justify-between text-xs">
                <div>
                  <div className="text-[#71717A]">On-Demand</div>
                  <div className="tabular-nums text-xl font-extrabold text-[#22E58B]">
                    {onDemand.clickrowPct.toFixed(1)}%
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[#71717A]">Other</div>
                  <div className="tabular-nums text-sm font-bold text-[#F5A623]">
                    {onDemand.otherPct.toFixed(1)}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[#71717A]">Auto-Flow</div>
                  <div className="tabular-nums text-xl font-extrabold text-[#FAFAFA]">
                    {onDemand.trackdonePct.toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div
                  className="h-full bg-[#22E58B]"
                  initial={{ width: 0 }}
                  animate={{ width: `${onDemand.clickrowPct}%` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.div
                  className="h-full bg-[#F5A623]"
                  initial={{ width: 0 }}
                  animate={{ width: `${onDemand.otherPct}%` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.div
                  className="h-full bg-white/30"
                  initial={{ width: 0 }}
                  animate={{ width: `${onDemand.trackdonePct}%` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              {onDemand.otherBreakdown.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {onDemand.otherBreakdown.map((r) => (
                    <span
                      key={r.reason}
                      className="tabular-nums rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#A1A1AA]"
                    >
                      {r.label} {r.pct.toFixed(1)}%
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Most Sought Out Tracks */}
            <div className="border-t border-white/[0.06] pt-3.5">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Most Deliberately Sought-Out Tracks (10+ plays)
              </div>
              {onDemand.mostSoughtTracks.length === 0 ? (
                <div className="py-3 text-xs text-[#71717A]">
                  No tracks meet the 10-play threshold in this slice.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {onDemand.mostSoughtTracks.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() =>
                        onSelectEntity({ kind: "track", key: t.key })
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#16161A] px-3 py-2 text-left text-xs transition-colors hover:bg-[#1C1C22]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Disc3 className="h-3.5 w-3.5 shrink-0 text-[#22E58B]" />
                        <span className="truncate font-semibold text-[#FAFAFA]">
                          {t.name}
                        </span>
                        <span className="truncate text-[#71717A]">
                          {t.artist}
                        </span>
                      </div>
                      <span className="tabular-nums shrink-0 font-bold text-[#22E58B]">
                        {t.clickrowPct.toFixed(0)}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>
      </RevealSection>
      </>
      )}
    </div>
  );
}
