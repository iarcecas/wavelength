/**
 * Exact raw record schema from Spotify's Extended Streaming History export.
 * NOTE: `ip_addr` is ONLY typed here for parsing raw uploaded files inside
 * the Web Worker and is immediately dropped before aggregation or storage.
 */
export interface RawSpotifyRecord {
  ts?: string | null;
  platform?: string | null;
  ms_played?: number | null;
  conn_country?: string | null;
  ip_addr?: string | null;
  master_metadata_track_name?: string | null;
  master_metadata_album_artist_name?: string | null;
  master_metadata_album_album_name?: string | null;
  spotify_track_uri?: string | null;
  episode_name?: string | null;
  episode_show_name?: string | null;
  spotify_episode_uri?: string | null;
  audiobook_title?: string | null;
  audiobook_uri?: string | null;
  audiobook_chapter_uri?: string | null;
  audiobook_chapter_title?: string | null;
  reason_start?: string | null;
  reason_end?: string | null;
  shuffle?: boolean | null;
  skipped?: boolean | null;
  offline?: boolean | null;
  offline_timestamp?: number | null;
  incognito_mode?: boolean | null;
}

/**
 * IP-stripped Spotify record stored inside IndexedDB JSON files so songs
 * can be filtered out of the JSON files and the entire summary recalculated.
 */
export type SanitizedRawSpotifyRecord = Omit<RawSpotifyRecord, "ip_addr">;

export interface StoredJsonFile {
  name: string;
  jsonText: string;
}

/**
 * Worker-internal sanitized music event.
 * Intentionally excludes `ip_addr`, `incognito_mode`, and `offline`.
 */
export interface SanitizedMusicEvent {
  tsIso: string;
  tsMs: number; // endMs (Spotify `ts` marks when playback ended)
  startMs: number; // tsMs - msPlayed (clamped >= 0)
  dateStr: string; // YYYY-MM-DD (UTC)
  year: string; // YYYY
  monthStr: string; // YYYY-MM
  monthDay: string; // MM-DD
  isoWeek: string; // YYYY-Www
  hour: number; // 0..23
  dayOfWeek: number; // 0=Sun..6=Sat
  msPlayed: number;
  platform: string;
  countryCode: string;
  trackName: string;
  artistName: string;
  albumName: string;
  trackKey: string;
  normalizedTrackKey: string; // lowercase trimmed trackName + "||" + artistName
  uri: string | null;
  reasonStart: string;
  reasonEnd: string;
  shuffle: boolean;
  skipped: boolean;
  isCountedSkip: boolean;
}

export type WorkerStage =
  | "extracting"
  | "parsing"
  | "aggregating"
  | "ready"
  | "error";

export interface WorkerProgressMessage {
  type: "progress";
  stage: WorkerStage;
  message: string;
  percent: number;
  currentFile?: number;
  totalFiles?: number;
  recordsProcessed?: number;
}

export interface WorkerErrorMessage {
  type: "error";
  message: string;
}

export interface WorkerResultMessage {
  type: "result";
  summary: import("./summary").UserListeningSummaryV1;
  removedRowsCount?: number;
}

export interface WorkerExportZipMessage {
  type: "export_zip";
  blob: Blob;
  filename: string;
  removedRowsCount: number;
}

export type WorkerOutgoingMessage =
  | WorkerProgressMessage
  | WorkerErrorMessage
  | WorkerResultMessage
  | WorkerExportZipMessage;

export type WorkerIncomingMessage =
  | {
      type: "parse";
      files: File[];
      sessionGapMinutes?: number;
    }
  | {
      type: "recompute";
      excludedTracks: import("./summary").ExcludedTrackEntry[];
      excludedArtists?: string[];
      sourceName: string;
      isDemo: boolean;
      sessionGapMinutes?: number;
    }
  | {
      type: "export_cleaned_zip";
      excludedTracks: import("./summary").ExcludedTrackEntry[];
      excludedArtists?: string[];
    };
