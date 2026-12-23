import type { RawSpotifyRecord, SanitizedMusicEvent } from "@/types/spotify";
import type {
  AlbumRankItem,
  ArtistDetail,
  ArtistRankItem,
  BuriedItem,
  CountryStat,
  DailyHeatmapEntry,
  DayOfWeekStat,
  EntityIndex,
  ExcludedTrackEntry,
  FirstListenArtist,
  FlashObsessionItem,
  HighestMinuteDay,
  LifeEra,
  LoyaltyArtistItem,
  LoyaltyTrackItem,
  MonthlyPoint,
  NonMusicStats,
  PlatformStat,
  PlayMode,
  RacingBarFrame,
  ReasonStat,
  SingleDayBinge,
  SkipItem,
  SummarySlice,
  TrackDetail,
  TrackRankItem,
  UserListeningSummaryV1,
} from "@/types/summary";
import { formatMonthLabel, formatReasonLabel } from "@/lib/format";
import {
  buildAttentionSpan,
  buildDeepCutsSlice,
  buildEntityDeepCutsLookup,
  buildGlobalDuplicateMeta,
  buildWrappedBlindSpot,
  getGlobalFirstEverTrackMap,
  getGlobalHomeCountry,
  getIsoWeekString,
  type EntityDeepCutsLookup,
  type GlobalDuplicateMeta,
} from "@/lib/deepCutsAggregator";

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MAX_ENTITY_ARTISTS = 1500;
const MAX_ENTITY_TRACKS = 2500;
const SKIP_END_REASONS = new Set(["fwdbtn", "endplay"]);

let regionNames: Intl.DisplayNames | null = null;
function getCountryName(code: string): string {
  if (!code || code === "ZZ" || code === "UNKNOWN") return "Unknown";
  try {
    if (!regionNames && typeof Intl !== "undefined" && Intl.DisplayNames) {
      regionNames = new Intl.DisplayNames(["en"], { type: "region" });
    }
    return regionNames?.of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function normalizePlatform(raw: string | null | undefined): string {
  if (!raw) return "Unknown / Other";
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === "not_applicable" || cleaned === "unknown") {
    return "Unknown / Other";
  }
  if (
    cleaned.includes("ios") ||
    cleaned.includes("iphone") ||
    cleaned.includes("ipad") ||
    cleaned.includes("apple watch")
  ) {
    return "iOS";
  }
  if (cleaned.includes("android")) {
    return "Android";
  }
  if (
    cleaned.includes("windows") ||
    cleaned.includes("osx") ||
    cleaned.includes("macos") ||
    cleaned.includes("mac os") ||
    cleaned.includes("linux") ||
    cleaned.includes("desktop")
  ) {
    return "Desktop";
  }
  if (cleaned.includes("web_player") || cleaned.includes("web player") || cleaned === "web") {
    return "Web Player";
  }
  if (
    cleaned.includes("tv") ||
    cleaned.includes("cast") ||
    cleaned.includes("sonos") ||
    cleaned.includes("echo") ||
    cleaned.includes("alexa") ||
    cleaned.includes("playstation") ||
    cleaned.includes("xbox") ||
    cleaned.includes("speaker") ||
    cleaned.includes("partner")
  ) {
    return "TV / Speaker";
  }
  return "Unknown / Other";
}

function normalizeCountryCode(raw: string | null | undefined): string {
  if (!raw) return "UNKNOWN";
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned === "ZZ" || cleaned === "NOT_APPLICABLE") {
    return "UNKNOWN";
  }
  return cleaned.slice(0, 2);
}

/**
 * Safely parse a raw offline_timestamp (handles Unix seconds vs milliseconds)
 * only as a fallback when `ts` is missing.
 */
function parseTimestampMs(
  ts: string | null | undefined,
  offlineTs: number | null | undefined
): number | null {
  if (typeof ts === "string" && ts.trim().length > 0) {
    const parsed = Date.parse(ts);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (typeof offlineTs === "number" && Number.isFinite(offlineTs) && offlineTs > 0) {
    // Values > 1e12 are likely milliseconds; otherwise Unix seconds.
    return offlineTs > 1_000_000_000_000 ? offlineTs : offlineTs * 1000;
  }
  return null;
}

/**
 * Sanitizes a single raw Spotify record and immediately DROPS `ip_addr`
 * and all other unneeded PII. Returns null for non-music records while
 * updating the non-music counters.
 */
export function sanitizeRawRecord(
  raw: RawSpotifyRecord,
  nonMusic: NonMusicStats
): SanitizedMusicEvent | null {
  if (!raw || typeof raw !== "object") return null;

  const msPlayedRaw = Number(raw.ms_played ?? 0);
  const msPlayed = Number.isFinite(msPlayedRaw) && msPlayedRaw > 0 ? Math.round(msPlayedRaw) : 0;

  const trackName =
    typeof raw.master_metadata_track_name === "string"
      ? raw.master_metadata_track_name.trim()
      : "";
  const artistName =
    typeof raw.master_metadata_album_artist_name === "string"
      ? raw.master_metadata_album_artist_name.trim()
      : "";

  // Music track check
  if (!trackName || !artistName) {
    if (typeof raw.episode_name === "string" && raw.episode_name.trim().length > 0) {
      nonMusic.podcastPlays += 1;
      nonMusic.podcastMs += msPlayed;
    } else if (
      typeof raw.audiobook_title === "string" &&
      raw.audiobook_title.trim().length > 0
    ) {
      nonMusic.audiobookPlays += 1;
      nonMusic.audiobookMs += msPlayed;
    }
    return null;
  }

  const tsMs = parseTimestampMs(raw.ts, raw.offline_timestamp);
  if (tsMs === null) return null;

  const d = new Date(tsMs);
  const startMs = Math.max(0, tsMs - msPlayed);
  const tsIso = d.toISOString();
  const year = String(d.getUTCFullYear());
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const monthDay = `${month}-${day}`;
  const monthStr = `${year}-${month}`;
  const dateStr = `${monthStr}-${day}`;
  const isoWeek = getIsoWeekString(d);
  const hour = d.getUTCHours();
  const dayOfWeek = d.getUTCDay();

  const albumName =
    typeof raw.master_metadata_album_album_name === "string" &&
    raw.master_metadata_album_album_name.trim().length > 0
      ? raw.master_metadata_album_album_name.trim()
      : "Unknown Album";

  const uri =
    typeof raw.spotify_track_uri === "string" &&
    raw.spotify_track_uri.trim().length > 0
      ? raw.spotify_track_uri.trim()
      : null;

  const normalizedTrackKey = `${trackName.toLowerCase()}||${artistName.toLowerCase()}`;
  const trackKey = uri ?? normalizedTrackKey;

  const reasonStart =
    typeof raw.reason_start === "string" && raw.reason_start.trim().length > 0
      ? raw.reason_start.trim().toLowerCase()
      : "unknown";
  const reasonEnd =
    typeof raw.reason_end === "string" && raw.reason_end.trim().length > 0
      ? raw.reason_end.trim().toLowerCase()
      : "unknown";

  // Cross-year accurate skip rule (handles 2015–late 2022 exports where `skipped` logged false)
  const skipped = raw.skipped === true;
  const isCountedSkip = skipped || SKIP_END_REASONS.has(reasonEnd);

  // Explicitly construct a brand-new object WITHOUT ip_addr, incognito_mode, or offline.
  return {
    tsIso,
    tsMs,
    startMs,
    dateStr,
    year,
    monthStr,
    monthDay,
    isoWeek,
    hour,
    dayOfWeek,
    msPlayed,
    platform: normalizePlatform(raw.platform),
    countryCode: normalizeCountryCode(raw.conn_country),
    trackName,
    artistName,
    albumName,
    trackKey,
    normalizedTrackKey,
    uri,
    reasonStart,
    reasonEnd,
    shuffle: raw.shuffle === true,
    skipped,
    isCountedSkip,
  };
}

function computeLongestStreak(sortedDates: string[]): {
  days: number;
  start: string | null;
  end: string | null;
} {
  if (sortedDates.length === 0) return { days: 0, start: null, end: null };
  let best = 1;
  let bestStart = sortedDates[0];
  let bestEnd = sortedDates[0];
  let cur = 1;
  let curStart = sortedDates[0];

  const toDayNum = (dateStr: string) =>
    Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / 86_400_000);

  let prevNum = toDayNum(sortedDates[0]);
  for (let i = 1; i < sortedDates.length; i++) {
    const num = toDayNum(sortedDates[i]);
    if (num === prevNum + 1) {
      cur += 1;
      if (cur > best) {
        best = cur;
        bestStart = curStart;
        bestEnd = sortedDates[i];
      }
    } else if (num > prevNum + 1) {
      cur = 1;
      curStart = sortedDates[i];
    }
    prevNum = num;
  }

  return { days: best, start: bestStart, end: bestEnd };
}

