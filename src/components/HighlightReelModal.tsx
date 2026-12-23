"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { PlayMode, UserListeningSummaryV1 } from "@/types/summary";
import {
  buildReelAiInput,
  computeSeasonBuckets,
  computeTimeOfDayBuckets,
  type HighlightReelAiStory,
  type HighlightReelCompositionProps,
} from "@/lib/reelSchemas";
import { fetchArtworkUrl } from "@/lib/artworkCache";
import { formatDateShort, formatHourLabel, formatMinutes } from "@/lib/format";
import { ReelBackdrop, SLIDE_THEMES } from "@/components/reel/ReelBackdrop";
import { POSTER_THEMES, type PosterTheme } from "@/components/reel/ReelCardCanvas";
import {
  AiArchetypeRoastSlide,
  AiErasVibeSlide,
  ExtremesSlide,
  PeakObsessionSlide,
  PosterSummarySlide,
  RhythmSeasonsSlide,
  ScaleSlide,
  TopArtistSlide,
  TopTrackAlbumSlide,
} from "@/components/reel/ReelSlides";

interface HighlightReelModalProps {
  open: boolean;
  onClose: () => void;
  summary: UserListeningSummaryV1;
  playMode: PlayMode;
  initialYear: string;
}

interface PreviewTrack {
  title: string;
  artist: string;
  url: string | null;
}

const TOTAL_SLIDES = 9;
const SLIDE_DURATION_MS = 8500;

async function fetchSongPreview(
  track: string,
  artist: string
): Promise<PreviewTrack> {
  try {
    const params = new URLSearchParams({ track, artist });
    const res = await fetch(`/api/preview?${params.toString()}`);
    if (!res.ok) return { title: track, artist, url: null };
    const data = (await res.json()) as { url?: string | null };
    return { title: track, artist, url: data.url ?? null };
  } catch {
    return { title: track, artist, url: null };
  }
}

