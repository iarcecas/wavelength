export interface SessionTrackItem {
  key: string;
  name: string;
  artist: string;
  ms: number;
  tsIso: string;
}

export interface SessionSummary {
  id: string;
  startIso: string;
  endIso: string;
  durationMs: number; // actual audio played
  wallClockMs: number; // end - start span
  playCount: number;
  totalTracksInSession: number;
  topArtists: string[];
  tracks: SessionTrackItem[];
}

export interface SessionsStats {
  thresholdMinutes: number;
  totalSessions: number;
  avgSessionMs: number;
  oneSongVisits: number;
  oneSongPct: number;
  longestSession: SessionSummary | null;
  topSessions: SessionSummary[];
}

export interface TrackPairItem {
  fromKey: string;
  fromName: string;
  fromArtist: string;
  toKey: string;
  toName: string;
  toArtist: string;
  count: number;
}

export interface ArtistPairItem {
  fromArtist: string;
  toArtist: string;
  count: number;
}

export interface PlaybackPairsStats {
  tracksRaw: {
    all: TrackPairItem[];
    autoFlow: TrackPairItem[];
    manual: TrackPairItem[];
  };
  tracksMerged: {
    all: TrackPairItem[];
    autoFlow: TrackPairItem[];
    manual: TrackPairItem[];
  };
  artists: {
    all: ArtistPairItem[];
    autoFlow: ArtistPairItem[];
    manual: ArtistPairItem[];
  };
}

export interface RunItBackItem {
  key: string;
  name: string;
  artist: string;
  total: number;
  backToBack: number;
  rewinds: number;
}

export interface RunItBackStats {
  totalMoments: number;
  backToBackCount: number;
  rewindCount: number;
  topRaw: RunItBackItem[];
  topMerged: RunItBackItem[];
}

export interface SoughtTrackItem {
  key: string;
  name: string;
  artist: string;
  plays: number;
  clickrowCount: number;
  clickrowPct: number;
}

export interface OnDemandStats {
  clickrowCount: number;
  trackdoneCount: number;
  otherCount: number;
  totalCount: number;
  clickrowPct: number;
  trackdonePct: number;
  otherPct: number;
  otherBreakdown: Array<{
    reason: string;
    label: string;
    count: number;
    pct: number;
  }>;
  mostSoughtTracks: SoughtTrackItem[];
}

export interface TravelEraTrack {
  key: string;
  name: string;
  artist: string;
  plays: number;
}

export interface TravelEraItem {
  id: string;
  countryCode: string;
  countryName: string;
  startDate: string;
  endDate: string;
  days: number;
  plays: number;
  totalMs: number;
  isBriefBlip: boolean;
  topTracks: TravelEraTrack[];
}

export interface TravelErasStats {
  homeCountryCode: string | null;
  homeCountryName: string | null;
  availableCountries: Array<{ code: string; name: string; totalMs: number }>;
  allCountrySpans: TravelEraItem[];
  trips: TravelEraItem[];
}

export interface SilenceGapItem {
  durationMs: number;
  durationDays: number;
  durationHours: number;
  pauseIso: string;
  returnIso: string;
  comebackTrack: {
    key: string;
    name: string;
    artist: string;
    album: string;
  };
  lastTrackBeforePause: {
    key: string;
    name: string;
    artist: string;
  };
}

export interface LongestSilenceStats {
  topGaps: SilenceGapItem[];
}

export interface PuristAlbumItem {
  album: string;
  artist: string;
  uniqueTracks: number;
  totalPlays: number;
  totalMs: number;
  linearPct: number;
  sequentialRate: number;
  puristScore: number;
}

export interface CherryPickedAlbumItem {
  album: string;
  artist: string;
  uniqueTracks: number;
  totalPlays: number;
  totalMs: number;
  topTrackName: string;
  topTrackKey: string;
  topTrackSharePct: number;
}

