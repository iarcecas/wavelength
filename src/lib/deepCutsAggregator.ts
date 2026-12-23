import type { SanitizedMusicEvent } from "@/types/spotify";
import type {
  AlbumDepthStats,
  ArtistPairItem,
  AttentionSpanData,
  AttentionSpanYearPoint,
  CherryPickedAlbumItem,
  DeepCutsSlice,
  DiscographyDepthItem,
  DiscoveryPeriodPoint,
  DuplicateSplitItem,
  EntitySkipTiming,
  OnDemandStats,
  PuristAlbumItem,
  RunItBackItem,
  SessionSummary,
  SilenceGapItem,
  SkipTimingTrackItem,
  SoughtTrackItem,
  TrackPairItem,
  TravelEraItem,
  WeeklyVarietyPoint,
  WrappedCutoffPreset,
  WrappedRankEntry,
  WrappedYearData,
} from "@/types/deepCuts";
import { formatMonthShort, formatReasonLabel } from "@/lib/format";

export const SESSION_GAP_MS = 15 * 60 * 1000; // 15 minutes
const MAX_PLAY_EST_MS = 20 * 60 * 1000; // Cap estimated single-track duration so glitched rows don't bridge sessions
const MAX_SESSION_TRACKLIST = 80;
const MANUAL_START_REASONS = new Set([
  "clickrow",
  "playbtn",
  "remote",
  "appload",
]);
export const WRAPPED_CUTOFF_PRESETS: WrappedCutoffPreset[] = [
  "10-31",
  "11-10",
  "11-15",
  "11-20",
  "11-30",
];

let regionDisplay: Intl.DisplayNames | null = null;
export function formatCountryName(code: string | null | undefined): string {
  if (!code || code === "UNKNOWN" || code === "ZZ") return "Unknown";
  try {
    if (!regionDisplay && typeof Intl !== "undefined" && Intl.DisplayNames) {
      regionDisplay = new Intl.DisplayNames(["en"], { type: "region" });
    }
    return regionDisplay?.of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function getIsoWeekString(date: Date): string {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNum = d.getUTCDay() || 7; // Mon=1..Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getGlobalHomeCountry(events: SanitizedMusicEvent[]): string | null {
  const msByCountry = new Map<string, number>();
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const cc = ev.countryCode;
    if (!cc || cc === "UNKNOWN") continue;
    msByCountry.set(cc, (msByCountry.get(cc) ?? 0) + ev.msPlayed);
  }
  let bestCode: string | null = null;
  let bestMs = 0;
  for (const [code, ms] of msByCountry) {
    if (ms > bestMs) {
      bestMs = ms;
      bestCode = code;
    }
  }
  return bestCode;
}

export const TRIP_MERGE_GAP_DAYS = 10;

export function computeTripsForHomeCountry(
  allCountrySpans: TravelEraItem[],
  homeCountryCode: string | null
): TravelEraItem[] {
  if (!homeCountryCode || allCountrySpans.length === 0) return [];
  const chronological = [...allCountrySpans].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  const merged: TravelEraItem[] = [];
  const lastByCountry = new Map<string, TravelEraItem>();

  for (const span of chronological) {
    if (span.countryCode === homeCountryCode) {
      continue;
    }

    const last = lastByCountry.get(span.countryCode);
    if (last) {
      const lastEndMs = Date.parse(`${last.endDate}T00:00:00Z`);
      const nextStartMs = Date.parse(`${span.startDate}T00:00:00Z`);
      const gapDays = Math.round((nextStartMs - lastEndMs) / 86_400_000);

      if (gapDays <= TRIP_MERGE_GAP_DAYS) {
        const startMs = Date.parse(`${last.startDate}T00:00:00Z`);
        const endMs = Date.parse(`${span.endDate}T00:00:00Z`);
        last.endDate = span.endDate;
        last.days = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
        last.plays += span.plays;
        last.totalMs += span.totalMs;
        last.isBriefBlip = last.days < 2 && last.plays < 10;

        const trackMap = new Map<
          string,
          { key: string; name: string; artist: string; plays: number }
        >();
        for (const t of last.topTracks) {
          trackMap.set(t.key, { ...t });
        }
        for (const t of span.topTracks) {
          const existing = trackMap.get(t.key);
          if (existing) existing.plays += t.plays;
          else trackMap.set(t.key, { ...t });
        }
        last.topTracks = Array.from(trackMap.values())
          .sort((a, b) => b.plays - a.plays)
          .slice(0, 3);
        continue;
      }
    }

    const cloned: TravelEraItem = {
      ...span,
      topTracks: span.topTracks.map((t) => ({ ...t })),
    };
    merged.push(cloned);
    lastByCountry.set(span.countryCode, cloned);
  }

  return merged.sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export function getGlobalFirstEverTrackMap(
  sortedEvents: SanitizedMusicEvent[]
): Map<string, number> {
  const firstMap = new Map<string, number>();
  for (let i = 0; i < sortedEvents.length; i++) {
    const ev = sortedEvents[i];
    if (!firstMap.has(ev.normalizedTrackKey)) {
      firstMap.set(ev.normalizedTrackKey, ev.tsMs);
    }
  }
  return firstMap;
}

export interface GlobalDuplicateMeta {
  primaryKey: string;
  uriCount: number;
  variants: Array<{ uri: string; album: string; plays: number; ms: number }>;
}

export function buildGlobalDuplicateMeta(
  events: SanitizedMusicEvent[]
): Map<string, GlobalDuplicateMeta> {
  const byNorm = new Map<
    string,
    Map<string, { uri: string; album: string; plays: number; ms: number }>
  >();

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!ev.uri) continue;
    let uriMap = byNorm.get(ev.normalizedTrackKey);
    if (!uriMap) {
      uriMap = new Map();
      byNorm.set(ev.normalizedTrackKey, uriMap);
    }
    const existing = uriMap.get(ev.uri);
    if (existing) {
      existing.plays += 1;
      existing.ms += ev.msPlayed;
    } else {
      uriMap.set(ev.uri, {
        uri: ev.uri,
        album: ev.albumName,
        plays: 1,
        ms: ev.msPlayed,
      });
    }
  }

  const result = new Map<string, GlobalDuplicateMeta>();
  for (const [normKey, uriMap] of byNorm) {
    const variants = Array.from(uriMap.values()).sort(
      (a, b) => b.plays - a.plays || b.ms - a.ms
    );
    result.set(normKey, {
      primaryKey: variants[0]?.uri ?? normKey,
      uriCount: variants.length,
      variants,
    });
  }
  return result;
}

