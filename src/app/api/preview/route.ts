import { NextResponse } from "next/server";

interface PreviewCacheEntry {
  url: string | null;
  source: "itunes" | "deezer" | "none";
  expiresAt: number;
}

const POSITIVE_TTL_MS = 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 2000;
const FETCH_TIMEOUT_MS = 4000;

const previewCache = new Map<string, PreviewCacheEntry>();
const inFlight = new Map<string, Promise<Omit<PreviewCacheEntry, "expiresAt">>>();

function setCache(key: string, value: Omit<PreviewCacheEntry, "expiresAt">) {
  if (previewCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = previewCache.keys().next().value;
    if (firstKey) previewCache.delete(firstKey);
  }
  previewCache.set(key, {
    ...value,
    expiresAt: Date.now() + (value.url ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS),
  });
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim();
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function lookupItunesPreview(
  track: string,
  artist: string
): Promise<string | null> {
  try {
    const term = encodeURIComponent(`${artist} ${track}`.trim());
    const res = await fetchWithTimeout(
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=5`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: Array<{
        trackName?: string;
        artistName?: string;
        previewUrl?: string;
      }>;
    };
    const results = data.results ?? [];
    const normTrack = normalize(track);
    const normArtist = normalize(artist);

    const exact = results.find(
      (r) =>
        r.previewUrl &&
        normalize(r.trackName ?? "").includes(normTrack) &&
        normalize(r.artistName ?? "").includes(normArtist)
    );
    if (exact?.previewUrl) return exact.previewUrl;

    const trackMatch = results.find(
      (r) => r.previewUrl && normalize(r.trackName ?? "").includes(normTrack)
    );
    if (trackMatch?.previewUrl) return trackMatch.previewUrl;

    return results.find((r) => Boolean(r.previewUrl))?.previewUrl ?? null;
  } catch {
    return null;
  }
}

async function lookupDeezerPreview(
  track: string,
  artist: string
): Promise<string | null> {
  try {
    const q = encodeURIComponent(`${artist} ${track}`.trim());
    const res = await fetchWithTimeout(
      `https://api.deezer.com/search?q=${q}&limit=3`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: Array<{
        title?: string;
        preview?: string;
        artist?: { name?: string };
      }>;
    };
    const items = data.data ?? [];
    const normArtist = normalize(artist);
    const matched = items.find(
      (item) =>
        item.preview &&
        normalize(item.artist?.name ?? "").includes(normArtist)
    );
    return matched?.preview ?? items.find((i) => Boolean(i.preview))?.preview ?? null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const track = (searchParams.get("track") ?? "").trim();
  const artist = (searchParams.get("artist") ?? "").trim();

  if (!track || !artist) {
    return NextResponse.json({ url: null, source: "none" }, { status: 400 });
  }

  const cacheKey = `${artist.toLowerCase()}||${track.toLowerCase()}`;
  const cached = previewCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { url: cached.url, source: cached.source },
      {
        headers: {
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      }
    );
  }

  let promise = inFlight.get(cacheKey);
  if (!promise) {
    promise = (async () => {
      const itunesUrl = await lookupItunesPreview(track, artist);
      if (itunesUrl) {
        const val = { url: itunesUrl, source: "itunes" as const };
        setCache(cacheKey, val);
        return val;
      }
      const deezerUrl = await lookupDeezerPreview(track, artist);
      if (deezerUrl) {
        const val = { url: deezerUrl, source: "deezer" as const };
        setCache(cacheKey, val);
        return val;
      }
      const miss = { url: null, source: "none" as const };
      setCache(cacheKey, miss);
      return miss;
    })();
    inFlight.set(cacheKey, promise);
  }

  try {
    const result = await promise;
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } finally {
    inFlight.delete(cacheKey);
  }
}