export interface AlbumDepthStats {
  puristAlbums: PuristAlbumItem[];
  cherryPickedAlbums: CherryPickedAlbumItem[];
}

export interface DiscographyDepthItem {
  artist: string;
  uniqueTracks: number;
  totalPlays: number;
  totalMs: number;
  ratio: number; // totalPlays / uniqueTracks
}

export interface DiscographyDepthStats {
  raw: DiscographyDepthItem[];
  merged: DiscographyDepthItem[];
}

export interface DiscoveryPeriodPoint {
  period: string;
  label: string;
  discoveryPlays: number;
  comfortPlays: number;
  discoveryPct: number;
  comfortPct: number;
}

export interface DiscoveryVsComfortStats {
  totalDiscoveryPlays: number;
  totalComfortPlays: number;
  discoveryPct: number;
  byMonth: DiscoveryPeriodPoint[];
  byYear: DiscoveryPeriodPoint[];
}

export interface WeeklyVarietyPoint {
  week: string; // YYYY-Www
  uniqueArtists: number;
  plays: number;
  topArtist: string;
  topArtistSharePct: number;
  sampleArtists: string[];
}

export interface WeeklyVarietyStats {
  weeks: WeeklyVarietyPoint[];
  mostEclectic: WeeklyVarietyPoint | null;
  mostTunnelVision: WeeklyVarietyPoint | null;
}

export interface SkipTimingTrackItem {
  key: string;
  name: string;
  artist: string;
  count: number;
  totalSkips: number;
  avgMs: number;
}

export interface SkipTimingStats {
  totalSkips: number;
  instantVetoCount: number;
  midBailCount: number;
  outroSkipCount: number;
  instantVetoPct: number;
  midBailPct: number;
  outroSkipPct: number;
  topInstantVetoes: SkipTimingTrackItem[];
  topOutroSkips: SkipTimingTrackItem[];
}

export interface DuplicateUriVariant {
  uri: string;
  album: string;
  plays: number;
  ms: number;
}

export interface DuplicateSplitItem {
  normalizedKey: string;
  name: string;
  artist: string;
  primaryKey: string;
  totalPlays: number;
  totalMs: number;
  uriCount: number;
  variants: DuplicateUriVariant[];
}

export interface DuplicateSplitsStats {
  totalFragmentedTracks: number;
  splits: DuplicateSplitItem[];
}

export interface DeepCutsSlice {
  sessions: SessionsStats;
  playbackPairs: PlaybackPairsStats;
  runItBack: RunItBackStats;
  onDemand: OnDemandStats;
  travelEras: TravelErasStats;
  longestSilence: LongestSilenceStats;
  albumDepth: AlbumDepthStats;
  discographyDepth: DiscographyDepthStats;
  discoveryVsComfort: DiscoveryVsComfortStats;
  weeklyVariety: WeeklyVarietyStats;
  skipTiming: SkipTimingStats;
  duplicateSplits: DuplicateSplitsStats;
}

export interface AttentionSpanYearPoint {
  year: string;
  avgMs: number;
  avgSeconds: number;
  skipRate: number;
  plays: number;
}

export interface AttentionSpanData {
  yearly: AttentionSpanYearPoint[];
  deltaSeconds: number | null;
  earliestYear: string | null;
  latestYear: string | null;
  trendSummary: string | null;
}

export interface WrappedRankEntry {
  key: string;
  name: string;
  subtitle?: string;
  ms: number;
  plays: number;
}

export type WrappedCutoffPreset = "10-31" | "11-10" | "11-15" | "11-20" | "11-30";

export interface WrappedYearData {
  year: string;
  fullTopTracks: WrappedRankEntry[];
  fullTopArtists: WrappedRankEntry[];
  cutoffs: Record<
    WrappedCutoffPreset,
    {
      beforeTopTracks: WrappedRankEntry[];
      beforeTopArtists: WrappedRankEntry[];
    }
  >;
}

export interface EntitySkipTiming {
  instant: number;
  mid: number;
  outro: number;
}
