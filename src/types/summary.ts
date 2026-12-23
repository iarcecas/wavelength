/**
 * Versioned, isolated aggregate schema for v1 single-user analysis.
 * Designed without raw records or PII so v2 friend-compare / sharing
 * can serialize and compare two UserListeningSummaryV1 payloads directly.
 */

import type {
  AttentionSpanData,
  DeepCutsSlice,
  EntitySkipTiming,
  WrappedYearData,
} from "@/types/deepCuts";

export type PlayMode = "valid30s" | "allRows";

export interface NonMusicStats {
  podcastPlays: number;
  podcastMs: number;
  audiobookPlays: number;
  audiobookMs: number;
}

export interface SliceKpis {
  totalMs: number;
  totalPlays: number;
  uniqueArtists: number;
  uniqueTracks: number;
  uniqueAlbums: number;
  longestStreakDays: number;
  longestStreakStart: string | null;
  longestStreakEnd: string | null;
  shufflePlays: number;
  linearPlays: number;
  skipCount: number;
  totalAttempts: number;
  skipRate: number; // 0..100
}

export interface ArtistRankItem {
  name: string;
  ms: number;
  plays: number;
  uniqueDays: number;
  skipRate: number;
  totalAttempts: number;
  firstListenTs: string;
  lastListenTs: string;
  topTrack: string;
  topTrackKey: string;
}

export interface TrackRankItem {
  key: string;
  name: string;
  artist: string;
  album: string;
  uri: string | null;
  ms: number;
  plays: number;
  uniqueDays: number;
  skipRate: number;
  totalAttempts: number;
  firstListenTs: string;
  lastListenTs: string;
}

export interface MonthlyPoint {
  month: string; // YYYY-MM
  ms: number;
  plays: number;
  topArtist: string;
  topArtistMs: number;
  topTrack?: string;
  topTrackArtist?: string;
}

export interface AlbumRankItem {
  album: string;
  artist: string;
  ms: number;
  plays: number;
  topTrackKey: string;
  topTrackName: string;
}

export interface HighestMinuteDay {
  date: string;
  ms: number;
  plays: number;
  topTrack: string;
  topArtist: string;
}

export interface FlashObsessionItem {
  key: string;
  name: string;
  artist: string;
  peakWeek: string;
  peakWeekPlays: number;
  totalPlays: number;
  sharePct: number;
}

export interface CountryStat {
  code: string;
  name: string;
  ms: number;
  plays: number;
}

export interface PlatformStat {
  name: string;
  ms: number;
  plays: number;
}

export interface ReasonStat {
  reason: string;
  label: string;
  count: number;
}

export interface HourlyStat {
  hour: number;
  label: string;
  ms: number;
  plays: number;
}

export interface DayOfWeekStat {
  day: number; // 0=Sun..6=Sat
  label: string;
  shortLabel: string;
  ms: number;
  plays: number;
  weekday: boolean;
}

export interface DayOfWeekBreakdown {
  days: DayOfWeekStat[];
  weekdayMs: number;
  weekendMs: number;
  weekdayPlays: number;
  weekendPlays: number;
}

export interface DailyHeatmapEntry {
  ms: number;
  plays: number;
  topTrack: string;
  topArtist: string;
}

export interface SingleDayBinge {
  trackKey: string;
  trackName: string;
  artistName: string;
  date: string;
  plays: number;
  ms: number;
}

export interface LoyaltyArtistItem {
  name: string;
  uniqueDays: number;
  plays: number;
  ms: number;
  ratio: number; // plays / uniqueDays
  firstListenTs: string;
}

export interface LoyaltyTrackItem {
  key: string;
  name: string;
  artist: string;
  uniqueDays: number;
  plays: number;
  ms: number;
  ratio: number; // plays / uniqueDays
  firstListenTs: string;
}

export interface FirstListenArtist {
  artist: string;
  firstListenTs: string;
  firstTrack: string;
  firstTrackKey: string;
  totalMs: number;
  plays: number;
}

export interface BuriedItem {
  kind: "track" | "artist";
  key: string;
  name: string;
  artist?: string;
  priorPlays: number;
  priorMs: number;
  recentPlays: number;
  lastListenTs: string;
  peakYear: string;
}

export interface SkipItem {
  kind: "track" | "artist";
  key: string;
  name: string;
  artist?: string;
  skipCount: number;
  totalAttempts: number;
  skipRate: number; // 0..100
  avgMsBeforeSkip: number;
}

