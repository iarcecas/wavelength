/// <reference lib="webworker" />

import JSZip from "jszip";
import type {
  RawSpotifyRecord,
  SanitizedMusicEvent,
  SanitizedRawSpotifyRecord,
  StoredJsonFile,
  WorkerIncomingMessage,
  WorkerOutgoingMessage,
} from "@/types/spotify";
import type { ExcludedTrackEntry, NonMusicStats } from "@/types/summary";
import { buildUserListeningSummary, sanitizeRawRecord } from "@/lib/aggregator";
import { loadStoredJsonFiles, saveStoredJsonFiles } from "@/lib/storage";

const post = (msg: WorkerOutgoingMessage) => {
  self.postMessage(msg);
};

function isLikelyAudioHistoryName(name: string): boolean {
  const lower = name.toLowerCase();
  if (!lower.endsWith(".json")) return false;
  if (lower.includes("video")) return false;
  if (lower.includes("streaming_history_audio") || lower.includes("endsong")) {
    return true;
  }
  return false;
}

function isLikelySpotifyJsonArray(parsed: unknown): parsed is RawSpotifyRecord[] {
  if (!Array.isArray(parsed) || parsed.length === 0) return false;
  const sample = parsed[0];
  return (
    typeof sample === "object" &&
    sample !== null &&
    ("ms_played" in sample || "ts" in sample)
  );
}

/**
 * Explicitly constructs a copy of a raw Spotify record WITHOUT `ip_addr`,
 * `incognito_mode`, or `offline` before saving JSON files to IndexedDB.
 */
function stripIpFromRecord(raw: RawSpotifyRecord): SanitizedRawSpotifyRecord {
  const copy: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === "ip_addr" || k === "incognito_mode" || k === "offline") continue;
    copy[k] = v;
  }
  return copy as SanitizedRawSpotifyRecord;
}

function buildExclusionMatcher(
  excludedTracks: ExcludedTrackEntry[],
  excludedArtists: string[]
) {
  const keySet = new Set<string>();
  const pairSet = new Set<string>();
  const artistSet = new Set<string>();
  for (const ex of excludedTracks) {
    if (ex.key) keySet.add(ex.key.trim());
    const pair = `${ex.artist.trim().toLowerCase()}::${ex.name.trim().toLowerCase()}`;
    pairSet.add(pair);
  }
  for (const a of excludedArtists) {
    const cleaned = a.trim().toLowerCase();
    if (cleaned) artistSet.add(cleaned);
  }

  return (rec: SanitizedRawSpotifyRecord): boolean => {
    const artist =
      typeof rec.master_metadata_album_artist_name === "string"
        ? rec.master_metadata_album_artist_name.trim().toLowerCase()
        : "";
    if (artist && artistSet.has(artist)) return true;

    const uri =
      typeof rec.spotify_track_uri === "string"
        ? rec.spotify_track_uri.trim()
        : "";
    if (uri && keySet.has(uri)) return true;

    const track =
      typeof rec.master_metadata_track_name === "string"
        ? rec.master_metadata_track_name.trim().toLowerCase()
        : "";
    if (track && artist) {
      const pair = `${artist}::${track}`;
      if (pairSet.has(pair) || keySet.has(pair)) return true;
    }
    return false;
  };
}

