import { del, get, set } from "idb-keyval";

export interface ArtworkLookupParams {
  variant: "track" | "artist";
  name: string;
  artist?: string;
  uri?: string | null;
  size?: "md" | "xl";
}

interface StoredEntry {
  url: string | null;
  expiresAt: number;
}

const ARTWORK_IDB_KEY = "artwork_cache_v1";
const POSITIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const NEGATIVE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_STORED_ENTRIES = 3000;
const MAX_CONCURRENT = 5;

const memCache = new Map<string, StoredEntry>();
const inFlight = new Map<string, Promise<string | null>>();

let hydratePromise: Promise<void> | null = null;
let hydrated = false;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

interface QueueItem {
  key: string;
  params: ArtworkLookupParams;
  resolve: (url: string | null) => void;
}
const queue: QueueItem[] = [];
let activeCount = 0;

function extractSpotifyTrackId(uri: string | null | undefined): string | null {
  if (!uri) return null;
  const match = /^spotify:track:([A-Za-z0-9]{22})$/.exec(uri.trim());
  return match ? match[1] : null;
}

export function buildArtworkCacheKey(params: ArtworkLookupParams): string {
  if (params.variant === "track") {
    const id = extractSpotifyTrackId(params.uri);
    if (id) return `track:${id}`;
    const a = (params.artist ?? "").trim().toLowerCase();
    const t = params.name.trim().toLowerCase();
    return `track:${a}||${t}`;
  }
  const a = (params.artist ?? params.name).trim().toLowerCase();
  return `artist:${a}:${params.size === "xl" ? "xl" : "md"}`;
}

export function getSyncArtworkUrl(
  params: ArtworkLookupParams
): { hit: boolean; url: string | null } {
  const key = buildArtworkCacheKey(params);
  const entry = memCache.get(key);
  if (!entry) return { hit: false, url: null };
  if (Date.now() > entry.expiresAt) {
    memCache.delete(key);
    return { hit: false, url: null };
  }
  return { hit: true, url: entry.url };
}

async function ensureHydrated(): Promise<void> {
  if (hydrated || typeof window === "undefined") return;
  if (!hydratePromise) {
    hydratePromise = (async () => {
      try {
        const stored = await get<Record<string, StoredEntry>>(ARTWORK_IDB_KEY);
        if (stored && typeof stored === "object") {
          const now = Date.now();
          for (const [k, v] of Object.entries(stored)) {
            if (v && typeof v.expiresAt === "number" && v.expiresAt > now) {
              memCache.set(k, v);
            }
          }
        }
      } catch {
        // Ignore IndexedDB errors
      } finally {
        hydrated = true;
      }
    })();
  }
  return hydratePromise;
}

function schedulePersist(): void {
  if (typeof window === "undefined") return;
  if (persistTimer) return;
  persistTimer = setTimeout(async () => {
    persistTimer = null;
    try {
      // Trim oldest entries if over cap
      if (memCache.size > MAX_STORED_ENTRIES) {
        const excess = memCache.size - MAX_STORED_ENTRIES;
        let removed = 0;
        for (const k of memCache.keys()) {
          memCache.delete(k);
          removed += 1;
          if (removed >= excess) break;
        }
      }
      const obj: Record<string, StoredEntry> = {};
      for (const [k, v] of memCache) obj[k] = v;
      await set(ARTWORK_IDB_KEY, obj);
    } catch {
      // Ignore quota errors
    }
  }, 600);
}

function drainQueue(): void {
  while (activeCount < MAX_CONCURRENT && queue.length > 0) {
    const item = queue.shift()!;
    activeCount += 1;
    void (async () => {
      try {
        const qs = new URLSearchParams();
        qs.set("type", item.params.variant);
        if (item.params.variant === "track") {
          if (item.params.uri) qs.set("uri", item.params.uri);
          qs.set("track", item.params.name);
          if (item.params.artist) qs.set("artist", item.params.artist);
        } else {
          qs.set("artist", item.params.artist ?? item.params.name);
          if (item.params.size === "xl") qs.set("size", "xl");
        }

        const res = await fetch(`/api/artwork?${qs.toString()}`);
        let url: string | null = null;
        if (res.ok) {
          const data = (await res.json()) as { url?: unknown };
          if (typeof data?.url === "string" && data.url.startsWith("https://")) {
            url = data.url;
          }
        }
        memCache.set(item.key, {
          url,
          expiresAt: Date.now() + (url ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS),
        });
        schedulePersist();
        item.resolve(url);
      } catch {
        memCache.set(item.key, {
          url: null,
          expiresAt: Date.now() + NEGATIVE_TTL_MS,
        });
        schedulePersist();
        item.resolve(null);
      } finally {
        activeCount -= 1;
        inFlight.delete(item.key);
        drainQueue();
      }
    })();
  }
}

export async function fetchArtworkUrl(
  params: ArtworkLookupParams
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  await ensureHydrated();

  const sync = getSyncArtworkUrl(params);
  if (sync.hit) return sync.url;

  const key = buildArtworkCacheKey(params);
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = new Promise<string | null>((resolve) => {
    queue.push({ key, params, resolve });
    drainQueue();
  });
  inFlight.set(key, promise);
  return promise;
}

export async function clearArtworkCache(): Promise<void> {
  memCache.clear();
  queue.length = 0;
  inFlight.clear();
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    await del(ARTWORK_IDB_KEY);
  } catch {
    // Ignore errors
  }
}
