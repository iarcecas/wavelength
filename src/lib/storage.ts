import { del, get, set } from "idb-keyval";
import type { StoredJsonFile } from "@/types/spotify";
import type { ExcludedTrackEntry, UserListeningSummaryV1 } from "@/types/summary";
import { clearArtworkCache } from "@/lib/artworkCache";

const SUMMARY_KEY_V4 = "spotify-history-summary-v4";
const LEGACY_SUMMARY_KEY_V3 = "spotify-history-summary-v3";
const LEGACY_SUMMARY_KEY_V2 = "spotify-history-summary-v2";
const LEGACY_SUMMARY_KEY_V1 = "spotify-history-summary-v1";
const LEGACY_EVENTS_KEY = "spotify-sanitized-events-v1";
const FILES_KEY = "spotify-sanitized-files-v1";
const AI_CACHE_PREFIX = "spotify-ai-cache-v1:";

export async function saveSummary(summary: UserListeningSummaryV1): Promise<void> {
  try {
    await set(SUMMARY_KEY_V4, summary);
    await del(LEGACY_SUMMARY_KEY_V3);
    await del(LEGACY_SUMMARY_KEY_V2);
    await del(LEGACY_SUMMARY_KEY_V1);
  } catch (err) {
    console.warn("Failed to persist summary to IndexedDB:", err);
  }
}

export interface LegacySummaryMeta {
  sourceName: string;
  isDemo: boolean;
  excludedTracks: ExcludedTrackEntry[];
  excludedArtists: string[];
}

export interface LoadSummaryResult {
  summary: UserListeningSummaryV1 | null;
  legacyMeta: LegacySummaryMeta | null;
}

export async function loadSummary(): Promise<LoadSummaryResult> {
  try {
    const v4 = await get<UserListeningSummaryV1>(SUMMARY_KEY_V4);
    if (
      v4 &&
      v4.schemaVersion === 4 &&
      Array.isArray(v4.slices?.valid30s?.all?.topAlbums) &&
      Array.isArray(v4.slices?.valid30s?.all?.flashObsessions) &&
      v4.slices?.valid30s?.all?.deepCuts?.travelEras?.allCountrySpans &&
      v4.attentionSpan &&
      v4.wrappedBlindSpot
    ) {
      return { summary: v4, legacyMeta: null };
    }

    // Detect legacy v3/v2/v1 payloads cleanly and auto-upgrade from cached files
    for (const key of [
      LEGACY_SUMMARY_KEY_V3,
      LEGACY_SUMMARY_KEY_V2,
      LEGACY_SUMMARY_KEY_V1,
    ]) {
      const legacy = await get<Record<string, unknown>>(key);
      if (
        legacy &&
        (legacy.schemaVersion === 3 ||
          legacy.schemaVersion === 2 ||
          legacy.schemaVersion === 1)
      ) {
        const legacyMeta: LegacySummaryMeta = {
          sourceName:
            typeof legacy.sourceName === "string"
              ? legacy.sourceName
              : "Previous Export",
          isDemo: legacy.isDemo === true,
          excludedTracks: Array.isArray(legacy.excludedTracks)
            ? (legacy.excludedTracks as ExcludedTrackEntry[])
            : [],
          excludedArtists: Array.isArray(legacy.excludedArtists)
            ? (legacy.excludedArtists as string[])
            : [],
        };
        return { summary: null, legacyMeta };
      }
    }

    return { summary: null, legacyMeta: null };
  } catch (err) {
    console.warn("Failed to load summary from IndexedDB:", err);
    return { summary: null, legacyMeta: null };
  }
}

export async function saveStoredJsonFiles(
  files: StoredJsonFile[]
): Promise<boolean> {
  try {
    await set(FILES_KEY, files);
    return true;
  } catch (err) {
    console.warn("Failed to persist sanitized JSON files to IndexedDB:", err);
    return false;
  }
}

export async function loadStoredJsonFiles(): Promise<StoredJsonFile[] | null> {
  try {
    const data = await get<StoredJsonFile[]>(FILES_KEY);
    return Array.isArray(data) && data.length > 0 ? data : null;
  } catch (err) {
    console.warn("Failed to load sanitized JSON files from IndexedDB:", err);
    return null;
  }
}

export async function hasStoredJsonFiles(): Promise<boolean> {
  const files = await loadStoredJsonFiles();
  return files !== null && files.length > 0;
}

export function clearAiCache(): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(AI_CACHE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export async function clearSummary(): Promise<void> {
  try {
    await del(SUMMARY_KEY_V4);
    await del(LEGACY_SUMMARY_KEY_V3);
    await del(LEGACY_SUMMARY_KEY_V2);
    await del(LEGACY_SUMMARY_KEY_V1);
    await del(FILES_KEY);
    await del(LEGACY_EVENTS_KEY);
    await clearArtworkCache();
    clearAiCache();
  } catch (err) {
    console.warn("Failed to clear saved data:", err);
  }
}

export function getCachedAiInsight<T>(cacheKey: string): T | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${AI_CACHE_PREFIX}${cacheKey}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function setCachedAiInsight<T>(cacheKey: string, payload: T): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(`${AI_CACHE_PREFIX}${cacheKey}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}