export interface EntityDeepCutsLookup {
  trackRunItBack: Map<string, number>;
  trackOnDemand: Map<string, { clickrow: number; total: number }>;
  trackSkipTiming: Map<string, EntitySkipTiming>;
  trackNextPair: Map<
    string,
    Map<string, { key: string; name: string; artist: string; count: number }>
  >;
  artistOnDemand: Map<string, { clickrow: number; total: number }>;
  artistSkipTiming: Map<string, EntitySkipTiming>;
  artistNextPair: Map<string, Map<string, number>>;
}

export function buildEntityDeepCutsLookup(
  sortedEvents: SanitizedMusicEvent[],
  sessionGapMs: number = SESSION_GAP_MS
): EntityDeepCutsLookup {
  const trackRunItBack = new Map<string, number>();
  const trackOnDemand = new Map<string, { clickrow: number; total: number }>();
  const trackSkipTiming = new Map<string, EntitySkipTiming>();
  const trackNextPair = new Map<
    string,
    Map<string, { key: string; name: string; artist: string; count: number }>
  >();

  const artistOnDemand = new Map<string, { clickrow: number; total: number }>();
  const artistSkipTiming = new Map<string, EntitySkipTiming>();
  const artistNextPair = new Map<string, Map<string, number>>();

  const addSkipBucket = (
    map: Map<string, EntitySkipTiming>,
    key: string,
    msPlayed: number
  ) => {
    let entry = map.get(key);
    if (!entry) {
      entry = { instant: 0, mid: 0, outro: 0 };
      map.set(key, entry);
    }
    if (msPlayed < 10_000) entry.instant += 1;
    else if (msPlayed < 90_000) entry.mid += 1;
    else entry.outro += 1;
  };

  for (let i = 0; i < sortedEvents.length; i++) {
    const ev = sortedEvents[i];

    // On-demand counts across all attempts
    let tod = trackOnDemand.get(ev.trackKey);
    if (!tod) {
      tod = { clickrow: 0, total: 0 };
      trackOnDemand.set(ev.trackKey, tod);
    }
    tod.total += 1;
    if (ev.reasonStart === "clickrow") tod.clickrow += 1;

    let aod = artistOnDemand.get(ev.artistName);
    if (!aod) {
      aod = { clickrow: 0, total: 0 };
      artistOnDemand.set(ev.artistName, aod);
    }
    aod.total += 1;
    if (ev.reasonStart === "clickrow") aod.clickrow += 1;

    // Skip timing (cross-year safe)
    if (ev.isCountedSkip) {
      addSkipBucket(trackSkipTiming, ev.trackKey, ev.msPlayed);
      addSkipBucket(artistSkipTiming, ev.artistName, ev.msPlayed);
    }

    // Rewind triggers Run It Back
    if (ev.reasonStart === "backbtn") {
      trackRunItBack.set(ev.trackKey, (trackRunItBack.get(ev.trackKey) ?? 0) + 1);
    }

    if (i > 0) {
      const prev = sortedEvents[i - 1];
      const gapMs = Math.max(0, ev.startMs - prev.tsMs);
      if (gapMs < sessionGapMs) {
        if (prev.trackKey === ev.trackKey) {
          trackRunItBack.set(
            ev.trackKey,
            (trackRunItBack.get(ev.trackKey) ?? 0) + 1
          );
        } else {
          let tNext = trackNextPair.get(prev.trackKey);
          if (!tNext) {
            tNext = new Map();
            trackNextPair.set(prev.trackKey, tNext);
          }
          const existing = tNext.get(ev.trackKey);
          if (existing) {
            existing.count += 1;
          } else {
            tNext.set(ev.trackKey, {
              key: ev.trackKey,
              name: ev.trackName,
              artist: ev.artistName,
              count: 1,
            });
          }
        }

        if (prev.artistName !== ev.artistName) {
          let aNext = artistNextPair.get(prev.artistName);
          if (!aNext) {
            aNext = new Map();
            artistNextPair.set(prev.artistName, aNext);
          }
          aNext.set(ev.artistName, (aNext.get(ev.artistName) ?? 0) + 1);
        }
      }
    }
  }

  return {
    trackRunItBack,
    trackOnDemand,
    trackSkipTiming,
    trackNextPair,
    artistOnDemand,
    artistSkipTiming,
    artistNextPair,
  };
}