self.onmessage = async (event: MessageEvent<WorkerIncomingMessage>) => {
  if (!event.data) return;

  if (event.data.type === "recompute") {
    const {
      excludedTracks,
      excludedArtists = [],
      sourceName,
      isDemo,
      sessionGapMinutes,
    } = event.data;
    try {
      const storedFiles = await loadStoredJsonFiles();
      if (!storedFiles || storedFiles.length === 0) {
        post({ type: "error", message: "MISSING_FILES" });
        return;
      }

      const hasExclusions =
        excludedTracks.length > 0 || excludedArtists.length > 0;
      const isExcluded = buildExclusionMatcher(excludedTracks, excludedArtists);
      const events: SanitizedMusicEvent[] = [];
      const nonMusic: NonMusicStats = {
        podcastPlays: 0,
        podcastMs: 0,
        audiobookPlays: 0,
        audiobookMs: 0,
      };
      let totalRawRows = 0;
      let removedRowsCount = 0;

      for (const file of storedFiles) {
        let records: SanitizedRawSpotifyRecord[];
        try {
          records = JSON.parse(file.jsonText) as SanitizedRawSpotifyRecord[];
        } catch {
          continue;
        }
        if (!Array.isArray(records)) continue;

        for (let i = 0; i < records.length; i++) {
          const rec = records[i];
          if (hasExclusions && isExcluded(rec)) {
            removedRowsCount += 1;
            continue;
          }
          totalRawRows += 1;
          const sanitized = sanitizeRawRecord(rec, nonMusic);
          if (sanitized) events.push(sanitized);
        }
      }

      const summary = buildUserListeningSummary({
        events,
        nonMusic,
        totalRawRows,
        sourceName,
        isDemo,
        excludedTracks,
        excludedArtists,
        sessionGapMinutes,
      });

      post({ type: "result", summary, removedRowsCount });
    } catch (err) {
      post({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to recalculate stats from JSON files.",
      });
    }
    return;
  }

  if (event.data.type === "export_cleaned_zip") {
    const { excludedTracks, excludedArtists = [] } = event.data;
    try {
      const storedFiles = await loadStoredJsonFiles();
      if (!storedFiles || storedFiles.length === 0) {
        post({ type: "error", message: "MISSING_FILES" });
        return;
      }

      const hasExclusions =
        excludedTracks.length > 0 || excludedArtists.length > 0;
      const isExcluded = buildExclusionMatcher(excludedTracks, excludedArtists);
      const zip = new JSZip();
      let removedRowsCount = 0;

      for (const file of storedFiles) {
        let records: SanitizedRawSpotifyRecord[];
        try {
          records = JSON.parse(file.jsonText) as SanitizedRawSpotifyRecord[];
        } catch {
          continue;
        }
        if (!Array.isArray(records)) continue;

        const kept: SanitizedRawSpotifyRecord[] = [];
        for (let i = 0; i < records.length; i++) {
          const rec = records[i];
          if (hasExclusions && isExcluded(rec)) {
            removedRowsCount += 1;
            continue;
          }
          kept.push(rec);
        }

        zip.file(file.name, JSON.stringify(kept, null, 2));
      }

      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      post({
        type: "export_zip",
        blob,
        filename: "spotify_history_cleaned.zip",
        removedRowsCount,
      });
    } catch (err) {
      post({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to build cleaned ZIP archive.",
      });
    }
    return;
  }

  if (event.data.type !== "parse") return;
  const files = event.data.files ?? [];
  if (files.length === 0) {
    post({ type: "error", message: "No files were selected." });
    return;
  }

  try {
    const jsonPayloads: Array<{ name: string; readText: () => Promise<string> }> = [];
    const sourceLabel =
      files.length === 1
        ? files[0].name
        : `${files.length} JSON files`;

    const hasZip = files.some((f) => f.name.toLowerCase().endsWith(".zip"));
    if (hasZip) {
      post({
        type: "progress",
        stage: "extracting",
        message: "Extracting ZIP archive locally…",
        percent: 8,
      });
    }

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".zip")) {
        const buffer = await file.arrayBuffer();
        const zip = await JSZip.loadAsync(buffer);
        const entries = Object.values(zip.files).filter((entry) => !entry.dir);

        const audioEntries = entries.filter((entry) =>
          isLikelyAudioHistoryName(entry.name)
        );
        const candidateEntries =
          audioEntries.length > 0
            ? audioEntries
            : entries.filter(
                (entry) =>
                  entry.name.toLowerCase().endsWith(".json") &&
                  !entry.name.toLowerCase().includes("video")
              );

        for (const entry of candidateEntries) {
          jsonPayloads.push({
            name: entry.name.split("/").pop() ?? entry.name,
            readText: () => entry.async("string"),
          });
        }
      } else if (lower.endsWith(".json") && !lower.includes("video")) {
        jsonPayloads.push({
          name: file.name,
          readText: () => file.text(),
        });
      }
    }

    if (jsonPayloads.length === 0) {
      post({
        type: "error",
        message:
          "No Spotify audio history JSON files were found. Please upload your Spotify Extended Streaming History .zip or Streaming_History_Audio_*.json files.",
      });
      return;
    }

    const events: SanitizedMusicEvent[] = [];
    const storedFiles: StoredJsonFile[] = [];
    const nonMusic: NonMusicStats = {
      podcastPlays: 0,
      podcastMs: 0,
      audiobookPlays: 0,
      audiobookMs: 0,
    };
    let totalRawRows = 0;

    for (let i = 0; i < jsonPayloads.length; i++) {
      const item = jsonPayloads[i];
      const pct = 15 + Math.round(((i + 1) / jsonPayloads.length) * 58);
      post({
        type: "progress",
        stage: "parsing",
        message: `Parsing file ${i + 1} of ${jsonPayloads.length}: ${item.name}`,
        percent: pct,
        currentFile: i + 1,
        totalFiles: jsonPayloads.length,
        recordsProcessed: totalRawRows,
      });

      const text = await item.readText();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        continue;
      }

      if (!isLikelySpotifyJsonArray(parsed)) continue;

      const cleanRecords: SanitizedRawSpotifyRecord[] = [];
      for (let j = 0; j < parsed.length; j++) {
        totalRawRows += 1;
        // Drop ip_addr immediately before storing or aggregating
        const cleanRec = stripIpFromRecord(parsed[j]);
        cleanRecords.push(cleanRec);
        const sanitized = sanitizeRawRecord(cleanRec, nonMusic);
        if (sanitized) events.push(sanitized);
      }

      storedFiles.push({
        name: item.name,
        jsonText: JSON.stringify(cleanRecords),
      });
    }

    if (events.length === 0) {
      post({
        type: "error",
        message:
          "No valid music listening records were found inside the uploaded files.",
      });
      return;
    }

    post({
      type: "progress",
      stage: "aggregating",
      message: `Building timelines & stats from ${events.length.toLocaleString()} tracks…`,
      percent: 84,
      recordsProcessed: totalRawRows,
    });

    const summary = buildUserListeningSummary({
      events,
      nonMusic,
      totalRawRows,
      sourceName: sourceLabel,
      isDemo: false,
      excludedTracks: [],
      sessionGapMinutes: event.data.sessionGapMinutes,
    });

    await saveStoredJsonFiles(storedFiles);

    post({
      type: "progress",
      stage: "ready",
      message: "Telemetry ready",
      percent: 100,
      recordsProcessed: totalRawRows,
    });

    post({ type: "result", summary });
  } catch (err) {
    post({
      type: "error",
      message:
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while parsing your Spotify archive.",
    });
  }
};