export function HighlightReelModal({
  open,
  onClose,
  summary,
  playMode,
  initialYear,
}: HighlightReelModalProps) {
  const [reelYear, setReelYear] = useState<string>(initialYear);
  const [hasStarted, setHasStarted] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isHoveringCard, setIsHoveringCard] = useState(false);
  const [progress, setProgress] = useState(0);
  const [posterTheme, setPosterTheme] = useState<PosterTheme>(POSTER_THEMES[0]);

  const [isPreparing, setIsPreparing] = useState(false);
  const [prepStage, setPrepStage] = useState("Curating your Wrapped story…");
  const [prepError, setPrepError] = useState<string | null>(null);
  const [isMockStory, setIsMockStory] = useState(false);
  const [reelData, setReelData] =
    useState<HighlightReelCompositionProps | null>(null);
  const [previews, setPreviews] = useState<{
    topTrack: PreviewTrack | null;
    topArtistTrack: PreviewTrack | null;
    bingeTrack: PreviewTrack | null;
    comebackTrack: PreviewTrack | null;
  }>({
    topTrack: null,
    topArtistTrack: null,
    bingeTrack: null,
    comebackTrack: null,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setReelYear(initialYear);
      setHasStarted(false);
      setReelData(null);
      setPreviews({
        topTrack: null,
        topArtistTrack: null,
        bingeTrack: null,
        comebackTrack: null,
      });
      setPrepError(null);
      setSlideIndex(0);
      setDirection(1);
      setProgress(0);
      setIsPaused(false);
      setIsMuted(false);
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
  }, [open, initialYear]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIdx));
      setDirection(clamped >= slideIndex ? 1 : -1);
      setSlideIndex(clamped);
      setProgress(0);
    },
    [slideIndex]
  );

  const goNext = useCallback(() => {
    if (slideIndex < TOTAL_SLIDES - 1) {
      setDirection(1);
      setSlideIndex((i) => i + 1);
      setProgress(0);
    }
  }, [slideIndex]);

  const goPrev = useCallback(() => {
    if (slideIndex > 0) {
      setDirection(-1);
      setSlideIndex((i) => i - 1);
      setProgress(0);
    }
  }, [slideIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (!hasStarted || !reelData) return;
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hasStarted, reelData, onClose, goNext, goPrev]);

  // Auto-advance timer (pauses on hover, manual pause, or final slide)
  useEffect(() => {
    if (
      !open ||
      !hasStarted ||
      !reelData ||
      isPreparing ||
      isPaused ||
      isHoveringCard ||
      slideIndex >= TOTAL_SLIDES - 1
    ) {
      return;
    }

    const tickMs = 50;
    const step = tickMs / SLIDE_DURATION_MS;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 1) {
          setDirection(1);
          setSlideIndex((idx) => Math.min(TOTAL_SLIDES - 1, idx + 1));
          return 0;
        }
        return prev + step;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [open, hasStarted, reelData, isPreparing, isPaused, isHoveringCard, slideIndex]);

  const prepareReel = useCallback(
    async (targetYear: string) => {
      setIsPreparing(true);
      setPrepError(null);
      setSlideIndex(0);
      setProgress(0);
      setPrepStage("Synthesizing your eras, archetype & roast…");

      try {
        const slice =
          summary.slices[playMode][targetYear] ?? summary.slices[playMode].all;
        const periodLabel = targetYear === "all" ? "All Time" : targetYear;
        const aiInput = buildReelAiInput(slice, periodLabel);

        const top5Artists = slice.topArtists.slice(0, 5);
        const topTrack = slice.topTracks[0] ?? null;
        const topAlbum = slice.topAlbums[0] ?? null;
        const topBinge = slice.singleDayBinges[0] ?? null;
        const topSilence = slice.deepCuts.longestSilence.topGaps[0] ?? null;

        const [
          aiRes,
          artistArts,
          topTrackArt,
          topAlbumArt,
          bingeArt,
          comebackArt,
          topTrackPrev,
          topArtistPrev,
          bingePrev,
          comebackPrev,
        ] = await Promise.all([
          fetch("/api/ai/reel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ stats: aiInput, isDemo: summary.isDemo }),
          }),
          Promise.all(
            top5Artists.map((a) =>
              fetchArtworkUrl({
                variant: "artist",
                name: a.name,
                artist: a.name,
                size: "xl",
              })
            )
          ),
          topTrack
            ? fetchArtworkUrl({
                variant: "track",
                name: topTrack.name,
                artist: topTrack.artist,
                uri: topTrack.uri ?? topTrack.key,
              })
            : Promise.resolve(null),
          topAlbum
            ? fetchArtworkUrl({
                variant: "track",
                name: topAlbum.topTrackName,
                artist: topAlbum.artist,
                uri: topAlbum.topTrackKey,
              })
            : Promise.resolve(null),
          topBinge
            ? fetchArtworkUrl({
                variant: "track",
                name: topBinge.trackName,
                artist: topBinge.artistName,
                uri: topBinge.trackKey,
              })
            : Promise.resolve(null),
          topSilence
            ? fetchArtworkUrl({
                variant: "track",
                name: topSilence.comebackTrack.name,
                artist: topSilence.comebackTrack.artist,
                uri: topSilence.comebackTrack.key,
              })
            : Promise.resolve(null),
          topTrack
            ? fetchSongPreview(topTrack.name, topTrack.artist)
            : Promise.resolve(null),
          top5Artists[0]?.topTrack
            ? fetchSongPreview(top5Artists[0].topTrack, top5Artists[0].name)
            : Promise.resolve(null),
          topBinge
            ? fetchSongPreview(topBinge.trackName, topBinge.artistName)
            : Promise.resolve(null),
          topSilence
            ? fetchSongPreview(
                topSilence.comebackTrack.name,
                topSilence.comebackTrack.artist
              )
            : Promise.resolve(null),
        ]);

        setPreviews({
          topTrack: topTrackPrev,
          topArtistTrack: topArtistPrev,
          bingeTrack: bingePrev,
          comebackTrack: comebackPrev,
        });

        const aiJson = (await aiRes.json()) as {
          story?: HighlightReelAiStory;
          isMock?: boolean;
          error?: string;
        };
        if (!aiRes.ok || !aiJson.story) {
          throw new Error(aiJson.error || "Failed to generate Highlight Reel.");
        }

        setIsMockStory(Boolean(aiJson.isMock));

        const { kpis, deepCuts } = slice;
        const totalMinutes = formatMinutes(kpis.totalMs);
        const totalHours = Math.round(kpis.totalMs / 3_600_000);
        const totalDays = Number((kpis.totalMs / 86_400_000).toFixed(1));

        const shuffleTotal = kpis.shufflePlays + kpis.linearPlays;
        const shufflePct =
          shuffleTotal > 0
            ? Math.round((kpis.shufflePlays / shuffleTotal) * 100)
            : 0;

        let peakHour = slice.hourly[0];
        for (const h of slice.hourly) {
          if (h.ms > (peakHour?.ms ?? 0)) peakHour = h;
        }

        const platformTotalMs =
          slice.platforms.reduce((acc, p) => acc + p.ms, 0) || 1;

        const trips = deepCuts.travelEras.trips.filter((t) => !t.isBriefBlip);
        const uniqueCountries = new Set(trips.map((t) => t.countryCode));
        const longestTrip = trips.reduce(
          (best, cur) => (!best || cur.totalMs > best.totalMs ? cur : best),
          trips[0] ?? null
        );

        setReelData({
          periodLabel,
          totalMs: kpis.totalMs,
          totalMinutes,
          totalHours,
          totalDays,
          totalPlays: kpis.totalPlays,
          uniqueArtists: kpis.uniqueArtists,
          uniqueTracks: kpis.uniqueTracks,
          uniqueAlbums: kpis.uniqueAlbums,
          longestStreakDays: kpis.longestStreakDays,
          skipRate: Number(kpis.skipRate.toFixed(1)),
          shufflePct,
          discoveryPct: Number(
            deepCuts.discoveryVsComfort.discoveryPct.toFixed(1)
          ),
          peakHourLabel: formatHourLabel(peakHour?.hour ?? 20),
          topArtists: top5Artists.map((a, idx) => ({
            name: a.name,
            ms: a.ms,
            plays: a.plays,
            uniqueDays: a.uniqueDays,
            artworkUrl: artistArts[idx] ?? null,
          })),
          topTracks: topTrack
            ? [
                {
                  key: topTrack.key,
                  name: topTrack.name,
                  artist: topTrack.artist,
                  ms: topTrack.ms,
                  plays: topTrack.plays,
                  artworkUrl: topTrackArt,
                },
              ]
            : [],
          topAlbums: topAlbum
            ? [
                {
                  album: topAlbum.album,
                  artist: topAlbum.artist,
                  ms: topAlbum.ms,
                  plays: topAlbum.plays,
                  topTrackKey: topAlbum.topTrackKey,
                  artworkUrl: topAlbumArt,
                },
              ]
            : [],
          highestMinuteDay: slice.highestMinuteDay
            ? {
                dateLabel: formatDateShort(slice.highestMinuteDay.date),
                minutes: formatMinutes(slice.highestMinuteDay.ms),
                plays: slice.highestMinuteDay.plays,
                topTrack: slice.highestMinuteDay.topTrack,
                topArtist: slice.highestMinuteDay.topArtist,
              }
            : null,
          topBinge: topBinge
            ? {
                trackName: topBinge.trackName,
                artistName: topBinge.artistName,
                dateLabel: formatDateShort(topBinge.date),
                plays: topBinge.plays,
                minutes: formatMinutes(topBinge.ms),
                artworkUrl: bingeArt,
              }
            : null,
          loyaltyArtist: slice.loyaltyArtists[0]
            ? {
                name: slice.loyaltyArtists[0].name,
                uniqueDays: slice.loyaltyArtists[0].uniqueDays,
                plays: slice.loyaltyArtists[0].plays,
              }
            : null,
          timeOfDay: computeTimeOfDayBuckets(slice.hourly),
          seasons: computeSeasonBuckets(slice.monthlyTimeline),
          platforms: slice.platforms.map((p) => ({
            name: p.name,
            ms: p.ms,
            pct: Number(((p.ms / platformTotalMs) * 100).toFixed(1)),
          })),
          puristAlbum: deepCuts.albumDepth.puristAlbums[0]
            ? {
                album: deepCuts.albumDepth.puristAlbums[0].album,
                artist: deepCuts.albumDepth.puristAlbums[0].artist,
                linearPct: deepCuts.albumDepth.puristAlbums[0].linearPct,
              }
            : null,
          longestSession: deepCuts.sessions.longestSession
            ? {
                minutes: formatMinutes(
                  deepCuts.sessions.longestSession.durationMs
                ),
                plays: deepCuts.sessions.longestSession.playCount,
                dateLabel: formatDateShort(
                  deepCuts.sessions.longestSession.startIso
                ),
                topArtists: deepCuts.sessions.longestSession.topArtists,
              }
            : null,
          longestSilence: topSilence
            ? {
                days: topSilence.durationDays,
                comebackTrack: topSilence.comebackTrack.name,
                comebackArtist: topSilence.comebackTrack.artist,
                artworkUrl: comebackArt,
              }
            : null,
          travelSummary:
            trips.length > 0 && longestTrip
              ? {
                  tripCount: trips.length,
                  countriesCount: uniqueCountries.size,
                  topCountry: longestTrip.countryName,
                  topTrack: longestTrip.topTracks[0]?.name ?? "",
                }
              : null,
          flashObsession: slice.flashObsessions[0]
            ? {
                name: slice.flashObsessions[0].name,
                artist: slice.flashObsessions[0].artist,
                peakWeekPlays: slice.flashObsessions[0].peakWeekPlays,
                totalPlays: slice.flashObsessions[0].totalPlays,
              }
            : null,
          aiStory: aiJson.story,
        });
      } catch (err) {
        setPrepError(
          err instanceof Error
            ? err.message
            : "Could not prepare Highlight Reel."
        );
      } finally {
        setIsPreparing(false);
      }
    },
    [summary, playMode]
  );

  const handleGenerate = useCallback(
    (targetYear: string) => {
      setReelYear(targetYear);
      setHasStarted(true);
      void prepareReel(targetYear);
    },
    [prepareReel]
  );

  const activePreview: PreviewTrack | null =
    !hasStarted || !reelData
      ? null
      : slideIndex === 1 && previews.topArtistTrack?.url
      ? previews.topArtistTrack
      : slideIndex === 3 && previews.bingeTrack?.url
      ? previews.bingeTrack
      : slideIndex === 5 && previews.comebackTrack?.url
      ? previews.comebackTrack
      : previews.topTrack?.url
      ? previews.topTrack
      : null;

  // Drive single looping <audio> element with smooth slide switching
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!open || !hasStarted || !activePreview?.url || isPreparing) {
      audio.pause();
      return;
    }

    if (audio.src !== activePreview.url) {
      audio.src = activePreview.url;
      audio.currentTime = 0;
    }
    audio.muted = isMuted;
    audio.volume = 0.55;

    if (isPaused || isMuted) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        // Browser may block autoplay until next interaction
      });
    }
  }, [open, hasStarted, activePreview?.url, isPreparing, isPaused, isMuted]);

  const activeTheme = SLIDE_THEMES[slideIndex] ?? SLIDE_THEMES[0];

  const slideBgArt =
    slideIndex === 1
      ? reelData?.topArtists[0]?.artworkUrl
      : slideIndex === 2
      ? reelData?.topTracks[0]?.artworkUrl
      : slideIndex === 3
      ? reelData?.topBinge?.artworkUrl
      : slideIndex === 5
      ? reelData?.longestSilence?.artworkUrl
      : slideIndex === 8
      ? reelData?.topArtists[0]?.artworkUrl
      : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-3 backdrop-blur-xl sm:p-6"
        >
          {/* Top Floating Controls Bar */}
          <div className="mb-3 flex w-full max-w-[460px] items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasStarted ? (
                <select
                  value={reelYear}
                  disabled={isPreparing}
                  onChange={(e) => handleGenerate(e.target.value)}
                  aria-label="Highlight reel period"
                  className="cursor-pointer rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-white outline-none backdrop-blur-md transition-colors hover:border-white/30 disabled:opacity-50"
                >
                  <option value="all" className="bg-[#121216]">
                    All Time
                  </option>
                  {summary.years.map((y) => (
                    <option key={y} value={y} className="bg-[#121216]">
                      {y}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="inline-flex items-center gap-1.5 border border-[#C8C6FF]/40 bg-[#131218]/60 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#DFDDFF]">
                  WAVELENGTH
                </span>
              )}

              {hasStarted && isMockStory && (
                <span className="rounded-full border border-[#FBBF24]/35 bg-[#FBBF24]/15 px-2.5 py-1 text-[10px] font-bold text-[#FDE047]">
                  Preview AI
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {hasStarted && reelData && !isPreparing && activePreview?.url && (
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/[0.07] p-2 text-[#D4D4D8] backdrop-blur-md transition-colors hover:bg-white/[0.14] hover:text-white"
                  title={isMuted ? "Unmute song preview" : "Mute song preview"}
                  aria-label={isMuted ? "Unmute song preview" : "Mute song preview"}
                >
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#C8C6FF]" />
                  )}
                </button>
              )}

              {hasStarted && reelData && !isPreparing && (
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/[0.14]"
                  title={isPaused ? "Resume auto-advance (Space)" : "Pause auto-advance (Space)"}
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3 w-3 fill-current" /> Play
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3 fill-current" /> Pause
                    </>
                  )}
                </button>
              )}

              {hasStarted && (
                <button
                  type="button"
                  disabled={isPreparing}
                  onClick={() => void prepareReel(reelYear)}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/[0.07] p-2 text-[#D4D4D8] backdrop-blur-md transition-colors hover:bg-white/[0.14] hover:text-white disabled:opacity-40"
                  title="Regenerate AI story"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isPreparing ? "animate-spin" : ""}`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.07] p-2 text-[#D4D4D8] backdrop-blur-md transition-colors hover:bg-white/[0.14] hover:text-white"
                title="Close (Esc)"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Story Stage + Side Nav Arrows */}
          <div className="relative flex w-full max-w-[580px] items-center justify-center gap-3">
            {/* Desktop Left Arrow */}
            <button
              type="button"
              onClick={goPrev}
              disabled={slideIndex === 0 || isPreparing || !reelData}
              className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/[0.16] disabled:cursor-not-allowed disabled:opacity-20 sm:flex"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* 9:16 Interactive Story Card */}
            <div
              onMouseEnter={() => setIsHoveringCard(true)}
              onMouseLeave={() => setIsHoveringCard(false)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                const endX = e.changedTouches[0]?.clientX;
                if (startX !== null && endX !== undefined) {
                  const dx = endX - startX;
                  if (dx < -45) goNext();
                  else if (dx > 45) goPrev();
                }
                touchStartXRef.current = null;
              }}
              className="relative flex h-[min(82vh,760px)] w-full max-w-[440px] flex-col overflow-hidden rounded-[32px] border border-white/[0.16] bg-[#07070A] shadow-[0_30px_100px_rgba(0,0,0,0.9)]"
            >
              <ReelBackdrop theme={activeTheme} bgArtUrl={slideBgArt} />

              {/* 9-Segment Clickable Story Progress Bar */}
              {hasStarted && (
                <div className="relative z-20 flex items-center gap-1.5 px-4 pt-4">
                  {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
                    const fill =
                      idx < slideIndex
                        ? 1
                        : idx === slideIndex
                        ? slideIndex === TOTAL_SLIDES - 1
                          ? 1
                          : progress
                        : 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className="group relative h-2 flex-1 cursor-pointer py-0.5"
                      >
                        <div className="h-1 w-full overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/35">
                          <div
                            className="h-full rounded-full transition-[width] duration-75"
                            style={{
                              width: `${fill * 100}%`,
                              backgroundColor: activeTheme.accent,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Slide Content */}
              <div className="relative z-10 flex-1 overflow-x-hidden overflow-y-auto px-5 pb-5 pt-3">
                {!hasStarted ? (
                  <div className="flex h-full flex-col items-center justify-between py-6 text-center">
                    <div>
                      <span className="inline-block border border-[#C8C6FF]/40 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#DFDDFF]">
                        WAVELENGTH
                      </span>
                      <h3 className="mt-5 text-4xl font-black tracking-tight text-[#C8C6FF]">
                        Pick a Period
                      </h3>
                    </div>

                    <div className="my-auto flex w-full flex-wrap justify-center gap-2 py-4">
                      {["all", ...summary.years].map((yr) => {
                        const active = reelYear === yr;
                        const label = yr === "all" ? "All Time" : yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setReelYear(yr)}
                            className={`relative cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-all ${
                              active
                                ? "bg-[#C8C6FF] text-[#131218] shadow-[0_0_24px_rgba(200,198,255,0.3)]"
                                : "border border-[#C8C6FF]/25 bg-black/30 text-[#DFDDFF]/80 hover:border-[#C8C6FF]/55"
                            }`}
                          >
                            <span className="tabular-nums">{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGenerate(reelYear)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8C6FF] px-5 py-3.5 text-sm font-black uppercase tracking-wider text-[#131218] shadow-[0_0_28px_rgba(200,198,255,0.28)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Generate {reelYear === "all" ? "All Time" : reelYear} Reel
                    </button>
                  </div>
                ) : isPreparing ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <motion.div
                      animate={{ rotate: 360, scale: [1, 1.12, 1] }}
                      transition={{
                        rotate: { duration: 4, repeat: Infinity, ease: "linear" },
                        scale: { duration: 1.8, repeat: Infinity, ease: "easeInOut" },
                      }}
                      className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22E58B] via-[#38BDF8] to-[#C084FC] p-[2px] shadow-[0_0_40px_rgba(34,229,139,0.4)]"
                    >
                      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#09090D]">
                        <Sparkles className="h-7 w-7 text-[#22E58B]" />
                      </div>
                    </motion.div>
                    <div className="text-base font-black text-white">
                      {prepStage}
                    </div>
                    <p className="mt-1.5 text-xs text-[#A1A1AA]">
                      Fetching high-res artwork &amp; crafting your interactive story…
                    </p>
                  </div>
                ) : prepError ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <p className="text-xs text-[#FCA5A5]">{prepError}</p>
                    <button
                      type="button"
                      onClick={() => void prepareReel(reelYear)}
                      className="mt-4 cursor-pointer rounded-full bg-[#22E58B] px-5 py-2 text-xs font-black text-[#09090B]"
                    >
                      Try Again
                    </button>
                  </div>
                ) : reelData ? (
                  <AnimatePresence mode="wait" custom={direction}>
                    <motion.div
                      key={`${reelYear}-${slideIndex}`}
                      custom={direction}
                      initial={{
                        opacity: 0,
                        x: direction * 28,
                      }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{
                        opacity: 0,
                        x: direction * -28,
                      }}
                      transition={{
                        duration: 0.22,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full"
                    >
                      {slideIndex === 0 && (
                        <ScaleSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 1 && (
                        <TopArtistSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 2 && (
                        <TopTrackAlbumSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 3 && (
                        <PeakObsessionSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 4 && (
                        <RhythmSeasonsSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 5 && (
                        <ExtremesSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 6 && (
                        <AiErasVibeSlide data={reelData} theme={activeTheme} />
                      )}
                      {slideIndex === 7 && (
                        <AiArchetypeRoastSlide
                          data={reelData}
                          theme={activeTheme}
                        />
                      )}
                      {slideIndex === 8 && (
                        <PosterSummarySlide
                          data={reelData}
                          theme={activeTheme}
                          posterTheme={posterTheme}
                          onPosterThemeChange={setPosterTheme}
                          onReplay={() => goToSlide(0)}
                          onClose={onClose}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                ) : null}
              </div>

              {/* Mobile Bottom Tap Nav Bar */}
              {reelData && !isPreparing && (
                <div className="relative z-20 flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2.5 text-[11px] text-[#A1A1AA] backdrop-blur-md sm:hidden">
                  <button
                    type="button"
                    disabled={slideIndex === 0}
                    onClick={goPrev}
                    className="inline-flex items-center gap-1 font-bold text-white disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>
                  <span className="tabular-nums font-semibold">
                    {slideIndex + 1} / {TOTAL_SLIDES}
                  </span>
                  <button
                    type="button"
                    disabled={slideIndex === TOTAL_SLIDES - 1}
                    onClick={goNext}
                    className="inline-flex items-center gap-1 font-bold text-white disabled:opacity-30"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Right Arrow */}
            <button
              type="button"
              onClick={goNext}
              disabled={
                slideIndex === TOTAL_SLIDES - 1 || isPreparing || !reelData
              }
              className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/[0.16] disabled:cursor-not-allowed disabled:opacity-20 sm:flex"
              aria-label="Next slide"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Subtle Hint + Now Playing Preview Pill */}
          <div className="mt-3 flex flex-col items-center gap-1.5">
            {hasStarted && reelData && activePreview?.url && (
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="inline-flex max-w-[420px] cursor-pointer items-center gap-2 rounded-full border border-[#C8C6FF]/25 bg-[#131218]/80 px-3.5 py-1 text-[11px] font-medium text-[#DFDDFF] backdrop-blur-md transition-colors hover:border-[#C8C6FF]/50"
              >
                <Music
                  className={`h-3 w-3 shrink-0 ${
                    isMuted || isPaused ? "text-[#71717A]" : "text-[#C8C6FF] animate-pulse"
                  }`}
                />
                <span className="truncate">
                  {isMuted
                    ? "Preview muted · Tap to play"
                    : `${activePreview.title} — ${activePreview.artist}`}
                </span>
              </button>
            )}
            <div className="hidden items-center gap-3 text-[11px] text-[#71717A] sm:flex">
              <span className="tabular-nums font-semibold text-[#A1A1AA]">
                Slide {slideIndex + 1} of {TOTAL_SLIDES}
              </span>
              <span>·</span>
              <span>Hover card to pause · ← / → to navigate · Space to pause</span>
            </div>
          </div>
          <audio ref={audioRef} loop preload="auto" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
