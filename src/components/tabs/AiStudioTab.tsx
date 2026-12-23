"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Compass,
  Disc3,
  Flame,
  GitCompare,
  Ghost,
  Mic2,
  Radar,
  RefreshCw,
  Sparkles,
  Trophy,
  AlertCircle,
} from "lucide-react";
import type {
  EntityIndex,
  PlayMode,
  SelectedEntity,
  SummarySlice,
  UserListeningSummaryV1,
} from "@/types/summary";
import type {
  AiInsightApiResponse,
  AiLaunchRequest,
  AiOutputMap,
  ArtistDeepDiveOutput,
  CompareArtistsOutput,
  MusicTasteRoastOutput,
  NextObsessionOutput,
  SongAutopsyOutput,
  StopListeningOutput,
  TemplateId,
} from "@/lib/aiSchemas";
import { buildDeepScanDossier } from "@/lib/deepScanDossier";
import { DeepScanReport } from "@/components/ai/DeepScanReport";
import { getCachedAiInsight, setCachedAiInsight } from "@/lib/storage";
import {
  SearchableCombobox,
  type ComboboxOption,
} from "@/components/ui/SearchableCombobox";
import { RadialGauge } from "@/components/ui/RadialGauge";
import { Artwork } from "@/components/ui/Artwork";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import {
  formatDurationCompact,
  formatHourLabel,
  formatMonthLabel,
} from "@/lib/format";

interface AiStudioTabProps {
  summary: UserListeningSummaryV1;
  entityIndex: EntityIndex;
  slice: SummarySlice;
  years: string[];
  selectedYear: string;
  playMode: PlayMode;
  isDemo: boolean;
  launchRequest: AiLaunchRequest | null;
  onLaunchHandled: () => void;
  onSelectEntity: (entity: SelectedEntity) => void;
}

const TEMPLATES: Array<{
  id: TemplateId;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  featured?: boolean;
}> = [
  {
    id: "deep_scan",
    title: "Deep Scan",
    desc: "Full-history anomaly & trend magazine",
    icon: Radar,
    featured: true,
  },
  {
    id: "artist_deep_dive",
    title: "Artist Deep-Dive",
    desc: "Archetype, loyalty score & peak phase",
    icon: Mic2,
  },
  {
    id: "song_autopsy",
    title: "Song Autopsy",
    desc: "3-stage emotional arc & burnout risk",
    icon: Disc3,
  },
  {
    id: "stop_listening",
    title: "Why Did I Stop?",
    desc: "Drop-off diagnosis & comeback odds",
    icon: Ghost,
  },
  {
    id: "compare_artists",
    title: "Compare Artists",
    desc: "Head-to-head loyalty, binge & skips",
    icon: GitCompare,
  },
  {
    id: "music_taste_roast",
    title: "Taste Roast",
    desc: "Brutal stats & chaos index",
    icon: Flame,
  },
  {
    id: "next_obsession",
    title: "Next Obsession",
    desc: "4 tailored track recommendations",
    icon: Compass,
  },
];