interface ArtistAgg {
  name: string;
  ms: number;
  plays: number;
  days: Set<string>;
  totalAttempts: number;
  skipCount: number;
  skipMsSum: number;
  firstTs: number;
  firstIso: string;
  lastTs: number;
  lastIso: string;
  firstTrack: string;
  firstTrackKey: string;
  trackPlays: Map<string, { name: string; plays: number; ms: number }>;
  priorPlays: number;
  priorMs: number;
  recentPlays: number;
  yearMs: Map<string, number>;
}

interface TrackAgg {
  key: string;
  name: string;
  artist: string;
  album: string;
  uri: string | null;
  ms: number;
  plays: number;
  days: Set<string>;
  totalAttempts: number;
  skipCount: number;
  skipMsSum: number;
  firstTs: number;
  firstIso: string;
  lastTs: number;
  lastIso: string;
  priorPlays: number;
  priorMs: number;
  recentPlays: number;
  yearMs: Map<string, number>;
}

function buildSlice(
  allSliceEvents: SanitizedMusicEvent[],
  mode: PlayMode,
  cutoffMs: number,
  homeCountryCode: string | null,
  globalFirstEverMap: Map<string, number>,
  sessionGapMs: number
): SummarySlice {
  const artistMap = new Map<string, ArtistAgg>();
  const trackMap = new Map<string, TrackAgg>();
  const albumMap = new Map<
    string,
    {
      album: string;
      artist: string;
      ms: number;
      plays: number;
      topTrackKey: string;
      topTrackName: string;
      topTrackMs: number;
    }
  >();
  const weekTrackMap = new Map<
    string,
    {
      key: string;
      name: string;
      artist: string;
      totalPlays: number;
      weeks: Map<string, number>;
    }
  >();
  const albumSet = new Set<string>();
  const activeDates = new Set<string>();

  const monthlyMap = new Map<
    string,
    {
      ms: number;
      plays: number;
      artists: Map<string, number>;
      tracks: Map<string, { name: string; artist: string; ms: number }>;
    }
  >();
  const countryMap = new Map<string, { ms: number; plays: number }>();
  const platformMap = new Map<string, { ms: number; plays: number }>();
  const reasonStartMap = new Map<string, number>();
  const reasonEndMap = new Map<string, number>();
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    ms: 0,
    plays: 0,
  }));
  const dow = Array.from({ length: 7 }, (_, day) => ({
    day,
    label: DAY_LABELS[day],
    shortLabel: DAY_SHORT[day],
    ms: 0,
    plays: 0,
    weekday: day >= 1 && day <= 5,
  }));
  const dailyMap = new Map<
    string,
    {
      ms: number;
      plays: number;
      tracks: Map<string, { name: string; artist: string; ms: number; plays: number }>;
    }
  >();
  const singleDayMap = new Map<
    string,
    { trackKey: string; trackName: string; artistName: string; date: string; plays: number; ms: number }
  >();

  let totalMs = 0;
  let totalPlays = 0;
  let shufflePlays = 0;
  let linearPlays = 0;
  let totalAttempts = 0;
  let totalSkipCount = 0;
  const filteredChrono: SanitizedMusicEvent[] = [];

  // Ensure skip stats are tracked across all attempts even in valid30s mode
  const artistAttempts = new Map<string, { total: number; skips: number; skipMs: number }>();
  const trackAttempts = new Map<
    string,
    { name: string; artist: string; total: number; skips: number; skipMs: number }
  >();

  for (let i = 0; i < allSliceEvents.length; i++) {
    const ev = allSliceEvents[i];

    // Always track attempts & skips for graveyard and entity skip rates
    totalAttempts += 1;
    if (ev.isCountedSkip) totalSkipCount += 1;

    let aa = artistAttempts.get(ev.artistName);
    if (!aa) {
      aa = { total: 0, skips: 0, skipMs: 0 };
      artistAttempts.set(ev.artistName, aa);
    }
    aa.total += 1;
    if (ev.isCountedSkip) {
      aa.skips += 1;
      aa.skipMs += ev.msPlayed;
    }

    let ta = trackAttempts.get(ev.trackKey);
    if (!ta) {
      ta = { name: ev.trackName, artist: ev.artistName, total: 0, skips: 0, skipMs: 0 };
      trackAttempts.set(ev.trackKey, ta);
    }
    ta.total += 1;
    if (ev.isCountedSkip) {
      ta.skips += 1;
      ta.skipMs += ev.msPlayed;
    }

    // Track reasons across all rows for behavioral insight
    reasonStartMap.set(ev.reasonStart, (reasonStartMap.get(ev.reasonStart) ?? 0) + 1);
    reasonEndMap.set(ev.reasonEnd, (reasonEndMap.get(ev.reasonEnd) ?? 0) + 1);

    // Filter play metrics according to active mode
    const included = mode === "allRows" || ev.msPlayed >= 30000;
    if (!included) continue;

    filteredChrono.push(ev);
    totalMs += ev.msPlayed;
    totalPlays += 1;
    if (ev.shuffle) shufflePlays += 1;
    else linearPlays += 1;

    albumSet.add(`${ev.artistName}::${ev.albumName}`);
    activeDates.add(ev.dateStr);

    // Artist aggregate
    let a = artistMap.get(ev.artistName);
    if (!a) {
      a = {
        name: ev.artistName,
        ms: 0,
        plays: 0,
        days: new Set(),
        totalAttempts: 0,
        skipCount: 0,
        skipMsSum: 0,
        firstTs: ev.tsMs,
        firstIso: ev.tsIso,
        lastTs: ev.tsMs,
        lastIso: ev.tsIso,
        firstTrack: ev.trackName,
        firstTrackKey: ev.trackKey,
        trackPlays: new Map(),
        priorPlays: 0,
        priorMs: 0,
        recentPlays: 0,
        yearMs: new Map(),
      };
      artistMap.set(ev.artistName, a);
    }
    a.ms += ev.msPlayed;
    a.plays += 1;
    a.days.add(ev.dateStr);
    if (ev.tsMs < a.firstTs) {
      a.firstTs = ev.tsMs;
      a.firstIso = ev.tsIso;
      a.firstTrack = ev.trackName;
      a.firstTrackKey = ev.trackKey;
    }
    if (ev.tsMs > a.lastTs) {
      a.lastTs = ev.tsMs;
      a.lastIso = ev.tsIso;
    }
    if (ev.tsMs >= cutoffMs) {
      a.recentPlays += 1;
    } else {
      a.priorPlays += 1;
      a.priorMs += ev.msPlayed;
    }
    a.yearMs.set(ev.year, (a.yearMs.get(ev.year) ?? 0) + ev.msPlayed);

    const existingATrack = a.trackPlays.get(ev.trackKey);
    if (existingATrack) {
      existingATrack.plays += 1;
      existingATrack.ms += ev.msPlayed;
    } else {
      a.trackPlays.set(ev.trackKey, {
        name: ev.trackName,
        plays: 1,
        ms: ev.msPlayed,
      });
    }

    // Track aggregate
    let t = trackMap.get(ev.trackKey);
    if (!t) {
      t = {
        key: ev.trackKey,
        name: ev.trackName,
        artist: ev.artistName,
        album: ev.albumName,
        uri: ev.uri,
        ms: 0,
        plays: 0,
        days: new Set(),
        totalAttempts: 0,
        skipCount: 0,
        skipMsSum: 0,
        firstTs: ev.tsMs,
        firstIso: ev.tsIso,
        lastTs: ev.tsMs,
        lastIso: ev.tsIso,
        priorPlays: 0,
        priorMs: 0,
        recentPlays: 0,
        yearMs: new Map(),
      };
      trackMap.set(ev.trackKey, t);
    }
    t.ms += ev.msPlayed;
    t.plays += 1;
    t.days.add(ev.dateStr);
    if (ev.tsMs < t.firstTs) {
      t.firstTs = ev.tsMs;
      t.firstIso = ev.tsIso;
    }
    if (ev.tsMs > t.lastTs) {
      t.lastTs = ev.tsMs;
      t.lastIso = ev.tsIso;
    }
    if (ev.tsMs >= cutoffMs) {
      t.recentPlays += 1;
    } else {
      t.priorPlays += 1;
      t.priorMs += ev.msPlayed;
    }
    t.yearMs.set(ev.year, (t.yearMs.get(ev.year) ?? 0) + ev.msPlayed);

    // Album aggregate
    if (ev.albumName && ev.albumName !== "Unknown Album") {
      const albKey = `${ev.artistName.toLowerCase()}::${ev.albumName.toLowerCase()}`;
      let alb = albumMap.get(albKey);
      if (!alb) {
        alb = {
          album: ev.albumName,
          artist: ev.artistName,
          ms: 0,
          plays: 0,
          topTrackKey: ev.trackKey,
          topTrackName: ev.trackName,
          topTrackMs: ev.msPlayed,
        };
        albumMap.set(albKey, alb);
      }
      alb.ms += ev.msPlayed;
      alb.plays += 1;
      if (ev.msPlayed > alb.topTrackMs) {
        alb.topTrackMs = ev.msPlayed;
        alb.topTrackKey = ev.trackKey;
        alb.topTrackName = ev.trackName;
      }
    }

    // Weekly flash-obsession tracker
    let wt = weekTrackMap.get(ev.normalizedTrackKey);
    if (!wt) {
      wt = {
        key: ev.trackKey,
        name: ev.trackName,
        artist: ev.artistName,
        totalPlays: 0,
        weeks: new Map(),
      };
      weekTrackMap.set(ev.normalizedTrackKey, wt);
    }
    wt.totalPlays += 1;
    wt.weeks.set(ev.isoWeek, (wt.weeks.get(ev.isoWeek) ?? 0) + 1);

    // Monthly
    let m = monthlyMap.get(ev.monthStr);
    if (!m) {
      m = { ms: 0, plays: 0, artists: new Map(), tracks: new Map() };
      monthlyMap.set(ev.monthStr, m);
    }
    m.ms += ev.msPlayed;
    m.plays += 1;
    m.artists.set(ev.artistName, (m.artists.get(ev.artistName) ?? 0) + ev.msPlayed);
    const mTrack = m.tracks.get(ev.normalizedTrackKey);
    if (mTrack) {
      mTrack.ms += ev.msPlayed;
    } else {
      m.tracks.set(ev.normalizedTrackKey, {
        name: ev.trackName,
        artist: ev.artistName,
        ms: ev.msPlayed,
      });
    }

    // Country & platform
    let c = countryMap.get(ev.countryCode);
    if (!c) {
      c = { ms: 0, plays: 0 };
      countryMap.set(ev.countryCode, c);
    }
    c.ms += ev.msPlayed;
    c.plays += 1;

    let p = platformMap.get(ev.platform);
    if (!p) {
      p = { ms: 0, plays: 0 };
      platformMap.set(ev.platform, p);
    }
    p.ms += ev.msPlayed;
    p.plays += 1;

    // Hourly & DOW
    hourly[ev.hour].ms += ev.msPlayed;
    hourly[ev.hour].plays += 1;
    dow[ev.dayOfWeek].ms += ev.msPlayed;
    dow[ev.dayOfWeek].plays += 1;

    // Daily heatmap
    let dm = dailyMap.get(ev.dateStr);
    if (!dm) {
      dm = { ms: 0, plays: 0, tracks: new Map() };
      dailyMap.set(ev.dateStr, dm);
    }
    dm.ms += ev.msPlayed;
    dm.plays += 1;
    const dt = dm.tracks.get(ev.trackKey);
    if (dt) {
      dt.ms += ev.msPlayed;
      dt.plays += 1;
    } else {
      dm.tracks.set(ev.trackKey, {
        name: ev.trackName,
        artist: ev.artistName,
        ms: ev.msPlayed,
        plays: 1,
      });
    }

    // Single-day binge
    const sdbKey = `${ev.dateStr}::${ev.trackKey}`;
    let sdb = singleDayMap.get(sdbKey);
    if (!sdb) {
      sdb = {
        trackKey: ev.trackKey,
        trackName: ev.trackName,
        artistName: ev.artistName,
        date: ev.dateStr,
        plays: 0,
        ms: 0,
      };
      singleDayMap.set(sdbKey, sdb);
    }
    sdb.plays += 1;
    sdb.ms += ev.msPlayed;
  }

  // Merge skip counts onto artists & tracks
  for (const [name, a] of artistMap) {
    const att = artistAttempts.get(name);
    if (att) {
      a.totalAttempts = att.total;
      a.skipCount = att.skips;
      a.skipMsSum = att.skipMs;
    }
  }
  for (const [key, t] of trackMap) {
    const att = trackAttempts.get(key);
    if (att) {
      t.totalAttempts = att.total;
      t.skipCount = att.skips;
      t.skipMsSum = att.skipMs;
    }
  }

  const sortedDates = Array.from(activeDates).sort();
  const streak = computeLongestStreak(sortedDates);

  const artistsArr = Array.from(artistMap.values());
  const tracksArr = Array.from(trackMap.values());

  const topArtists: ArtistRankItem[] = [...artistsArr]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 50)
    .map((a) => {
      let topTrack = "";
      let topTrackKey = "";
      let topTrackMs = -1;
      for (const [tKey, info] of a.trackPlays) {
        if (info.ms > topTrackMs) {
          topTrackMs = info.ms;
          topTrack = info.name;
          topTrackKey = tKey;
        }
      }
      return {
        name: a.name,
        ms: a.ms,
        plays: a.plays,
        uniqueDays: a.days.size,
        skipRate: a.totalAttempts > 0 ? (a.skipCount / a.totalAttempts) * 100 : 0,
        totalAttempts: a.totalAttempts,
        firstListenTs: a.firstIso,
        lastListenTs: a.lastIso,
        topTrack,
        topTrackKey,
      };
    });

  const topTracks: TrackRankItem[] = [...tracksArr]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 50)
    .map((t) => ({
      key: t.key,
      name: t.name,
      artist: t.artist,
      album: t.album,
      uri: t.uri,
      ms: t.ms,
      plays: t.plays,
      uniqueDays: t.days.size,
      skipRate: t.totalAttempts > 0 ? (t.skipCount / t.totalAttempts) * 100 : 0,
      totalAttempts: t.totalAttempts,
      firstListenTs: t.firstIso,
      lastListenTs: t.lastIso,
    }));

  const topAlbums: AlbumRankItem[] = Array.from(albumMap.values())
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 15)
    .map((a) => ({
      album: a.album,
      artist: a.artist,
      ms: a.ms,
      plays: a.plays,
      topTrackKey: a.topTrackKey,
      topTrackName: a.topTrackName,
    }));

  const flashObsessions: FlashObsessionItem[] = [];
  for (const wt of weekTrackMap.values()) {
    let peakWeek = "";
    let peakWeekPlays = 0;
    for (const [wk, cnt] of wt.weeks) {
      if (cnt > peakWeekPlays) {
        peakWeekPlays = cnt;
        peakWeek = wk;
      }
    }
    const sharePct =
      wt.totalPlays > 0 ? (peakWeekPlays / wt.totalPlays) * 100 : 0;
    if (peakWeekPlays >= 12 && (sharePct >= 65 || wt.totalPlays - peakWeekPlays <= 4)) {
      flashObsessions.push({
        key: wt.key,
        name: wt.name,
        artist: wt.artist,
        peakWeek,
        peakWeekPlays,
        totalPlays: wt.totalPlays,
        sharePct: Number(sharePct.toFixed(1)),
      });
    }
  }
  flashObsessions.sort((a, b) => b.peakWeekPlays - a.peakWeekPlays);
  const topFlashObsessions = flashObsessions.slice(0, 8);

  const monthlyTimeline: MonthlyPoint[] = Array.from(monthlyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, data]) => {
      let topArtist = "—";
      let topArtistMs = 0;
      for (const [artist, ms] of data.artists) {
        if (ms > topArtistMs) {
          topArtistMs = ms;
          topArtist = artist;
        }
      }
      let topTrack = "";
      let topTrackArtist = "";
      let topTrackMs = -1;
      for (const tInfo of data.tracks.values()) {
        if (tInfo.ms > topTrackMs) {
          topTrackMs = tInfo.ms;
          topTrack = tInfo.name;
          topTrackArtist = tInfo.artist;
        }
      }
      return {
        month,
        ms: data.ms,
        plays: data.plays,
        topArtist,
        topArtistMs,
        topTrack: topTrack || undefined,
        topTrackArtist: topTrackArtist || undefined,
      };
    });

  const countries: CountryStat[] = Array.from(countryMap.entries())
    .map(([code, v]) => ({
      code,
      name: getCountryName(code),
      ms: v.ms,
      plays: v.plays,
    }))
    .sort((a, b) => b.ms - a.ms);

  const platforms: PlatformStat[] = Array.from(platformMap.entries())
    .map(([name, v]) => ({ name, ms: v.ms, plays: v.plays }))
    .sort((a, b) => b.ms - a.ms);

  const reasonStart: ReasonStat[] = Array.from(reasonStartMap.entries())
    .map(([reason, count]) => ({
      reason,
      label: formatReasonLabel(reason),
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const reasonEnd: ReasonStat[] = Array.from(reasonEndMap.entries())
    .map(([reason, count]) => ({
      reason,
      label: formatReasonLabel(reason),
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  let weekdayMs = 0;
  let weekendMs = 0;
  let weekdayPlays = 0;
  let weekendPlays = 0;
  for (const d of dow as DayOfWeekStat[]) {
    if (d.weekday) {
      weekdayMs += d.ms;
      weekdayPlays += d.plays;
    } else {
      weekendMs += d.ms;
      weekendPlays += d.plays;
    }
  }

  const dailyHeatmap: Record<string, DailyHeatmapEntry> = {};
  let highestMinuteDay: HighestMinuteDay | null = null;
  for (const [dateStr, dm] of dailyMap) {
    let topTrack = "";
    let topArtist = "";
    let bestScore = -1;
    for (const info of dm.tracks.values()) {
      if (info.ms > bestScore) {
        bestScore = info.ms;
        topTrack = info.name;
        topArtist = info.artist;
      }
    }
    dailyHeatmap[dateStr] = {
      ms: dm.ms,
      plays: dm.plays,
      topTrack,
      topArtist,
    };
    if (!highestMinuteDay || dm.ms > highestMinuteDay.ms) {
      highestMinuteDay = {
        date: dateStr,
        ms: dm.ms,
        plays: dm.plays,
        topTrack,
        topArtist,
      };
    }
  }

  const singleDayBinges: SingleDayBinge[] = Array.from(singleDayMap.values())
    .filter((b) => b.plays >= 2)
    .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
    .slice(0, 20);

  const loyaltyArtists: LoyaltyArtistItem[] = [...artistsArr]
    .sort((a, b) => b.days.size - a.days.size || b.plays - a.plays)
    .slice(0, 25)
    .map((a) => ({
      name: a.name,
      uniqueDays: a.days.size,
      plays: a.plays,
      ms: a.ms,
      ratio: a.days.size > 0 ? a.plays / a.days.size : 0,
      firstListenTs: a.firstIso,
    }));

  const loyaltyTracks: LoyaltyTrackItem[] = [...tracksArr]
    .sort((a, b) => b.days.size - a.days.size || b.plays - a.plays)
    .slice(0, 25)
    .map((t) => ({
      key: t.key,
      name: t.name,
      artist: t.artist,
      uniqueDays: t.days.size,
      plays: t.plays,
      ms: t.ms,
      ratio: t.days.size > 0 ? t.plays / t.days.size : 0,
      firstListenTs: t.firstIso,
    }));

  const firstListenTimeline: FirstListenArtist[] = [...artistsArr]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 25)
    .sort((a, b) => a.firstTs - b.firstTs)
    .map((a) => ({
      artist: a.name,
      firstListenTs: a.firstIso,
      firstTrack: a.firstTrack,
      firstTrackKey: a.firstTrackKey,
      totalMs: a.ms,
      plays: a.plays,
    }));

  const getPeakYear = (ym: Map<string, number>): string => {
    let bestY = "";
    let bestM = -1;
    for (const [y, m] of ym) {
      if (m > bestM) {
        bestM = m;
        bestY = y;
      }
    }
    return bestY;
  };

  const buriedTracks: BuriedItem[] = tracksArr
    .filter(
      (t) =>
        (t.priorPlays >= 10 || t.priorMs >= 3_600_000) && t.recentPlays <= 1
    )
    .sort((a, b) => b.priorMs - a.priorMs)
    .slice(0, 20)
    .map((t) => ({
      kind: "track",
      key: t.key,
      name: t.name,
      artist: t.artist,
      priorPlays: t.priorPlays,
      priorMs: t.priorMs,
      recentPlays: t.recentPlays,
      lastListenTs: t.lastIso,
      peakYear: getPeakYear(t.yearMs),
    }));

  const buriedArtists: BuriedItem[] = artistsArr
    .filter(
      (a) =>
        (a.priorPlays >= 15 || a.priorMs >= 3_600_000) && a.recentPlays <= 1
    )
    .sort((a, b) => b.priorMs - a.priorMs)
    .slice(0, 15)
    .map((a) => ({
      kind: "artist",
      key: a.name,
      name: a.name,
      priorPlays: a.priorPlays,
      priorMs: a.priorMs,
      recentPlays: a.recentPlays,
      lastListenTs: a.lastIso,
      peakYear: getPeakYear(a.yearMs),
    }));

  const skipTracks: SkipItem[] = Array.from(trackAttempts.entries())
    .filter(([, v]) => v.skips >= 2)
    .map(([key, v]) => ({
      kind: "track" as const,
      key,
      name: v.name,
      artist: v.artist,
      skipCount: v.skips,
      totalAttempts: v.total,
      skipRate: v.total > 0 ? (v.skips / v.total) * 100 : 0,
      avgMsBeforeSkip: v.skips > 0 ? v.skipMs / v.skips : 0,
    }))
    .sort((a, b) => b.skipCount - a.skipCount || b.skipRate - a.skipRate)
    .slice(0, 25);

  const skipArtists: SkipItem[] = Array.from(artistAttempts.entries())
    .filter(([, v]) => v.skips >= 3)
    .map(([name, v]) => ({
      kind: "artist" as const,
      key: name,
      name,
      skipCount: v.skips,
      totalAttempts: v.total,
      skipRate: v.total > 0 ? (v.skips / v.total) * 100 : 0,
      avgMsBeforeSkip: v.skips > 0 ? v.skipMs / v.skips : 0,
    }))
    .sort((a, b) => b.skipCount - a.skipCount || b.skipRate - a.skipRate)
    .slice(0, 20);

  return {
    kpis: {
      totalMs,
      totalPlays,
      uniqueArtists: artistsArr.length,
      uniqueTracks: tracksArr.length,
      uniqueAlbums: albumSet.size,
      longestStreakDays: streak.days,
      longestStreakStart: streak.start,
      longestStreakEnd: streak.end,
      shufflePlays,
      linearPlays,
      skipCount: totalSkipCount,
      totalAttempts,
      skipRate: totalAttempts > 0 ? (totalSkipCount / totalAttempts) * 100 : 0,
    },
    topArtists,
    topTracks,
    topAlbums,
    highestMinuteDay,
    flashObsessions: topFlashObsessions,
    monthlyTimeline,
    countries,
    platforms,
    reasonStart,
    reasonEnd,
    hourly,
    dayOfWeek: {
      days: dow,
      weekdayMs,
      weekendMs,
      weekdayPlays,
      weekendPlays,
    },
    dailyHeatmap,
    singleDayBinges,
    loyaltyArtists,
    loyaltyTracks,
    firstListenTimeline,
    buriedTreasure: {
      tracks: buriedTracks,
      artists: buriedArtists,
    },
    skipGraveyard: {
      tracks: skipTracks,
      artists: skipArtists,
    },
    deepCuts: buildDeepCutsSlice({
      sortedAllAttempts: allSliceEvents,
      filteredEvents: filteredChrono,
      homeCountryCode,
      globalFirstEverMap,
      sessionGapMs,
    }),
  };
}

function buildRacingBarFrames(
  events: SanitizedMusicEvent[],
  mode: PlayMode
): RacingBarFrame[] {
  const monthArtistMs = new Map<string, Map<string, number>>();
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (mode === "valid30s" && ev.msPlayed < 30000) continue;
    let map = monthArtistMs.get(ev.monthStr);
    if (!map) {
      map = new Map();
      monthArtistMs.set(ev.monthStr, map);
    }
    map.set(ev.artistName, (map.get(ev.artistName) ?? 0) + ev.msPlayed);
  }

  const months = Array.from(monthArtistMs.keys()).sort();
  const cumulative = new Map<string, number>();
  const frames: RacingBarFrame[] = [];

  for (const month of months) {
    const monthMap = monthArtistMs.get(month)!;
    for (const [artist, ms] of monthMap) {
      cumulative.set(artist, (cumulative.get(artist) ?? 0) + ms);
    }
    const topArtists = Array.from(cumulative.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, cumulativeMs]) => ({
        name,
        cumulativeMs,
        monthlyMs: monthMap.get(name) ?? 0,
      }));
    frames.push({ month, topArtists });
  }

  return frames;
}

function buildLifeEras(monthlyTimeline: MonthlyPoint[]): LifeEra[] {
  if (monthlyTimeline.length === 0) return [];
  const eras: LifeEra[] = [];
  const first = monthlyTimeline[0];
  eras.push({
    month: first.month,
    type: "era_start",
    title: first.topArtist,
    subtitle: `First recorded era · ${Math.round(first.ms / 60000).toLocaleString()} min`,
    topArtist: first.topArtist,
    ms: first.ms,
  });

  let crownedArtist = first.topArtist;
  let prevMs = first.ms;

  for (let i = 1; i < monthlyTimeline.length; i++) {
    const cur = monthlyTimeline[i];
    const crownChanged =
      cur.topArtist !== crownedArtist &&
      cur.topArtistMs > 0 &&
      cur.ms >= 60 * 60 * 1000;
    const surgePct = prevMs > 0 ? ((cur.ms - prevMs) / prevMs) * 100 : 0;
    const volumeSurge =
      prevMs >= 120 * 60 * 1000 && surgePct >= 65 && cur.ms >= 300 * 60 * 1000;

    if (crownChanged) {
      eras.push({
        month: cur.month,
        type: "crown_change",
        title: cur.topArtist,
        subtitle: `Overtook ${crownedArtist}`,
        topArtist: cur.topArtist,
        prevArtist: crownedArtist,
        ms: cur.ms,
      });
      crownedArtist = cur.topArtist;
    } else if (volumeSurge) {
      eras.push({
        month: cur.month,
        type: "volume_surge",
        title: `Surge +${Math.round(surgePct)}%`,
        subtitle: `${Math.round(cur.ms / 60000).toLocaleString()} min · led by ${cur.topArtist}`,
        topArtist: cur.topArtist,
        ms: cur.ms,
        changePct: Math.round(surgePct),
      });
    }

    prevMs = cur.ms;
  }

  // Keep the most impactful eras if very long history
  let result = eras;
  if (eras.length > 20) {
    result = [
      eras[0],
      ...eras
        .slice(1)
        .filter(
          (_, i, arr) => i % Math.ceil(arr.length / 18) === 0 || i === arr.length - 1
        ),
    ];
  }

  // Re-link every crown_change node directly to the immediately preceding displayed node's leader
  const cleaned: LifeEra[] = [result[0]];
  let lastLeader = result[0].topArtist;
  for (let i = 1; i < result.length; i++) {
    const e = result[i];
    if (e.type === "crown_change") {
      if (e.topArtist === lastLeader) continue;
      e.prevArtist = lastLeader;
      e.subtitle = `Overtook ${lastLeader}`;
    }
    cleaned.push(e);
    lastLeader = e.topArtist;
  }
  return cleaned;
}

function buildEntityIndex(
  events: SanitizedMusicEvent[],
  mode: PlayMode,
  cutoffMs: number,
  dcLookup: EntityDeepCutsLookup,
  dupMeta: Map<string, GlobalDuplicateMeta>
): EntityIndex {
  interface TempArtist {
    name: string;
    totalMs: number;
    plays: number;
    days: Set<string>;
    tracks: Set<string>;
    mergedTracks: Set<string>;
    skipCount: number;
    totalAttempts: number;
    shuffleCount: number;
    firstTs: number;
    firstIso: string;
    lastTs: number;
    lastIso: string;
    firstTrack: string;
    dayPlays: Map<string, number>;
    hours: number[];
    months: Map<string, { ms: number; plays: number }>;
    trackStats: Map<string, { key: string; name: string; plays: number; ms: number }>;
    recentYearPlays: number;
  }

  interface TempTrack {
    key: string;
    normalizedKey: string;
    name: string;
    artist: string;
    album: string;
    uri: string | null;
    totalMs: number;
    plays: number;
    days: Set<string>;
    skipCount: number;
    skipMsSum: number;
    totalAttempts: number;
    shuffleCount: number;
    firstTs: number;
    firstIso: string;
    lastTs: number;
    lastIso: string;
    dayPlays: Map<string, number>;
    hours: number[];
    months: Map<string, { ms: number; plays: number }>;
    recentYearPlays: number;
  }

  const artistTotals = new Map<string, TempArtist>();
  const trackTotals = new Map<string, TempTrack>();

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    let a = artistTotals.get(ev.artistName);
    if (!a) {
      a = {
        name: ev.artistName,
        totalMs: 0,
        plays: 0,
        days: new Set(),
        tracks: new Set(),
        mergedTracks: new Set(),
        skipCount: 0,
        totalAttempts: 0,
        shuffleCount: 0,
        firstTs: ev.tsMs,
        firstIso: ev.tsIso,
        lastTs: ev.tsMs,
        lastIso: ev.tsIso,
        firstTrack: ev.trackName,
        dayPlays: new Map(),
        hours: new Array(24).fill(0),
        months: new Map(),
        trackStats: new Map(),
        recentYearPlays: 0,
      };
      artistTotals.set(ev.artistName, a);
    }
    a.totalAttempts += 1;
    if (ev.isCountedSkip) a.skipCount += 1;

    let t = trackTotals.get(ev.trackKey);
    if (!t) {
      t = {
        key: ev.trackKey,
        normalizedKey: ev.normalizedTrackKey,
        name: ev.trackName,
        artist: ev.artistName,
        album: ev.albumName,
        uri: ev.uri,
        totalMs: 0,
        plays: 0,
        days: new Set(),
        skipCount: 0,
        skipMsSum: 0,
        totalAttempts: 0,
        shuffleCount: 0,
        firstTs: ev.tsMs,
        firstIso: ev.tsIso,
        lastTs: ev.tsMs,
        lastIso: ev.tsIso,
        dayPlays: new Map(),
        hours: new Array(24).fill(0),
        months: new Map(),
        recentYearPlays: 0,
      };
      trackTotals.set(ev.trackKey, t);
    }
    t.totalAttempts += 1;
    if (ev.isCountedSkip) {
      t.skipCount += 1;
      t.skipMsSum += ev.msPlayed;
    }

    const included = mode === "allRows" || ev.msPlayed >= 30000;
    if (!included) continue;

    a.totalMs += ev.msPlayed;
    a.plays += 1;
    a.days.add(ev.dateStr);
    a.tracks.add(ev.trackKey);
    a.mergedTracks.add(ev.normalizedTrackKey);
    if (ev.shuffle) a.shuffleCount += 1;
    if (ev.tsMs < a.firstTs) {
      a.firstTs = ev.tsMs;
      a.firstIso = ev.tsIso;
      a.firstTrack = ev.trackName;
    }
    if (ev.tsMs > a.lastTs) {
      a.lastTs = ev.tsMs;
      a.lastIso = ev.tsIso;
    }
    if (ev.tsMs >= cutoffMs) a.recentYearPlays += 1;
    a.dayPlays.set(ev.dateStr, (a.dayPlays.get(ev.dateStr) ?? 0) + 1);
    a.hours[ev.hour] += ev.msPlayed;
    const am = a.months.get(ev.monthStr);
    if (am) {
      am.ms += ev.msPlayed;
      am.plays += 1;
    } else {
      a.months.set(ev.monthStr, { ms: ev.msPlayed, plays: 1 });
    }
    const ats = a.trackStats.get(ev.trackKey);
    if (ats) {
      ats.plays += 1;
      ats.ms += ev.msPlayed;
    } else {
      a.trackStats.set(ev.trackKey, {
        key: ev.trackKey,
        name: ev.trackName,
        plays: 1,
        ms: ev.msPlayed,
      });
    }

    t.totalMs += ev.msPlayed;
    t.plays += 1;
    t.days.add(ev.dateStr);
    if (ev.shuffle) t.shuffleCount += 1;
    if (ev.tsMs < t.firstTs) {
      t.firstTs = ev.tsMs;
      t.firstIso = ev.tsIso;
    }
    if (ev.tsMs > t.lastTs) {
      t.lastTs = ev.tsMs;
      t.lastIso = ev.tsIso;
    }
    if (ev.tsMs >= cutoffMs) t.recentYearPlays += 1;
    t.dayPlays.set(ev.dateStr, (t.dayPlays.get(ev.dateStr) ?? 0) + 1);
    t.hours[ev.hour] += ev.msPlayed;
    const tm = t.months.get(ev.monthStr);
    if (tm) {
      tm.ms += ev.msPlayed;
      tm.plays += 1;
    } else {
      t.months.set(ev.monthStr, { ms: ev.msPlayed, plays: 1 });
    }
  }

  const getPeakHour = (hours: number[]) => {
    let bestH = 0;
    let bestV = -1;
    for (let h = 0; h < 24; h++) {
      if (hours[h] > bestV) {
        bestV = hours[h];
        bestH = h;
      }
    }
    return bestH;
  };

  const getBinge = (dayPlays: Map<string, number>) => {
    let bestDate: string | null = null;
    let bestPlays = 0;
    for (const [d, p] of dayPlays) {
      if (p > bestPlays) {
        bestPlays = p;
        bestDate = d;
      }
    }
    return { date: bestDate, plays: bestPlays };
  };

  const getPeakMonth = (months: Map<string, { ms: number; plays: number }>) => {
    let bestMonth: string | null = null;
    let bestMs = 0;
    for (const [m, v] of months) {
      if (v.ms > bestMs) {
        bestMs = v.ms;
        bestMonth = m;
      }
    }
    return { month: bestMonth, ms: bestMs };
  };

  const artists: Record<string, ArtistDetail> = {};
  const sortedArtists = Array.from(artistTotals.values())
    .sort((a, b) => b.totalMs - a.totalMs || b.totalAttempts - a.totalAttempts)
    .slice(0, MAX_ENTITY_ARTISTS);

  for (const a of sortedArtists) {
    const binge = getBinge(a.dayPlays);
    const peakM = getPeakMonth(a.months);
    const aod = dcLookup.artistOnDemand.get(a.name);
    const aNextMap = dcLookup.artistNextPair.get(a.name);
    let topNextArtist: { name: string; count: number } | null = null;
    if (aNextMap) {
      for (const [name, count] of aNextMap) {
        if (!topNextArtist || count > topNextArtist.count) {
          topNextArtist = { name, count };
        }
      }
    }
    artists[a.name] = {
      name: a.name,
      totalMs: a.totalMs,
      plays: a.plays,
      uniqueDays: a.days.size,
      uniqueTracks: a.tracks.size,
      uniqueTracksMerged: a.mergedTracks.size,
      skipCount: a.skipCount,
      totalAttempts: a.totalAttempts,
      skipRate: a.totalAttempts > 0 ? (a.skipCount / a.totalAttempts) * 100 : 0,
      shuffleRate: a.plays > 0 ? (a.shuffleCount / a.plays) * 100 : 0,
      firstListenTs: a.firstIso,
      lastListenTs: a.lastIso,
      firstTrack: a.firstTrack,
      bingeDate: binge.date,
      bingePlays: binge.plays,
      peakHour: getPeakHour(a.hours),
      peakMonth: peakM.month,
      peakMonthMs: peakM.ms,
      monthly: Array.from(a.months.entries())
        .sort((x, y) => x[0].localeCompare(y[0]))
        .map(([month, v]) => ({ month, ms: v.ms, plays: v.plays })),
      topTracks: Array.from(a.trackStats.values())
        .sort((x, y) => y.ms - x.ms)
        .slice(0, 6),
      recentYearPlays: a.recentYearPlays,
      onDemandPct: aod && aod.total > 0 ? (aod.clickrow / aod.total) * 100 : 0,
      topNextArtist,
      skipTiming: dcLookup.artistSkipTiming.get(a.name) ?? {
        instant: 0,
        mid: 0,
        outro: 0,
      },
    };
  }

  const tracks: Record<string, TrackDetail> = {};
  const sortedTracks = Array.from(trackTotals.values())
    .sort((a, b) => b.totalMs - a.totalMs || b.totalAttempts - a.totalAttempts)
    .slice(0, MAX_ENTITY_TRACKS);

  for (const t of sortedTracks) {
    const binge = getBinge(t.dayPlays);
    const peakM = getPeakMonth(t.months);
    const tod = dcLookup.trackOnDemand.get(t.key);
    const tNextMap = dcLookup.trackNextPair.get(t.key);
    let topNextTrack: TrackDetail["topNextTrack"] = null;
    if (tNextMap) {
      for (const item of tNextMap.values()) {
        if (!topNextTrack || item.count > topNextTrack.count) {
          topNextTrack = item;
        }
      }
    }
    const dm = dupMeta.get(t.normalizedKey);
    tracks[t.key] = {
      key: t.key,
      name: t.name,
      artist: t.artist,
      album: t.album,
      uri: t.uri,
      totalMs: t.totalMs,
      plays: t.plays,
      uniqueDays: t.days.size,
      skipCount: t.skipCount,
      totalAttempts: t.totalAttempts,
      skipRate: t.totalAttempts > 0 ? (t.skipCount / t.totalAttempts) * 100 : 0,
      avgMsBeforeSkip: t.skipCount > 0 ? t.skipMsSum / t.skipCount : 0,
      shuffleRate: t.plays > 0 ? (t.shuffleCount / t.plays) * 100 : 0,
      firstListenTs: t.firstIso,
      lastListenTs: t.lastIso,
      bingeDate: binge.date,
      bingePlays: binge.plays,
      peakHour: getPeakHour(t.hours),
      peakMonth: peakM.month,
      peakMonthMs: peakM.ms,
      monthly: Array.from(t.months.entries())
        .sort((x, y) => x[0].localeCompare(y[0]))
        .map(([month, v]) => ({ month, ms: v.ms, plays: v.plays })),
      recentYearPlays: t.recentYearPlays,
      runItBackCount: dcLookup.trackRunItBack.get(t.key) ?? 0,
      onDemandPct: tod && tod.total > 0 ? (tod.clickrow / tod.total) * 100 : 0,
      skipTiming: dcLookup.trackSkipTiming.get(t.key) ?? {
        instant: 0,
        mid: 0,
        outro: 0,
      },
      topNextTrack,
      releaseSplitCount: dm?.uriCount ?? 1,
      releaseSplitVariants:
        dm && dm.uriCount > 1
          ? dm.variants.map((v) => ({
              uri: v.uri,
              album: v.album,
              plays: v.plays,
            }))
          : [],
    };
  }

  return { artists, tracks };
}