export function buildDeepCutsSlice(params: {
  sortedAllAttempts: SanitizedMusicEvent[];
  filteredEvents: SanitizedMusicEvent[]; // already chronological
  homeCountryCode: string | null;
  globalFirstEverMap: Map<string, number>;
  sessionGapMs?: number;
}): DeepCutsSlice {
  const {
    sortedAllAttempts,
    filteredEvents,
    homeCountryCode,
    globalFirstEverMap,
    sessionGapMs = SESSION_GAP_MS,
  } = params;

  // --- 1. Sessions, Playback Pairs, Run It Back, Silence Gaps ---
  const allSessions: SessionSummary[] = [];
  let oneSongVisits = 0;
  let totalSessionDurationMs = 0;

  type TrackPairBucket = Map<string, TrackPairItem>;
  type ArtistPairBucket = Map<string, ArtistPairItem>;

  const trackPairsRaw = {
    all: new Map() as TrackPairBucket,
    autoFlow: new Map() as TrackPairBucket,
    manual: new Map() as TrackPairBucket,
  };
  const trackPairsMerged = {
    all: new Map() as TrackPairBucket,
    autoFlow: new Map() as TrackPairBucket,
    manual: new Map() as TrackPairBucket,
  };
  const artistPairs = {
    all: new Map() as ArtistPairBucket,
    autoFlow: new Map() as ArtistPairBucket,
    manual: new Map() as ArtistPairBucket,
  };

  const addTrackPair = (
    bucket: TrackPairBucket,
    fromKey: string,
    fromName: string,
    fromArtist: string,
    toKey: string,
    toName: string,
    toArtist: string
  ) => {
    const id = `${fromKey}=>${toKey}`;
    const existing = bucket.get(id);
    if (existing) {
      existing.count += 1;
    } else {
      bucket.set(id, {
        fromKey,
        fromName,
        fromArtist,
        toKey,
        toName,
        toArtist,
        count: 1,
      });
    }
  };

  const addArtistPair = (
    bucket: ArtistPairBucket,
    fromArtist: string,
    toArtist: string
  ) => {
    const id = `${fromArtist}=>${toArtist}`;
    const existing = bucket.get(id);
    if (existing) {
      existing.count += 1;
    } else {
      bucket.set(id, { fromArtist, toArtist, count: 1 });
    }
  };

  const runItBackRaw = new Map<string, RunItBackItem>();
  const runItBackMerged = new Map<string, RunItBackItem>();
  let backToBackCount = 0;
  let rewindCount = 0;

  const ensureRun = (
    map: Map<string, RunItBackItem>,
    key: string,
    name: string,
    artist: string
  ) => {
    let item = map.get(key);
    if (!item) {
      item = { key, name, artist, total: 0, backToBack: 0, rewinds: 0 };
      map.set(key, item);
    }
    return item;
  };

  // Use primaryKey per normalizedTrackKey so merged entries can open the drawer
  const primaryKeyByNorm = new Map<string, string>();
  const normCounts = new Map<string, Map<string, number>>();
  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    let m = normCounts.get(ev.normalizedTrackKey);
    if (!m) {
      m = new Map();
      normCounts.set(ev.normalizedTrackKey, m);
    }
    m.set(ev.trackKey, (m.get(ev.trackKey) ?? 0) + 1);
  }
  for (const [normKey, keyMap] of normCounts) {
    let bestK = "";
    let bestC = -1;
    for (const [k, c] of keyMap) {
      if (c > bestC) {
        bestC = c;
        bestK = k;
      }
    }
    primaryKeyByNorm.set(normKey, bestK);
  }

  const silenceGaps: SilenceGapItem[] = [];

  if (filteredEvents.length > 0) {
    let sessionIdx = 0;
    let curStartMs = filteredEvents[0].startMs;
    let curStartIso = new Date(curStartMs).toISOString();
    let curEndMs = filteredEvents[0].tsMs;
    let curEndIso = filteredEvents[0].tsIso;
    let curListenMs = filteredEvents[0].msPlayed;
    let curPlayCount = 1;
    let curArtistMs = new Map<string, number>([
      [filteredEvents[0].artistName, filteredEvents[0].msPlayed],
    ]);
    let curTracks: SessionSummary["tracks"] = [
      {
        key: filteredEvents[0].trackKey,
        name: filteredEvents[0].trackName,
        artist: filteredEvents[0].artistName,
        ms: filteredEvents[0].msPlayed,
        tsIso: filteredEvents[0].tsIso,
      },
    ];

    if (filteredEvents[0].reasonStart === "backbtn") {
      rewindCount += 1;
      const rr = ensureRun(
        runItBackRaw,
        filteredEvents[0].trackKey,
        filteredEvents[0].trackName,
        filteredEvents[0].artistName
      );
      rr.rewinds += 1;
      rr.total += 1;

      const rm = ensureRun(
        runItBackMerged,
        filteredEvents[0].normalizedTrackKey,
        filteredEvents[0].trackName,
        filteredEvents[0].artistName
      );
      rm.rewinds += 1;
      rm.total += 1;
    }

    const flushSession = () => {
      sessionIdx += 1;
      const wallClockMs = Math.max(curListenMs, curEndMs - curStartMs);
      // Use actual audio played time as duration so pauses don't inflate sessions
      const durationMs = curListenMs;
      totalSessionDurationMs += durationMs;
      if (curPlayCount === 1) oneSongVisits += 1;
      const topArtists = Array.from(curArtistMs.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([a]) => a);

      allSessions.push({
        id: `session-${sessionIdx}`,
        startIso: curStartIso,
        endIso: curEndIso,
        durationMs,
        wallClockMs,
        playCount: curPlayCount,
        totalTracksInSession: curPlayCount,
        topArtists,
        tracks: curTracks,
      });
    };

    for (let i = 1; i < filteredEvents.length; i++) {
      const prev = filteredEvents[i - 1];
      const ev = filteredEvents[i];
      const cappedDur = Math.min(ev.msPlayed, MAX_PLAY_EST_MS);
      const estStartMs = ev.tsMs - cappedDur;
      const gapMs = Math.max(0, estStartMs - prev.tsMs);
      const rawEndDiff = ev.tsMs - prev.tsMs;
      const sameSession =
        gapMs < sessionGapMs && rawEndDiff <= sessionGapMs + cappedDur;

      if (ev.reasonStart === "backbtn") {
        rewindCount += 1;
        const rr = ensureRun(runItBackRaw, ev.trackKey, ev.trackName, ev.artistName);
        rr.rewinds += 1;
        rr.total += 1;

        const rm = ensureRun(
          runItBackMerged,
          ev.normalizedTrackKey,
          ev.trackName,
          ev.artistName
        );
        rm.rewinds += 1;
        rm.total += 1;
      }

      if (sameSession) {
        curEndMs = Math.max(curEndMs, ev.tsMs);
        curEndIso = new Date(curEndMs).toISOString();
        curListenMs += ev.msPlayed;
        curPlayCount += 1;
        curArtistMs.set(
          ev.artistName,
          (curArtistMs.get(ev.artistName) ?? 0) + ev.msPlayed
        );
        if (curTracks.length < MAX_SESSION_TRACKLIST) {
          curTracks.push({
            key: ev.trackKey,
            name: ev.trackName,
            artist: ev.artistName,
            ms: ev.msPlayed,
            tsIso: ev.tsIso,
          });
        }

        const isAutoFlow = ev.reasonStart === "trackdone";
        const isManual = MANUAL_START_REASONS.has(ev.reasonStart);

        // Track pairs (raw)
        if (prev.trackKey === ev.trackKey) {
          backToBackCount += 1;
          const rr = ensureRun(runItBackRaw, ev.trackKey, ev.trackName, ev.artistName);
          rr.backToBack += 1;
          rr.total += 1;
        } else {
          addTrackPair(
            trackPairsRaw.all,
            prev.trackKey,
            prev.trackName,
            prev.artistName,
            ev.trackKey,
            ev.trackName,
            ev.artistName
          );
          if (isAutoFlow) {
            addTrackPair(
              trackPairsRaw.autoFlow,
              prev.trackKey,
              prev.trackName,
              prev.artistName,
              ev.trackKey,
              ev.trackName,
              ev.artistName
            );
          }
          if (isManual) {
            addTrackPair(
              trackPairsRaw.manual,
              prev.trackKey,
              prev.trackName,
              prev.artistName,
              ev.trackKey,
              ev.trackName,
              ev.artistName
            );
          }
        }

        // Track pairs (merged)
        if (prev.normalizedTrackKey === ev.normalizedTrackKey) {
          const rm = ensureRun(
            runItBackMerged,
            ev.normalizedTrackKey,
            ev.trackName,
            ev.artistName
          );
          rm.backToBack += 1;
          rm.total += 1;
        } else {
          const pFromKey =
            primaryKeyByNorm.get(prev.normalizedTrackKey) ?? prev.trackKey;
          const pToKey =
            primaryKeyByNorm.get(ev.normalizedTrackKey) ?? ev.trackKey;
          addTrackPair(
            trackPairsMerged.all,
            pFromKey,
            prev.trackName,
            prev.artistName,
            pToKey,
            ev.trackName,
            ev.artistName
          );
          if (isAutoFlow) {
            addTrackPair(
              trackPairsMerged.autoFlow,
              pFromKey,
              prev.trackName,
              prev.artistName,
              pToKey,
              ev.trackName,
              ev.artistName
            );
          }
          if (isManual) {
            addTrackPair(
              trackPairsMerged.manual,
              pFromKey,
              prev.trackName,
              prev.artistName,
              pToKey,
              ev.trackName,
              ev.artistName
            );
          }
        }

        // Artist pairs
        if (prev.artistName !== ev.artistName) {
          addArtistPair(artistPairs.all, prev.artistName, ev.artistName);
          if (isAutoFlow) {
            addArtistPair(artistPairs.autoFlow, prev.artistName, ev.artistName);
          }
          if (isManual) {
            addArtistPair(artistPairs.manual, prev.artistName, ev.artistName);
          }
        }
      } else {
        // Record silence gap between consecutive plays
        if (gapMs >= 60 * 60 * 1000) {
          silenceGaps.push({
            durationMs: gapMs,
            durationDays: gapMs / 86_400_000,
            durationHours: gapMs / 3_600_000,
            pauseIso: prev.tsIso,
            returnIso: new Date(ev.startMs).toISOString(),
            comebackTrack: {
              key: ev.trackKey,
              name: ev.trackName,
              artist: ev.artistName,
              album: ev.albumName,
            },
            lastTrackBeforePause: {
              key: prev.trackKey,
              name: prev.trackName,
              artist: prev.artistName,
            },
          });
        }

        flushSession();
        curStartMs = ev.startMs;
        curStartIso = new Date(curStartMs).toISOString();
        curEndMs = ev.tsMs;
        curEndIso = ev.tsIso;
        curListenMs = ev.msPlayed;
        curPlayCount = 1;
        curArtistMs = new Map([[ev.artistName, ev.msPlayed]]);
        curTracks = [
          {
            key: ev.trackKey,
            name: ev.trackName,
            artist: ev.artistName,
            ms: ev.msPlayed,
            tsIso: ev.tsIso,
          },
        ];
      }
    }
    flushSession();
  }

  const sortedSessions = [...allSessions].sort(
    (a, b) => b.durationMs - a.durationMs || b.playCount - a.playCount
  );
  const topSessions = sortedSessions.slice(0, 10);

  const topTrackPairsList = (bucket: TrackPairBucket) =>
    Array.from(bucket.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  const topArtistPairsList = (bucket: ArtistPairBucket) =>
    Array.from(bucket.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

  const topRunRaw = Array.from(runItBackRaw.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);
  const topRunMerged = Array.from(runItBackMerged.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((item) => ({
      ...item,
      key: primaryKeyByNorm.get(item.key) ?? item.key,
    }));

  const topGaps = silenceGaps
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, 5);

  // --- 4. On-Demand vs Passive Plays ---
  let clickrowCount = 0;
  let trackdoneCount = 0;
  let otherCount = 0;
  const otherReasonsMap = new Map<string, number>();
  const trackStartStats = new Map<
    string,
    { key: string; name: string; artist: string; plays: number; clickrow: number }
  >();

  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    if (ev.reasonStart === "clickrow") {
      clickrowCount += 1;
    } else if (ev.reasonStart === "trackdone") {
      trackdoneCount += 1;
    } else {
      otherCount += 1;
      otherReasonsMap.set(
        ev.reasonStart,
        (otherReasonsMap.get(ev.reasonStart) ?? 0) + 1
      );
    }

    let ts = trackStartStats.get(ev.trackKey);
    if (!ts) {
      ts = {
        key: ev.trackKey,
        name: ev.trackName,
        artist: ev.artistName,
        plays: 0,
        clickrow: 0,
      };
      trackStartStats.set(ev.trackKey, ts);
    }
    ts.plays += 1;
    if (ev.reasonStart === "clickrow") ts.clickrow += 1;
  }

  const odTotal = clickrowCount + trackdoneCount + otherCount;
  const otherBreakdown = Array.from(otherReasonsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([reason, count]) => ({
      reason,
      label: formatReasonLabel(reason),
      count,
      pct: odTotal > 0 ? (count / odTotal) * 100 : 0,
    }));

  const mostSoughtTracks: SoughtTrackItem[] = Array.from(trackStartStats.values())
    .filter((t) => t.plays >= 10 && t.clickrow > 0)
    .map((t) => ({
      key: t.key,
      name: t.name,
      artist: t.artist,
      plays: t.plays,
      clickrowCount: t.clickrow,
      clickrowPct: (t.clickrow / t.plays) * 100,
    }))
    .sort((a, b) => b.clickrowPct - a.clickrowPct || b.clickrowCount - a.clickrowCount)
    .slice(0, 5);

  const onDemand: OnDemandStats = {
    clickrowCount,
    trackdoneCount,
    otherCount,
    totalCount: odTotal,
    clickrowPct: odTotal > 0 ? (clickrowCount / odTotal) * 100 : 0,
    trackdonePct: odTotal > 0 ? (trackdoneCount / odTotal) * 100 : 0,
    otherPct: odTotal > 0 ? (otherCount / odTotal) * 100 : 0,
    otherBreakdown,
    mostSoughtTracks,
  };

  // --- 5. Travel Era Cards ---
  const allCountrySpans: TravelEraItem[] = [];
  const countryTotalsMs = new Map<string, number>();

  {
    let curSpan: {
      code: string;
      startDate: string;
      endDate: string;
      plays: number;
      totalMs: number;
      tracks: Map<string, { key: string; name: string; artist: string; plays: number }>;
    } | null = null;

    const flushSpan = () => {
      if (!curSpan) return;
      const startMs = Date.parse(`${curSpan.startDate}T00:00:00Z`);
      const endMs = Date.parse(`${curSpan.endDate}T00:00:00Z`);
      const spanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
      const isBriefBlip = spanDays < 2 && curSpan.plays < 10;
      const topTracks = Array.from(curSpan.tracks.values())
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 3);

      allCountrySpans.push({
        id: `${curSpan.code}-${curSpan.startDate}-${allCountrySpans.length}`,
        countryCode: curSpan.code,
        countryName: formatCountryName(curSpan.code),
        startDate: curSpan.startDate,
        endDate: curSpan.endDate,
        days: spanDays,
        plays: curSpan.plays,
        totalMs: curSpan.totalMs,
        isBriefBlip,
        topTracks,
      });
      curSpan = null;
    };

    for (let i = 0; i < filteredEvents.length; i++) {
      const ev = filteredEvents[i];
      if (!ev.countryCode || ev.countryCode === "UNKNOWN") continue;
      countryTotalsMs.set(
        ev.countryCode,
        (countryTotalsMs.get(ev.countryCode) ?? 0) + ev.msPlayed
      );

      if (curSpan && curSpan.code === ev.countryCode) {
        const prevEndMs = Date.parse(`${curSpan.endDate}T00:00:00Z`);
        const curDateMs = Date.parse(`${ev.dateStr}T00:00:00Z`);
        const gapDays = Math.round((curDateMs - prevEndMs) / 86_400_000);
        if (gapDays <= TRIP_MERGE_GAP_DAYS) {
          curSpan.endDate = ev.dateStr;
          curSpan.plays += 1;
          curSpan.totalMs += ev.msPlayed;
          const tk = curSpan.tracks.get(ev.trackKey);
          if (tk) tk.plays += 1;
          else
            curSpan.tracks.set(ev.trackKey, {
              key: ev.trackKey,
              name: ev.trackName,
              artist: ev.artistName,
              plays: 1,
            });
          continue;
        }
      }

      flushSpan();
      curSpan = {
        code: ev.countryCode,
        startDate: ev.dateStr,
        endDate: ev.dateStr,
        plays: 1,
        totalMs: ev.msPlayed,
        tracks: new Map([
          [
            ev.trackKey,
            {
              key: ev.trackKey,
              name: ev.trackName,
              artist: ev.artistName,
              plays: 1,
            },
          ],
        ]),
      };
    }
    flushSpan();
  }

  const availableCountries = Array.from(countryTotalsMs.entries())
    .map(([code, totalMs]) => ({
      code,
      name: formatCountryName(code),
      totalMs,
    }))
    .sort((a, b) => b.totalMs - a.totalMs);

  const trips = computeTripsForHomeCountry(allCountrySpans, homeCountryCode);

  // --- 7. Album Purist vs Cherry-Picker ---
  interface AlbumAgg {
    album: string;
    artist: string;
    tracks: Map<string, { key: string; name: string; plays: number; ms: number }>;
    totalPlays: number;
    totalMs: number;
    linearPlays: number;
    sequentialTransitions: number;
    sameAlbumTransitions: number;
  }
  const albumMap = new Map<string, AlbumAgg>();

  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    if (!ev.albumName || ev.albumName === "Unknown Album") continue;
    const ak = `${ev.artistName.toLowerCase()}||${ev.albumName.toLowerCase()}`;
    let agg = albumMap.get(ak);
    if (!agg) {
      agg = {
        album: ev.albumName,
        artist: ev.artistName,
        tracks: new Map(),
        totalPlays: 0,
        totalMs: 0,
        linearPlays: 0,
        sequentialTransitions: 0,
        sameAlbumTransitions: 0,
      };
      albumMap.set(ak, agg);
    }
    agg.totalPlays += 1;
    agg.totalMs += ev.msPlayed;
    if (!ev.shuffle) agg.linearPlays += 1;
    const tEntry = agg.tracks.get(ev.normalizedTrackKey);
    if (tEntry) {
      tEntry.plays += 1;
      tEntry.ms += ev.msPlayed;
    } else {
      agg.tracks.set(ev.normalizedTrackKey, {
        key: ev.trackKey,
        name: ev.trackName,
        plays: 1,
        ms: ev.msPlayed,
      });
    }

    if (i > 0) {
      const prev = filteredEvents[i - 1];
      const gapMs = Math.max(0, ev.startMs - prev.tsMs);
      if (
        gapMs < sessionGapMs &&
        prev.artistName.toLowerCase() === ev.artistName.toLowerCase() &&
        prev.albumName.toLowerCase() === ev.albumName.toLowerCase() &&
        prev.normalizedTrackKey !== ev.normalizedTrackKey
      ) {
        agg.sameAlbumTransitions += 1;
        if (ev.reasonStart === "trackdone") {
          agg.sequentialTransitions += 1;
        }
      }
    }
  }

  const eligibleAlbums = Array.from(albumMap.values()).filter(
    (a) => a.tracks.size >= 3 || a.totalMs >= 20 * 60 * 1000
  );

  const puristAlbums: PuristAlbumItem[] = eligibleAlbums
    .filter((a) => a.tracks.size >= 3 && a.totalPlays >= 5)
    .map((a) => {
      const linearPct = (a.linearPlays / a.totalPlays) * 100;
      const seqRate =
        a.sameAlbumTransitions > 0
          ? (a.sequentialTransitions / a.sameAlbumTransitions) * 100
          : 0;
      const puristScore = Math.round(
        linearPct * 0.55 + seqRate * 0.3 + Math.min(15, a.tracks.size * 1.8)
      );
      return {
        album: a.album,
        artist: a.artist,
        uniqueTracks: a.tracks.size,
        totalPlays: a.totalPlays,
        totalMs: a.totalMs,
        linearPct,
        sequentialRate: seqRate,
        puristScore,
      };
    })
    .sort((a, b) => b.puristScore - a.puristScore || b.uniqueTracks - a.uniqueTracks)
    .slice(0, 8);

  const cherryPickedAlbums: CherryPickedAlbumItem[] = eligibleAlbums
    .filter((a) => a.totalPlays >= 8)
    .map((a) => {
      let bestTrack = { key: "", name: "", plays: 0, ms: 0 };
      for (const t of a.tracks.values()) {
        if (t.plays > bestTrack.plays) bestTrack = t;
      }
      const sharePct = (bestTrack.plays / a.totalPlays) * 100;
      return {
        album: a.album,
        artist: a.artist,
        uniqueTracks: a.tracks.size,
        totalPlays: a.totalPlays,
        totalMs: a.totalMs,
        topTrackName: bestTrack.name,
        topTrackKey: bestTrack.key,
        topTrackSharePct: sharePct,
      };
    })
    .sort((a, b) => b.topTrackSharePct - a.topTrackSharePct || b.totalPlays - a.totalPlays)
    .slice(0, 8);

  const albumDepth: AlbumDepthStats = {
    puristAlbums,
    cherryPickedAlbums,
  };

  // --- 8. Discography Depth ---
  const artistDepthMap = new Map<
    string,
    { rawTracks: Set<string>; mergedTracks: Set<string>; plays: number; ms: number }
  >();
  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    let d = artistDepthMap.get(ev.artistName);
    if (!d) {
      d = {
        rawTracks: new Set(),
        mergedTracks: new Set(),
        plays: 0,
        ms: 0,
      };
      artistDepthMap.set(ev.artistName, d);
    }
    d.rawTracks.add(ev.trackKey);
    d.mergedTracks.add(ev.normalizedTrackKey);
    d.plays += 1;
    d.ms += ev.msPlayed;
  }

  const depthRaw: DiscographyDepthItem[] = Array.from(artistDepthMap.entries())
    .filter(([, d]) => d.plays >= 10)
    .map(([artist, d]) => ({
      artist,
      uniqueTracks: d.rawTracks.size,
      totalPlays: d.plays,
      totalMs: d.ms,
      ratio: d.rawTracks.size > 0 ? d.plays / d.rawTracks.size : 0,
    }))
    .sort((a, b) => b.ratio - a.ratio || b.totalPlays - a.totalPlays)
    .slice(0, 15);

  const depthMerged: DiscographyDepthItem[] = Array.from(artistDepthMap.entries())
    .filter(([, d]) => d.plays >= 10)
    .map(([artist, d]) => ({
      artist,
      uniqueTracks: d.mergedTracks.size,
      totalPlays: d.plays,
      totalMs: d.ms,
      ratio: d.mergedTracks.size > 0 ? d.plays / d.mergedTracks.size : 0,
    }))
    .sort((a, b) => b.ratio - a.ratio || b.totalPlays - a.totalPlays)
    .slice(0, 15);

  // --- 9. Discovery vs Comfort Ratio ---
  let totalDiscoveryPlays = 0;
  let totalComfortPlays = 0;
  const discMonthMap = new Map<string, { disc: number; comfort: number }>();
  const discYearMap = new Map<string, { disc: number; comfort: number }>();

  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    const firstTs = globalFirstEverMap.get(ev.normalizedTrackKey);
    const isDiscovery = firstTs !== undefined && ev.tsMs === firstTs;

    if (isDiscovery) totalDiscoveryPlays += 1;
    else totalComfortPlays += 1;

    let dm = discMonthMap.get(ev.monthStr);
    if (!dm) {
      dm = { disc: 0, comfort: 0 };
      discMonthMap.set(ev.monthStr, dm);
    }
    if (isDiscovery) dm.disc += 1;
    else dm.comfort += 1;

    let dy = discYearMap.get(ev.year);
    if (!dy) {
      dy = { disc: 0, comfort: 0 };
      discYearMap.set(ev.year, dy);
    }
    if (isDiscovery) dy.disc += 1;
    else dy.comfort += 1;
  }

  const toPeriodPoints = (
    map: Map<string, { disc: number; comfort: number }>,
    isMonth: boolean
  ): DiscoveryPeriodPoint[] =>
    Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, v]) => {
        const total = v.disc + v.comfort || 1;
        return {
          period,
          label: isMonth ? formatMonthShort(period) : period,
          discoveryPlays: v.disc,
          comfortPlays: v.comfort,
          discoveryPct: Number(((v.disc / total) * 100).toFixed(1)),
          comfortPct: Number(((v.comfort / total) * 100).toFixed(1)),
        };
      });

  const discTotal = totalDiscoveryPlays + totalComfortPlays || 1;

  // --- 10. Weekly Artist Variety ---
  const weekMap = new Map<string, { plays: number; artists: Map<string, number> }>();
  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    let w = weekMap.get(ev.isoWeek);
    if (!w) {
      w = { plays: 0, artists: new Map() };
      weekMap.set(ev.isoWeek, w);
    }
    w.plays += 1;
    w.artists.set(ev.artistName, (w.artists.get(ev.artistName) ?? 0) + 1);
  }

  const weeks: WeeklyVarietyPoint[] = Array.from(weekMap.entries())
    .filter(([, w]) => w.plays >= 5)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, w]) => {
      const sortedArtists = Array.from(w.artists.entries()).sort(
        (a, b) => b[1] - a[1]
      );
      const top = sortedArtists[0];
      return {
        week,
        uniqueArtists: w.artists.size,
        plays: w.plays,
        topArtist: top?.[0] ?? "—",
        topArtistSharePct: top ? (top[1] / w.plays) * 100 : 0,
        sampleArtists: sortedArtists.slice(0, 4).map(([a]) => a),
      };
    });

  let mostEclectic: WeeklyVarietyPoint | null = null;
  let mostTunnelVision: WeeklyVarietyPoint | null = null;
  for (const w of weeks) {
    if (
      !mostEclectic ||
      w.uniqueArtists > mostEclectic.uniqueArtists ||
      (w.uniqueArtists === mostEclectic.uniqueArtists && w.plays > mostEclectic.plays)
    ) {
      mostEclectic = w;
    }
    if (w.plays >= 10) {
      if (
        !mostTunnelVision ||
        w.topArtistSharePct > mostTunnelVision.topArtistSharePct ||
        (w.topArtistSharePct === mostTunnelVision.topArtistSharePct &&
          w.uniqueArtists < mostTunnelVision.uniqueArtists)
      ) {
        mostTunnelVision = w;
      }
    }
  }
  if (!mostTunnelVision && weeks.length > 0) {
    mostTunnelVision = [...weeks].sort(
      (a, b) => b.topArtistSharePct - a.topArtistSharePct
    )[0];
  }

  // --- 11. Instant Veto vs Outro Skipper (uses all attempts for cross-year skip accuracy) ---
  let instantVetoCount = 0;
  let midBailCount = 0;
  let outroSkipCount = 0;

  const vetoTracks = new Map<
    string,
    { key: string; name: string; artist: string; count: number; msSum: number; totalSkips: number }
  >();
  const outroTracks = new Map<
    string,
    { key: string; name: string; artist: string; count: number; msSum: number; totalSkips: number }
  >();
  const allSkipTotals = new Map<string, number>();

  for (let i = 0; i < sortedAllAttempts.length; i++) {
    const ev = sortedAllAttempts[i];
    if (!ev.isCountedSkip) continue;

    allSkipTotals.set(ev.trackKey, (allSkipTotals.get(ev.trackKey) ?? 0) + 1);

    if (ev.msPlayed < 10_000) {
      instantVetoCount += 1;
      let vt = vetoTracks.get(ev.trackKey);
      if (!vt) {
        vt = {
          key: ev.trackKey,
          name: ev.trackName,
          artist: ev.artistName,
          count: 0,
          msSum: 0,
          totalSkips: 0,
        };
        vetoTracks.set(ev.trackKey, vt);
      }
      vt.count += 1;
      vt.msSum += ev.msPlayed;
    } else if (ev.msPlayed < 90_000) {
      midBailCount += 1;
    } else {
      outroSkipCount += 1;
      let ot = outroTracks.get(ev.trackKey);
      if (!ot) {
        ot = {
          key: ev.trackKey,
          name: ev.trackName,
          artist: ev.artistName,
          count: 0,
          msSum: 0,
          totalSkips: 0,
        };
        outroTracks.set(ev.trackKey, ot);
      }
      ot.count += 1;
      ot.msSum += ev.msPlayed;
    }
  }

  const totalSkips = instantVetoCount + midBailCount + outroSkipCount;
  const skipDenom = totalSkips || 1;

  const topInstantVetoes: SkipTimingTrackItem[] = Array.from(vetoTracks.values())
    .filter((v) => v.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((v) => ({
      key: v.key,
      name: v.name,
      artist: v.artist,
      count: v.count,
      totalSkips: allSkipTotals.get(v.key) ?? v.count,
      avgMs: v.msSum / v.count,
    }));

  const topOutroSkips: SkipTimingTrackItem[] = Array.from(outroTracks.values())
    .filter((v) => v.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((v) => ({
      key: v.key,
      name: v.name,
      artist: v.artist,
      count: v.count,
      totalSkips: allSkipTotals.get(v.key) ?? v.count,
      avgMs: v.msSum / v.count,
    }));

  // --- 14. Duplicate / Clean-vs-Explicit Splits ---
  const splitMap = new Map<
    string,
    {
      name: string;
      artist: string;
      variants: Map<string, { uri: string; album: string; plays: number; ms: number }>;
    }
  >();

  for (let i = 0; i < filteredEvents.length; i++) {
    const ev = filteredEvents[i];
    if (!ev.uri) continue;
    let entry = splitMap.get(ev.normalizedTrackKey);
    if (!entry) {
      entry = {
        name: ev.trackName,
        artist: ev.artistName,
        variants: new Map(),
      };
      splitMap.set(ev.normalizedTrackKey, entry);
    }
    const existing = entry.variants.get(ev.uri);
    if (existing) {
      existing.plays += 1;
      existing.ms += ev.msPlayed;
    } else {
      entry.variants.set(ev.uri, {
        uri: ev.uri,
        album: ev.albumName,
        plays: 1,
        ms: ev.msPlayed,
      });
    }
  }

  const allSplits: DuplicateSplitItem[] = [];
  for (const [normalizedKey, entry] of splitMap) {
    if (entry.variants.size < 2) continue;
    const variants = Array.from(entry.variants.values()).sort(
      (a, b) => b.plays - a.plays || b.ms - a.ms
    );
    const totalPlays = variants.reduce((s, v) => s + v.plays, 0);
    const totalMs = variants.reduce((s, v) => s + v.ms, 0);
    allSplits.push({
      normalizedKey,
      name: entry.name,
      artist: entry.artist,
      primaryKey: variants[0].uri,
      totalPlays,
      totalMs,
      uriCount: variants.length,
      variants,
    });
  }
  allSplits.sort((a, b) => b.uriCount - a.uriCount || b.totalPlays - a.totalPlays);

  return {
    sessions: {
      thresholdMinutes: Math.round(sessionGapMs / 60_000),
      totalSessions: allSessions.length,
      avgSessionMs:
        allSessions.length > 0 ? totalSessionDurationMs / allSessions.length : 0,
      oneSongVisits,
      oneSongPct:
        allSessions.length > 0 ? (oneSongVisits / allSessions.length) * 100 : 0,
      longestSession: topSessions[0] ?? null,
      topSessions,
    },
    playbackPairs: {
      tracksRaw: {
        all: topTrackPairsList(trackPairsRaw.all),
        autoFlow: topTrackPairsList(trackPairsRaw.autoFlow),
        manual: topTrackPairsList(trackPairsRaw.manual),
      },
      tracksMerged: {
        all: topTrackPairsList(trackPairsMerged.all),
        autoFlow: topTrackPairsList(trackPairsMerged.autoFlow),
        manual: topTrackPairsList(trackPairsMerged.manual),
      },
      artists: {
        all: topArtistPairsList(artistPairs.all),
        autoFlow: topArtistPairsList(artistPairs.autoFlow),
        manual: topArtistPairsList(artistPairs.manual),
      },
    },
    runItBack: {
      totalMoments: backToBackCount + rewindCount,
      backToBackCount,
      rewindCount,
      topRaw: topRunRaw,
      topMerged: topRunMerged,
    },
    onDemand,
    travelEras: {
      homeCountryCode,
      homeCountryName: homeCountryCode ? formatCountryName(homeCountryCode) : null,
      availableCountries,
      allCountrySpans,
      trips,
    },
    longestSilence: {
      topGaps,
    },
    albumDepth,
    discographyDepth: {
      raw: depthRaw,
      merged: depthMerged,
    },
    discoveryVsComfort: {
      totalDiscoveryPlays,
      totalComfortPlays,
      discoveryPct: (totalDiscoveryPlays / discTotal) * 100,
      byMonth: toPeriodPoints(discMonthMap, true),
      byYear: toPeriodPoints(discYearMap, false),
    },
    weeklyVariety: {
      weeks,
      mostEclectic,
      mostTunnelVision,
    },
    skipTiming: {
      totalSkips,
      instantVetoCount,
      midBailCount,
      outroSkipCount,
      instantVetoPct: (instantVetoCount / skipDenom) * 100,
      midBailPct: (midBailCount / skipDenom) * 100,
      outroSkipPct: (outroSkipCount / skipDenom) * 100,
      topInstantVetoes,
      topOutroSkips,
    },
    duplicateSplits: {
      totalFragmentedTracks: allSplits.length,
      splits: allSplits.slice(0, 15),
    },
  };
}

export function buildAttentionSpan(
  sortedEvents: SanitizedMusicEvent[],
  mode: "valid30s" | "allRows"
): AttentionSpanData {
  const yearMap = new Map<
    string,
    { msSum: number; plays: number; attempts: number; skips: number }
  >();

  for (let i = 0; i < sortedEvents.length; i++) {
    const ev = sortedEvents[i];
    let y = yearMap.get(ev.year);
    if (!y) {
      y = { msSum: 0, plays: 0, attempts: 0, skips: 0 };
      yearMap.set(ev.year, y);
    }
    y.attempts += 1;
    if (ev.isCountedSkip) y.skips += 1;

    if (mode === "allRows" || ev.msPlayed >= 30_000) {
      y.msSum += ev.msPlayed;
      y.plays += 1;
    }
  }

  const yearly: AttentionSpanYearPoint[] = Array.from(yearMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .filter(([, v]) => v.plays > 0)
    .map(([year, v]) => {
      const avgMs = v.msSum / v.plays;
      return {
        year,
        avgMs,
        avgSeconds: Math.round(avgMs / 1000),
        skipRate: v.attempts > 0 ? Number(((v.skips / v.attempts) * 100).toFixed(1)) : 0,
        plays: v.plays,
      };
    });

  if (yearly.length < 2) {
    return {
      yearly,
      deltaSeconds: null,
      earliestYear: yearly[0]?.year ?? null,
      latestYear: yearly[yearly.length - 1]?.year ?? null,
      trendSummary: null,
    };
  }

  const first = yearly[0];
  const last = yearly[yearly.length - 1];
  const deltaSeconds = last.avgSeconds - first.avgSeconds;
  const sign = deltaSeconds > 0 ? "+" : "";
  const trendSummary = `Avg play shifted ${sign}${deltaSeconds}s since ${first.year}`;

  return {
    yearly,
    deltaSeconds,
    earliestYear: first.year,
    latestYear: last.year,
    trendSummary,
  };
}

export function buildWrappedBlindSpot(
  sortedEvents: SanitizedMusicEvent[],
  mode: "valid30s" | "allRows"
): Record<string, WrappedYearData> {
  const byYear = new Map<string, SanitizedMusicEvent[]>();
  for (let i = 0; i < sortedEvents.length; i++) {
    const ev = sortedEvents[i];
    if (mode === "valid30s" && ev.msPlayed < 30_000) continue;
    let list = byYear.get(ev.year);
    if (!list) {
      list = [];
      byYear.set(ev.year, list);
    }
    list.push(ev);
  }

  const rankTop = (
    list: SanitizedMusicEvent[],
    cutoffMonthDay?: string
  ): { tracks: WrappedRankEntry[]; artists: WrappedRankEntry[] } => {
    const tMap = new Map<string, WrappedRankEntry>();
    const aMap = new Map<string, WrappedRankEntry>();

    for (let i = 0; i < list.length; i++) {
      const ev = list[i];
      if (cutoffMonthDay && ev.monthDay > cutoffMonthDay) continue;

      let t = tMap.get(ev.trackKey);
      if (!t) {
        t = {
          key: ev.trackKey,
          name: ev.trackName,
          subtitle: ev.artistName,
          ms: 0,
          plays: 0,
        };
        tMap.set(ev.trackKey, t);
      }
      t.ms += ev.msPlayed;
      t.plays += 1;

      let a = aMap.get(ev.artistName);
      if (!a) {
        a = {
          key: ev.artistName,
          name: ev.artistName,
          ms: 0,
          plays: 0,
        };
        aMap.set(ev.artistName, a);
      }
      a.ms += ev.msPlayed;
      a.plays += 1;
    }

    const tracks = Array.from(tMap.values())
      .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
      .slice(0, 8);
    const artists = Array.from(aMap.values())
      .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
      .slice(0, 8);

    return { tracks, artists };
  };

  const result: Record<string, WrappedYearData> = {};
  for (const [year, list] of byYear) {
    if (list.length < 15) continue;
    const full = rankTop(list);
    const cutoffs = {} as WrappedYearData["cutoffs"];
    for (const preset of WRAPPED_CUTOFF_PRESETS) {
      const before = rankTop(list, preset);
      cutoffs[preset] = {
        beforeTopTracks: before.tracks,
        beforeTopArtists: before.artists,
      };
    }
    result[year] = {
      year,
      fullTopTracks: full.tracks,
      fullTopArtists: full.artists,
      cutoffs,
    };
  }

  return result;
}