export interface SummarySlice {
  kpis: SliceKpis;
  topArtists: ArtistRankItem[];
  topTracks: TrackRankItem[];
  topAlbums: AlbumRankItem[];
  highestMinuteDay: HighestMinuteDay | null;
  flashObsessions: FlashObsessionItem[];
  monthlyTimeline: MonthlyPoint[];
  countries: CountryStat[];
  platforms: PlatformStat[];
  reasonStart: ReasonStat[];
  reasonEnd: ReasonStat[];
  hourly: HourlyStat[];
  dayOfWeek: DayOfWeekBreakdown;
  dailyHeatmap: Record<string, DailyHeatmapEntry>;
  singleDayBinges: SingleDayBinge[];
  loyaltyArtists: LoyaltyArtistItem[];
  loyaltyTracks: LoyaltyTrackItem[];
  firstListenTimeline: FirstListenArtist[];
  buriedTreasure: {
    tracks: BuriedItem[];
    artists: BuriedItem[];
  };
  skipGraveyard: {
    tracks: SkipItem[];
    artists: SkipItem[];
  };
  deepCuts: DeepCutsSlice;
}

export interface RacingBarEntry {
  name: string;
  cumulativeMs: number;
  monthlyMs: number;
}

export interface RacingBarFrame {
  month: string;
  topArtists: RacingBarEntry[];
}

export interface LifeEra {
  month: string;
  type: "era_start" | "crown_change" | "volume_surge";
  title: string;
  subtitle: string;
  topArtist: string;
  ms: number;
  prevArtist?: string;
  changePct?: number;
}

export interface EntityMonthlyPoint {
  month: string;
  ms: number;
  plays: number;
}

export interface ArtistDetail {
  name: string;
  totalMs: number;
  plays: number;
  uniqueDays: number;
  uniqueTracks: number;
  skipCount: number;
  totalAttempts: number;
  skipRate: number;
  shuffleRate: number;
  firstListenTs: string;
  lastListenTs: string;
  firstTrack: string;
  bingeDate: string | null;
  bingePlays: number;
  peakHour: number;
  peakMonth: string | null;
  peakMonthMs: number;
  monthly: EntityMonthlyPoint[];
  topTracks: Array<{ key: string; name: string; plays: number; ms: number }>;
  recentYearPlays: number;
  uniqueTracksMerged: number;
  onDemandPct: number;
  topNextArtist: { name: string; count: number } | null;
  skipTiming: EntitySkipTiming;
}

export interface TrackDetail {
  key: string;
  name: string;
  artist: string;
  album: string;
  uri: string | null;
  totalMs: number;
  plays: number;
  uniqueDays: number;
  skipCount: number;
  totalAttempts: number;
  skipRate: number;
  avgMsBeforeSkip: number;
  shuffleRate: number;
  firstListenTs: string;
  lastListenTs: string;
  bingeDate: string | null;
  bingePlays: number;
  peakHour: number;
  peakMonth: string | null;
  peakMonthMs: number;
  monthly: EntityMonthlyPoint[];
  recentYearPlays: number;
  runItBackCount: number;
  onDemandPct: number;
  skipTiming: EntitySkipTiming;
  topNextTrack: {
    key: string;
    name: string;
    artist: string;
    count: number;
  } | null;
  releaseSplitCount: number;
  releaseSplitVariants: Array<{
    uri: string;
    album: string;
    plays: number;
  }>;
}

export interface EntityIndex {
  artists: Record<string, ArtistDetail>;
  tracks: Record<string, TrackDetail>;
}

export interface ExcludedTrackEntry {
  key: string;
  name: string;
  artist: string;
}

export interface UserListeningSummaryV1 {
  schemaVersion: 4;
  generatedAt: string;
  isDemo: boolean;
  sourceName: string;
  totalRawRows: number;
  years: string[];
  dateRange: {
    start: string;
    end: string;
  };
  nonMusic: NonMusicStats;
  excludedTracks?: ExcludedTrackEntry[];
  excludedArtists?: string[];
  slices: Record<PlayMode, Record<string, SummarySlice>>;
  racingBarFrames: Record<PlayMode, RacingBarFrame[]>;
  lifeEras: Record<PlayMode, LifeEra[]>;
  entityIndex: Record<PlayMode, EntityIndex>;
  attentionSpan: Record<PlayMode, AttentionSpanData>;
  wrappedBlindSpot: Record<PlayMode, Record<string, WrappedYearData>>;
}

export type UserListeningSummary = UserListeningSummaryV1;

export type ActiveTab =
  | "overview"
  | "obsessions"
  | "habits"
  | "timeline"
  | "deep-cuts"
  | "ai-studio";

export type ViewMode = "simple" | "deep";

export type SelectedEntity =
  | { kind: "artist"; key: string }
  | { kind: "track"; key: string };