export function buildUserListeningSummary(params: {
  events: SanitizedMusicEvent[];
  nonMusic: NonMusicStats;
  totalRawRows: number;
  sourceName: string;
  isDemo: boolean;
  excludedTracks?: ExcludedTrackEntry[];
  excludedArtists?: string[];
  sessionGapMinutes?: number;
}): UserListeningSummaryV1 {
  const {
    events: rawEvents,
    nonMusic,
    totalRawRows,
    sourceName,
    isDemo,
    excludedTracks = [],
    excludedArtists = [],
    sessionGapMinutes = 15,
  } = params;

  const clampedGapMinutes =
    Number.isFinite(sessionGapMinutes)
      ? Math.min(180, Math.max(1, Math.round(sessionGapMinutes)))
      : 15;
  const sessionGapMs = clampedGapMinutes * 60_000;

  // Sort chronologically by endMs (`ts`) so all gap/session/discovery math is exact
  const events = [...rawEvents].sort((a, b) => a.tsMs - b.tsMs);

  let minTs = Infinity;
  let maxTs = -Infinity;
  const yearBuckets = new Map<string, SanitizedMusicEvent[]>();

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev.tsMs < minTs) minTs = ev.tsMs;
    if (ev.tsMs > maxTs) maxTs = ev.tsMs;
    let bucket = yearBuckets.get(ev.year);
    if (!bucket) {
      bucket = [];
      yearBuckets.set(ev.year, bucket);
    }
    bucket.push(ev);
  }

  const years = Array.from(yearBuckets.keys()).sort();
  const safeMaxTs = Number.isFinite(maxTs) ? maxTs : Date.now();
  const safeMinTs = Number.isFinite(minTs) ? minTs : safeMaxTs;
  const cutoffMs = safeMaxTs - 365 * 86_400_000;

  const homeCountryCode = getGlobalHomeCountry(events);
  const globalFirstEverMap = getGlobalFirstEverTrackMap(events);
  const dcLookup = buildEntityDeepCutsLookup(events, sessionGapMs);
  const dupMeta = buildGlobalDuplicateMeta(events);

  const modes: PlayMode[] = ["valid30s", "allRows"];
  const slices: Record<PlayMode, Record<string, SummarySlice>> = {
    valid30s: {},
    allRows: {},
  };
  const racingBarFrames: Record<PlayMode, RacingBarFrame[]> = {
    valid30s: [],
    allRows: [],
  };
  const lifeEras: Record<PlayMode, LifeEra[]> = {
    valid30s: [],
    allRows: [],
  };
  const entityIndex: Record<PlayMode, EntityIndex> = {
    valid30s: { artists: {}, tracks: {} },
    allRows: { artists: {}, tracks: {} },
  };

  for (const mode of modes) {
    const allSlice = buildSlice(
      events,
      mode,
      cutoffMs,
      homeCountryCode,
      globalFirstEverMap,
      sessionGapMs
    );
    slices[mode].all = allSlice;

    for (const year of years) {
      const bucket = yearBuckets.get(year) ?? [];
      slices[mode][year] = buildSlice(
        bucket,
        mode,
        cutoffMs,
        homeCountryCode,
        globalFirstEverMap,
        sessionGapMs
      );
    }

    racingBarFrames[mode] = buildRacingBarFrames(events, mode);
    lifeEras[mode] = buildLifeEras(allSlice.monthlyTimeline);
    entityIndex[mode] = buildEntityIndex(events, mode, cutoffMs, dcLookup, dupMeta);
  }

  return {
    schemaVersion: 4,
    generatedAt: new Date().toISOString(),
    isDemo,
    sourceName,
    totalRawRows,
    years,
    dateRange: {
      start: new Date(safeMinTs).toISOString(),
      end: new Date(safeMaxTs).toISOString(),
    },
    nonMusic,
    excludedTracks,
    excludedArtists,
    slices,
    racingBarFrames,
    lifeEras,
    entityIndex,
    attentionSpan: {
      valid30s: buildAttentionSpan(events, "valid30s"),
      allRows: buildAttentionSpan(events, "allRows"),
    },
    wrappedBlindSpot: {
      valid30s: buildWrappedBlindSpot(events, "valid30s"),
      allRows: buildWrappedBlindSpot(events, "allRows"),
    },
  };
}