export function AiStudioTab({
  summary,
  entityIndex,
  slice,
  years,
  selectedYear,
  playMode,
  isDemo,
  launchRequest,
  onLaunchHandled,
  onSelectEntity,
}: AiStudioTabProps) {
  const [templateId, setTemplateId] = useState<TemplateId>("deep_scan");
  const [stopKind, setStopKind] = useState<"artist" | "track">("artist");
  const [seedMode, setSeedMode] = useState<"artist" | "top5">("artist");
  const [roastScope, setRoastScope] = useState<string>(
    selectedYear === "all" ? "all" : selectedYear
  );

  const artistOptions: ComboboxOption[] = useMemo(
    () =>
      Object.values(entityIndex.artists)
        .sort((a, b) => b.totalMs - a.totalMs)
        .map((a) => ({
          value: a.name,
          label: a.name,
          sublabel: `${a.uniqueDays} days`,
          meta: formatDurationCompact(a.totalMs),
          artwork: { variant: "artist", name: a.name, artist: a.name },
        })),
    [entityIndex.artists]
  );

  const trackOptions: ComboboxOption[] = useMemo(
    () =>
      Object.values(entityIndex.tracks)
        .sort((a, b) => b.totalMs - a.totalMs)
        .map((t) => ({
          value: t.key,
          label: t.name,
          sublabel: t.artist,
          meta: `${t.plays} plays`,
          artwork: {
            variant: "track",
            name: t.name,
            artist: t.artist,
            uri: t.uri ?? t.key,
          },
        })),
    [entityIndex.tracks]
  );

  const [primaryArtist, setPrimaryArtist] = useState<string>(
    artistOptions[0]?.value ?? ""
  );
  const [secondaryArtist, setSecondaryArtist] = useState<string>(
    artistOptions[1]?.value ?? ""
  );
  const [primaryTrack, setPrimaryTrack] = useState<string>(
    trackOptions[0]?.value ?? ""
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiInsightApiResponse | null>(null);
  const autoRunRef = useRef(false);

  const buildMetricsForRequest = useCallback(
    (
      tid: TemplateId,
      opts: {
        pArtist: string;
        sArtist: string;
        pTrack: string;
        sKind: "artist" | "track";
        rScope: string;
        sdMode: "artist" | "top5";
      }
    ): { metrics: Record<string, unknown>; cacheKey: string } | null => {
      switch (tid) {
        case "deep_scan": {
          const scopeKey = opts.rScope === "all" ? "all" : opts.rScope;
          const targetSlice =
            summary.slices[playMode][scopeKey] ?? summary.slices[playMode].all;
          const dossier = buildDeepScanDossier({
            summary,
            slice: targetSlice,
            entityIndex,
            scope: scopeKey,
            playMode,
          });
          return {
            cacheKey: `${tid}:${scopeKey}:${playMode}:${isDemo}:${summary.generatedAt}`,
            metrics: dossier as unknown as Record<string, unknown>,
          };
        }
        case "artist_deep_dive": {
          const a = entityIndex.artists[opts.pArtist];
          if (!a) return null;
          return {
            cacheKey: `${tid}:${a.name}:${playMode}:${isDemo}`,
            metrics: {
              artistName: a.name,
              plays: a.plays,
              minutes: Math.round(a.totalMs / 60000),
              uniqueDays: a.uniqueDays,
              uniqueTracks: a.uniqueTracks,
              skipRate: Number(a.skipRate.toFixed(1)),
              shuffleRate: Number(a.shuffleRate.toFixed(1)),
              firstListen: a.firstListenTs.slice(0, 10),
              lastListen: a.lastListenTs.slice(0, 10),
              peakMonth: formatMonthLabel(a.peakMonth),
              peakHour: formatHourLabel(a.peakHour),
              bingePlays: a.bingePlays,
              recentYearPlays: a.recentYearPlays,
              topTracks: a.topTracks.slice(0, 4).map((t) => t.name),
            },
          };
        }
        case "song_autopsy": {
          const t = entityIndex.tracks[opts.pTrack];
          if (!t) return null;
          return {
            cacheKey: `${tid}:${t.key}:${playMode}:${isDemo}`,
            metrics: {
              trackName: t.name,
              artistName: t.artist,
              albumName: t.album,
              plays: t.plays,
              minutes: Math.round(t.totalMs / 60000),
              uniqueDays: t.uniqueDays,
              skipRate: Number(t.skipRate.toFixed(1)),
              avgSecondsBeforeSkip: Math.round(t.avgMsBeforeSkip / 1000),
              bingePlays: t.bingePlays,
              bingeDate: t.bingeDate,
              peakMonth: formatMonthLabel(t.peakMonth),
              peakHour: formatHourLabel(t.peakHour),
              firstListen: t.firstListenTs.slice(0, 10),
              lastListen: t.lastListenTs.slice(0, 10),
              recentYearPlays: t.recentYearPlays,
            },
          };
        }
        case "stop_listening": {
          if (opts.sKind === "artist") {
            const a = entityIndex.artists[opts.pArtist];
            if (!a) return null;
            return {
              cacheKey: `${tid}:artist:${a.name}:${playMode}:${isDemo}`,
              metrics: {
                kind: "artist",
                name: a.name,
                plays: a.plays,
                minutes: Math.round(a.totalMs / 60000),
                uniqueDays: a.uniqueDays,
                skipRate: Number(a.skipRate.toFixed(1)),
                peakMonth: formatMonthLabel(a.peakMonth),
                firstListen: a.firstListenTs.slice(0, 10),
                lastListen: a.lastListenTs.slice(0, 10),
                recentYearPlays: a.recentYearPlays,
              },
            };
          } else {
            const t = entityIndex.tracks[opts.pTrack];
            if (!t) return null;
            return {
              cacheKey: `${tid}:track:${t.key}:${playMode}:${isDemo}`,
              metrics: {
                kind: "track",
                name: `${t.name} by ${t.artist}`,
                plays: t.plays,
                minutes: Math.round(t.totalMs / 60000),
                uniqueDays: t.uniqueDays,
                skipRate: Number(t.skipRate.toFixed(1)),
                peakMonth: formatMonthLabel(t.peakMonth),
                firstListen: t.firstListenTs.slice(0, 10),
                lastListen: t.lastListenTs.slice(0, 10),
                recentYearPlays: t.recentYearPlays,
              },
            };
          }
        }
        case "compare_artists": {
          const a = entityIndex.artists[opts.pArtist];
          const b = entityIndex.artists[opts.sArtist];
          if (!a || !b) return null;
          return {
            cacheKey: `${tid}:${a.name}:${b.name}:${playMode}:${isDemo}`,
            metrics: {
              artistA: a.name,
              artistAMinutes: Math.round(a.totalMs / 60000),
              artistAPlays: a.plays,
              artistADays: a.uniqueDays,
              artistABinge: a.bingePlays,
              artistASkipRate: Number(a.skipRate.toFixed(1)),
              artistAPeakMonth: formatMonthLabel(a.peakMonth),
              artistB: b.name,
              artistBMinutes: Math.round(b.totalMs / 60000),
              artistBPlays: b.plays,
              artistBDays: b.uniqueDays,
              artistBBinge: b.bingePlays,
              artistBSkipRate: Number(b.skipRate.toFixed(1)),
              artistBPeakMonth: formatMonthLabel(b.peakMonth),
            },
          };
        }
        case "music_taste_roast": {
          const { kpis, hourly, topArtists } = slice;
          let peakH = hourly[0];
          for (const h of hourly) {
            if (h.ms > peakH.ms) peakH = h;
          }
          const shuffleTotal = kpis.shufflePlays + kpis.linearPlays;
          const shufflePct =
            shuffleTotal > 0 ? (kpis.shufflePlays / shuffleTotal) * 100 : 0;
          const scopeLabel = opts.rScope === "all" ? "All Time" : opts.rScope;
          return {
            cacheKey: `${tid}:${opts.rScope}:${selectedYear}:${playMode}:${isDemo}`,
            metrics: {
              scope: scopeLabel,
              totalMinutes: Math.round(kpis.totalMs / 60000),
              totalHours: Math.round(kpis.totalMs / 3600000),
              totalPlays: kpis.totalPlays,
              uniqueArtists: kpis.uniqueArtists,
              uniqueTracks: kpis.uniqueTracks,
              longestStreakDays: kpis.longestStreakDays,
              skipRate: Number(kpis.skipRate.toFixed(1)),
              shufflePct: Number(shufflePct.toFixed(1)),
              peakHour: formatHourLabel(peakH.hour),
              topArtist: topArtists[0]?.name ?? "Unknown",
              top5Artists: topArtists.slice(0, 5).map((a) => a.name),
            },
          };
        }
        case "next_obsession": {
          if (opts.sdMode === "artist") {
            const a = entityIndex.artists[opts.pArtist];
            if (!a) return null;
            return {
              cacheKey: `${tid}:artist:${a.name}:${playMode}:${isDemo}`,
              metrics: {
                seedLabel: a.name,
                topTracks: a.topTracks.slice(0, 4).map((t) => t.name),
                peakHour: formatHourLabel(a.peakHour),
                skipRate: Number(a.skipRate.toFixed(1)),
              },
            };
          } else {
            const top5 = slice.topArtists.slice(0, 5).map((a) => a.name);
            return {
              cacheKey: `${tid}:top5:${selectedYear}:${playMode}:${isDemo}`,
              metrics: {
                seedLabel: top5.join(", "),
                top5Artists: top5,
                topTracks: slice.topTracks.slice(0, 5).map((t) => t.name),
              },
            };
          }
        }
      }
    },
    [entityIndex, isDemo, playMode, selectedYear, slice, summary]
  );

  const runAnalysis = useCallback(
    async (
      forceRegenerate = false,
      override?: {
        tid: TemplateId;
        pArtist: string;
        sArtist: string;
        pTrack: string;
        sKind: "artist" | "track";
        rScope: string;
        sdMode: "artist" | "top5";
      }
    ) => {
      const tid = override?.tid ?? templateId;
      const built = buildMetricsForRequest(
        tid,
        override ?? {
          pArtist: primaryArtist,
          sArtist: secondaryArtist,
          pTrack: primaryTrack,
          sKind: stopKind,
          rScope: roastScope,
          sdMode: seedMode,
        }
      );
      if (!built) {
        setError("Please select a valid artist or track first.");
        return;
      }

      setError(null);
      if (!forceRegenerate) {
        const cached = getCachedAiInsight<AiInsightApiResponse>(built.cacheKey);
        if (cached) {
          setResult(cached);
          return;
        }
      }

      setLoading(true);
      try {
        const res = await fetch("/api/ai/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            templateId: tid,
            isDemoMode: isDemo,
            metrics: built.metrics,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error ?? "Request failed.");
        }
        const typed = json as AiInsightApiResponse;
        setCachedAiInsight(built.cacheKey, typed);
        setResult(typed);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not generate insight."
        );
      } finally {
        setLoading(false);
      }
    },
    [
      buildMetricsForRequest,
      isDemo,
      primaryArtist,
      primaryTrack,
      roastScope,
      secondaryArtist,
      seedMode,
      stopKind,
      templateId,
    ]
  );

  // Handle pre-filled launch from Entity Detail Drawer
  useEffect(() => {
    if (!launchRequest) return;
    const tid = launchRequest.templateId;
    setTemplateId(tid);
    const nextArtist =
      launchRequest.entityKind === "track"
        ? primaryArtist
        : launchRequest.primaryKey || primaryArtist;
    const nextTrack =
      launchRequest.entityKind === "track" || tid === "song_autopsy"
        ? launchRequest.primaryKey || primaryTrack
        : primaryTrack;
    const nextKind = launchRequest.entityKind ?? stopKind;

    if (launchRequest.entityKind === "track" || tid === "song_autopsy") {
      setPrimaryTrack(nextTrack);
    } else if (launchRequest.primaryKey) {
      setPrimaryArtist(nextArtist);
    }
    if (launchRequest.entityKind) setStopKind(launchRequest.entityKind);
    if (tid === "next_obsession" && launchRequest.primaryKey) {
      setSeedMode("artist");
    }

    autoRunRef.current = true;
    onLaunchHandled();
    void runAnalysis(false, {
      tid,
      pArtist: nextArtist,
      sArtist: secondaryArtist,
      pTrack: nextTrack,
      sKind: nextKind,
      rScope: roastScope,
      sdMode: tid === "next_obsession" ? "artist" : seedMode,
    });
  }, [launchRequest, onLaunchHandled, primaryArtist, primaryTrack, roastScope, runAnalysis, secondaryArtist, seedMode, stopKind]);

  return (
    <div className="space-y-6">
      {/* Template Picker */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        {TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          const active = templateId === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setTemplateId(tpl.id);
                setResult(null);
                setError(null);
              }}
              className={`relative flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? "border-[#22E58B]/50 bg-[#22E58B]/[0.08]"
                  : tpl.featured
                  ? "border-[#22E58B]/25 bg-[#111114] hover:border-[#22E58B]/45 hover:bg-[#16161A]"
                  : "border-white/[0.08] bg-[#111114] hover:border-white/[0.16] hover:bg-[#16161A]"
              }`}
            >
              {tpl.featured && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-[#22E58B]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#22E58B]">
                  New
                </span>
              )}
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  active
                    ? "bg-[#22E58B] text-[#09090B]"
                    : "bg-white/[0.06] text-[#A1A1AA]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#FAFAFA]">
                  {tpl.title}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-[#71717A]">
                  {tpl.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Parameter Builder */}
      <SpotlightCard className="relative z-20 p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            {templateId === "deep_scan" && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                  Scan Scope
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {["all", ...years].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setRoastScope(y)}
                      className={`tabular-nums rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        roastScope === y
                          ? "bg-[#22E58B] text-[#09090B]"
                          : "border border-white/[0.1] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {y === "all" ? "All Time" : y}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {templateId === "artist_deep_dive" && (
              <SearchableCombobox
                label="Select Artist"
                placeholder="Choose an artist…"
                options={artistOptions}
                value={primaryArtist}
                onChange={setPrimaryArtist}
              />
            )}

            {templateId === "song_autopsy" && (
              <SearchableCombobox
                label="Select Track"
                placeholder="Choose a track…"
                options={trackOptions}
                value={primaryTrack}
                onChange={setPrimaryTrack}
              />
            )}

            {templateId === "stop_listening" && (
              <>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                    Target Type
                  </label>
                  <div className="flex rounded-xl border border-white/[0.1] bg-[#16161A] p-1">
                    {(["artist", "track"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStopKind(k)}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-medium capitalize transition-colors ${
                          stopKind === k
                            ? "bg-[#22E58B] text-[#09090B]"
                            : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
                {stopKind === "artist" ? (
                  <SearchableCombobox
                    label="Select Artist"
                    options={artistOptions}
                    value={primaryArtist}
                    onChange={setPrimaryArtist}
                  />
                ) : (
                  <SearchableCombobox
                    label="Select Track"
                    options={trackOptions}
                    value={primaryTrack}
                    onChange={setPrimaryTrack}
                  />
                )}
              </>
            )}

            {templateId === "compare_artists" && (
              <>
                <SearchableCombobox
                  label="Artist A"
                  options={artistOptions}
                  value={primaryArtist}
                  onChange={setPrimaryArtist}
                />
                <SearchableCombobox
                  label="Artist B"
                  options={artistOptions}
                  value={secondaryArtist}
                  onChange={setSecondaryArtist}
                />
              </>
            )}

            {templateId === "music_taste_roast" && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                  Roast Scope
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {["all", ...years].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setRoastScope(y)}
                      className={`tabular-nums rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        roastScope === y
                          ? "bg-[#22E58B] text-[#09090B]"
                          : "border border-white/[0.1] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {y === "all" ? "All Time" : y}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {templateId === "next_obsession" && (
              <>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                    Seed Source
                  </label>
                  <div className="flex rounded-xl border border-white/[0.1] bg-[#16161A] p-1">
                    <button
                      type="button"
                      onClick={() => setSeedMode("artist")}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                        seedMode === "artist"
                          ? "bg-[#22E58B] text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Seed Artist
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeedMode("top5")}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                        seedMode === "top5"
                          ? "bg-[#22E58B] text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Top 5 Overall
                    </button>
                  </div>
                </div>
                {seedMode === "artist" && (
                  <SearchableCombobox
                    label="Seed Artist"
                    options={artistOptions}
                    value={primaryArtist}
                    onChange={setPrimaryArtist}
                  />
                )}
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {result && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void runAnalysis(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#16161A] px-3.5 py-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                {templateId === "deep_scan" ? "Re-scan" : "Regenerate"}
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => void runAnalysis(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#22E58B] px-5 py-2.5 text-xs font-bold text-[#09090B] transition-all hover:brightness-110 disabled:opacity-50"
            >
              {templateId === "deep_scan" ? (
                <Radar className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {loading
                ? templateId === "deep_scan"
                  ? "Scanning…"
                  : "Analyzing…"
                : templateId === "deep_scan"
                ? "Run Deep Scan"
                : "Analyze"}
            </button>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#71717A]">
          Only compact, pre-aggregated metrics are sent to{" "}
          <code className="text-[#A1A1AA]">/api/ai/insight</code> — never raw
          listening logs or IP addresses.
        </p>
      </SpotlightCard>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 px-4 py-3 text-xs text-[#FF9E9E]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B6B]" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="skeleton-shimmer h-44 rounded-2xl border border-white/[0.06]" />
          <div className="skeleton-shimmer h-44 rounded-2xl border border-white/[0.06]" />
          <div className="skeleton-shimmer h-28 rounded-2xl border border-white/[0.06] md:col-span-2" />
        </div>
      )}

      {/* Structured Result Card */}
      {!loading && result && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          {result.isMock && (
            <div className="flex items-center justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5A623]/30 bg-[#F5A623]/10 px-3 py-1 text-[11px] font-medium text-[#F5A623]">
                Simulated preview ({result.model === "demo-mode" ? "Demo Mode" : "GEMINI_API_KEY not set"})
              </span>
            </div>
          )}

          {templateId === "deep_scan" && (
            <DeepScanReport
              data={result.data as AiOutputMap["deep_scan"]}
              entityIndex={entityIndex}
              onSelectEntity={onSelectEntity}
            />
          )}
          {templateId === "artist_deep_dive" && (
            <ArtistDeepDiveCard
              data={result.data as AiOutputMap["artist_deep_dive"]}
              artistName={primaryArtist}
            />
          )}
          {templateId === "song_autopsy" && (
            <SongAutopsyCard
              data={result.data as AiOutputMap["song_autopsy"]}
              trackName={entityIndex.tracks[primaryTrack]?.name ?? ""}
              artistName={entityIndex.tracks[primaryTrack]?.artist ?? ""}
              uri={entityIndex.tracks[primaryTrack]?.uri ?? primaryTrack}
            />
          )}
          {templateId === "stop_listening" && (
            <StopListeningCard
              data={result.data as AiOutputMap["stop_listening"]}
              variant={stopKind}
              name={
                stopKind === "artist"
                  ? primaryArtist
                  : entityIndex.tracks[primaryTrack]?.name ?? ""
              }
              artist={
                stopKind === "artist"
                  ? primaryArtist
                  : entityIndex.tracks[primaryTrack]?.artist ?? ""
              }
              uri={
                stopKind === "track"
                  ? entityIndex.tracks[primaryTrack]?.uri ?? primaryTrack
                  : null
              }
            />
          )}
          {templateId === "compare_artists" && (
            <CompareArtistsCard
              data={result.data as AiOutputMap["compare_artists"]}
              artistA={primaryArtist}
              artistB={secondaryArtist}
            />
          )}
          {templateId === "music_taste_roast" && (
            <MusicTasteRoastCard
              data={result.data as AiOutputMap["music_taste_roast"]}
            />
          )}
          {templateId === "next_obsession" && (
            <NextObsessionCard
              data={result.data as AiOutputMap["next_obsession"]}
            />
          )}
        </motion.div>
      )}
    </div>
  );
}

function ArtistDeepDiveCard({
  data,
  artistName,
}: {
  data: ArtistDeepDiveOutput;
  artistName: string;
}) {
  return (
    <SpotlightCard className="p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Artwork
              variant="artist"
              size="lg"
              name={artistName}
              artist={artistName}
              eager
            />
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[#22E58B]/30 bg-[#22E58B]/12 px-3 py-1 text-xs font-semibold text-[#22E58B]">
                {data.archetypeBadge}
              </span>
              <span className="rounded-full border border-white/[0.12] bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#FAFAFA]">
                {data.relationshipStatus}
              </span>
            </div>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-[#FAFAFA]">
            {data.headline}
          </h3>
          <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-3.5 text-sm text-[#A1A1AA]">
            {data.peakObsessionCallout}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {data.phaseTags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-[#A1A1AA]"
              >
                {tag}
              </span>
            ))}
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Similar Vibe Artists
            </div>
            <div className="flex flex-wrap gap-2">
              {data.similarVibeArtists.map((sim) => (
                <span
                  key={sim}
                  className="rounded-full border border-[#22E58B]/20 bg-[#22E58B]/[0.06] px-3 py-1 text-xs font-medium text-[#FAFAFA]"
                >
                  {sim}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-[#F5A623]/25 bg-[#F5A623]/[0.06] px-4 py-2.5 text-xs font-medium text-[#F5A623]">
            {data.roastLine}
          </div>
        </div>
        <div className="flex shrink-0 justify-center">
          <RadialGauge
            value={data.loyaltyScore}
            label="Loyalty Score"
            sublabel="/ 100"
            size={136}
            strokeWidth={11}
          />
        </div>
      </div>
    </SpotlightCard>
  );
}

function SongAutopsyCard({
  data,
  trackName,
  artistName,
  uri,
}: {
  data: SongAutopsyOutput;
  trackName: string;
  artistName: string;
  uri: string | null;
}) {
  const stages = [
    { key: "Discovery", text: data.emotionalArc.discovery, color: "#38BDF8" },
    { key: "Peak", text: data.emotionalArc.peak, color: "#22E58B" },
    { key: "Now", text: data.emotionalArc.now, color: "#F5A623" },
  ];
  const scoreBars = [
    { label: "Replayability", value: data.scores.replayability, color: "#22E58B" },
    { label: "Burnout Risk", value: data.scores.burnoutRisk, color: "#FF6B6B" },
    { label: "Nostalgia", value: data.scores.nostalgia, color: "#F5A623" },
  ];

  return (
    <SpotlightCard className="p-6">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {trackName && (
              <Artwork
                variant="track"
                size="md"
                name={trackName}
                artist={artistName}
                uri={uri}
                eager
              />
            )}
            <span className="rounded-full border border-[#22E58B]/30 bg-[#22E58B]/12 px-3 py-1 text-xs font-semibold text-[#22E58B]">
              {data.statusBadge}
            </span>
          </div>
          <span className="text-xs text-[#A1A1AA]">
            Best fit:{" "}
            <span className="font-medium text-[#FAFAFA]">{data.bestTimeFit}</span>
          </span>
        </div>

        {/* 3-stage Emotional Arc Stepper */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Emotional Arc
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {stages.map((st, idx) => (
              <div
                key={st.key}
                className="rounded-xl border border-white/[0.08] bg-[#16161A] p-4"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-[#09090B]"
                    style={{ backgroundColor: st.color }}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FAFAFA]">
                    {st.key}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#A1A1AA]">
                  {st.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Score Bars */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Track Scores
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {scoreBars.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/[0.06] bg-[#16161A] p-4"
              >
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#A1A1AA]">{s.label}</span>
                  <span className="tabular-nums font-bold text-[#FAFAFA]">
                    {s.value}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: s.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${s.value}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#16161A] p-4 text-xs leading-relaxed text-[#A1A1AA]">
          <span className="font-semibold text-[#FF6B6B]">Skip diagnosis:</span>{" "}
          {data.skipDiagnosis}
        </div>

        <div className="border-t border-white/[0.08] pt-4 text-sm font-medium italic text-[#FAFAFA]">
          &ldquo;{data.oneLiner}&rdquo;
        </div>
      </div>
    </SpotlightCard>
  );
}

function StopListeningCard({
  data,
  variant,
  name,
  artist,
  uri,
}: {
  data: StopListeningOutput;
  variant: "artist" | "track";
  name: string;
  artist: string;
  uri: string | null;
}) {
  return (
    <SpotlightCard accent="amber" className="p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-3">
            {name && (
              <Artwork
                variant={variant}
                size="md"
                name={name}
                artist={artist}
                uri={uri}
                eager
              />
            )}
            <span className="inline-block rounded-full border border-[#F5A623]/30 bg-[#F5A623]/12 px-3 py-1 text-xs font-semibold text-[#F5A623]">
              {data.dropOffBadge}
            </span>
          </div>
          <h3 className="text-base font-bold leading-snug text-[#FAFAFA]">
            {data.declineSummary}
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.evidenceChips.map((chip) => (
              <span
                key={chip}
                className="rounded-lg border border-white/[0.08] bg-[#16161A] px-2.5 py-1 text-xs text-[#A1A1AA]"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 justify-center">
          <RadialGauge
            value={data.comebackProbability}
            label="Comeback Odds"
            sublabel="%"
            color="#F5A623"
            size={136}
            strokeWidth={11}
          />
        </div>
      </div>
    </SpotlightCard>
  );
}

function CompareArtistsCard({
  data,
  artistA,
  artistB,
}: {
  data: CompareArtistsOutput;
  artistA: string;
  artistB: string;
}) {
  const rows = [
    { label: "Loyalty Winner (Unique Days)", winner: data.loyaltyWinner },
    { label: "Binge Winner (Single-Day Peak)", winner: data.bingeWinner },
    { label: "Lowest Skip Rate Winner", winner: data.skipWinner },
  ];

  return (
    <SpotlightCard className="p-6">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#FAFAFA]">
            <Artwork
              variant="artist"
              size="sm"
              name={artistA}
              artist={artistA}
              eager
            />
            <span>{artistA}</span>
            <span className="mx-1 text-[#71717A]">vs</span>
            <span>{artistB}</span>
            <Artwork
              variant="artist"
              size="sm"
              name={artistB}
              artist={artistB}
              eager
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22E58B]/30 bg-[#22E58B]/12 px-3 py-1 text-xs font-semibold text-[#22E58B]">
            <Trophy className="h-3.5 w-3.5" />
            {data.verdictBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {rows.map((r) => (
            <div
              key={r.label}
              className="rounded-xl border border-white/[0.08] bg-[#16161A] p-4"
            >
              <div className="text-[11px] uppercase tracking-wider text-[#71717A]">
                {r.label}
              </div>
              <div className="mt-1.5 text-base font-bold text-[#22E58B]">
                {r.winner}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Era Overlap
            </div>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              {data.eraOverlapNote}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-[#16161A] p-4">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Taste Bridge
            </div>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              {data.tasteBridge}
            </p>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}

function MusicTasteRoastCard({ data }: { data: MusicTasteRoastOutput }) {
  return (
    <SpotlightCard accent="coral" className="p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-[#FF6B6B]/30 bg-[#FF6B6B]/12 px-3 py-1 text-xs font-semibold text-[#FF6B6B]">
              {data.archetype}
            </span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-[#FAFAFA]">
            {data.roastTitle}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {data.brutalStats.map((st) => (
              <div
                key={st.label}
                className="rounded-xl border border-white/[0.08] bg-[#16161A] p-3.5"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  {st.label}
                </div>
                <div className="tabular-nums mt-1 text-xl font-extrabold text-[#FF6B6B]">
                  {st.value}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[#A1A1AA]">
                  {st.jab}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {data.habitBadges.map((b) => (
              <span
                key={b}
                className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#FAFAFA]"
              >
                {b}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 justify-center">
          <RadialGauge
            value={data.chaosScore}
            label="Chaos Score"
            sublabel="/ 100"
            color="#FF6B6B"
            size={136}
            strokeWidth={11}
          />
        </div>
      </div>
    </SpotlightCard>
  );
}

function NextObsessionCard({ data }: { data: NextObsessionOutput }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {data.recommendations.map((rec) => (
        <SpotlightCard key={`${rec.artist}-${rec.track}`} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Artwork
                variant="track"
                size="md"
                name={rec.track}
                artist={rec.artist}
              />
              <div className="min-w-0">
                <div className="truncate text-base font-bold text-[#FAFAFA]">
                  {rec.track}
                </div>
                <div className="text-xs font-medium text-[#22E58B]">
                  {rec.artist}
                </div>
              </div>
            </div>
            <span className="tabular-nums shrink-0 rounded-lg border border-[#22E58B]/30 bg-[#22E58B]/12 px-2.5 py-1 text-xs font-bold text-[#22E58B]">
              {rec.matchScore}% match
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <motion.div
              className="h-full rounded-full bg-[#22E58B]"
              initial={{ width: 0 }}
              animate={{ width: `${rec.matchScore}%` }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#A1A1AA]">
            {rec.whyItFits}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {rec.vibeTags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-[#FAFAFA]"
              >
                {tag}
              </span>
            ))}
          </div>
        </SpotlightCard>
      ))}
    </div>
  );
}
