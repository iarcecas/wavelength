import { NextResponse } from "next/server";

type ArtworkSource = "spotify" | "itunes" | "deezer" | "none";

interface ArtworkResult {
  url: string | null;
  source: ArtworkSource;
}

interface CacheEntry {
  result: ArtworkResult;
  expiresAt: number;
}

const POSITIVE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const NEGATIVE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_ENTRIES = 4000;
const FETCH_TIMEOUT_MS = 4000;

const memoryCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<ArtworkResult>>();

function getCached(key: string): ArtworkResult | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  // Refresh LRU ordering
  memoryCache.delete(key);
  memoryCache.set(key, entry);
  return entry.result;
}

function setCached(key: string, result: ArtworkResult): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  const ttl = result.url ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS;
  memoryCache.set(key, { result, expiresAt: Date.now() + ttl });
}

async function fetchJsonWithTimeout(url: string): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
      // Let our own Map cache manage TTL cleanly
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractSpotifyTrackId(uri: string | null): string | null {
  if (!uri) return null;
  const trimmed = uri.trim();
  const match = /^spotify:track:([A-Za-z0-9]{22})$/.exec(trimmed);
  return match ? match[1] : null;
}

function isDeezerPlaceholder(url: string): boolean {
  return (
    /\/images\/artist\/\/|d41d8cd98f00b204e9800998ecf8427e/i.test(url) ||
    url.trim().length === 0
  );
}

function isReasonableArtistMatch(query: string, candidate: string): boolean {
  const q = query.trim().toLowerCase();
  const c = candidate.trim().toLowerCase();
  if (!q || !c) return false;
  if (q === c) return true;
  if (c.includes(q) || q.includes(c)) return true;
  // Strip punctuation and compare
  const clean = (s: string) => s.replace(/[^a-z0-9]/g, "");
  const cq = clean(q);
  const cc = clean(c);
  if (!cq || !cc) return false;
  return cq === cc || cc.includes(cq) || cq.includes(cc);
}

async function resolveTrackArtwork(
  uri: string | null,
  track: string,
  artist: string
): Promise<ArtworkResult> {
  // 1. Try Spotify oEmbed when a real 22-char track ID is present
  const trackId = extractSpotifyTrackId(uri);
  if (trackId) {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      `https://open.spotify.com/track/${trackId}`
    )}`;
    const data = (await fetchJsonWithTimeout(oembedUrl)) as {
      thumbnail_url?: unknown;
    } | null;
    if (
      data &&
      typeof data.thumbnail_url === "string" &&
      data.thumbnail_url.startsWith("https://")
    ) {
      return { url: data.thumbnail_url, source: "spotify" };
    }
  }

  // 2. Fallback to iTunes Search API
  const term = `${artist} ${track}`.trim();
  if (!term) return { url: null, source: "none" };
  const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(
    term
  )}&entity=song&limit=1`;
  const data = (await fetchJsonWithTimeout(itunesUrl)) as {
    results?: Array<{ artworkUrl100?: unknown }>;
  } | null;
  const rawArt = data?.results?.[0]?.artworkUrl100;
  if (typeof rawArt === "string" && rawArt.startsWith("https://")) {
    const upgraded = rawArt.replace(/100x100bb/i, "300x300bb");
    return { url: upgraded, source: "itunes" };
  }

  return { url: null, source: "none" };
}

async function resolveArtistArtwork(
  artist: string,
  size: "md" | "xl"
): Promise<ArtworkResult> {
  const cleaned = artist.trim();
  if (!cleaned) return { url: null, source: "none" };

  const deezerUrl = `https://api.deezer.com/search/artist?q=${encodeURIComponent(
    cleaned
  )}&limit=1`;
  const data = (await fetchJsonWithTimeout(deezerUrl)) as {
    data?: Array<{
      name?: unknown;
      picture_medium?: unknown;
      picture_big?: unknown;
      picture_xl?: unknown;
    }>;
  } | null;

  const first = data?.data?.[0];
  if (!first || typeof first.name !== "string") {
    return { url: null, source: "none" };
  }
  if (!isReasonableArtistMatch(cleaned, first.name)) {
    return { url: null, source: "none" };
  }

  const candidateUrl =
    size === "xl"
      ? first.picture_xl || first.picture_big || first.picture_medium
      : first.picture_medium || first.picture_big || first.picture_xl;

  if (
    typeof candidateUrl === "string" &&
    candidateUrl.startsWith("https://") &&
    !isDeezerPlaceholder(candidateUrl)
  ) {
    return { url: candidateUrl, source: "deezer" };
  }

  return { url: null, source: "none" };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const uri = searchParams.get("uri");
  const track = (searchParams.get("track") ?? "").trim();
  const artist = (searchParams.get("artist") ?? "").trim();
  const size: "md" | "xl" = searchParams.get("size") === "xl" ? "xl" : "md";

  if (type !== "track" && type !== "artist") {
    return NextResponse.json(
      { url: null, source: "none" satisfies ArtworkSource },
      { status: 400 }
    );
  }

  if (type === "artist" && !artist) {
    return NextResponse.json(
      { url: null, source: "none" satisfies ArtworkSource },
      { status: 400 }
    );
  }

  if (type === "track" && !extractSpotifyTrackId(uri) && !track && !artist) {
    return NextResponse.json(
      { url: null, source: "none" satisfies ArtworkSource },
      { status: 400 }
    );
  }

  const cacheKey =
    type === "track"
      ? `track:${
          extractSpotifyTrackId(uri) ??
          `${artist.toLowerCase()}||${track.toLowerCase()}`
        }`
      : `artist:${artist.toLowerCase()}:${size}`;

  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        "Cache-Control": cached.url
          ? "public, max-age=86400, stale-while-revalidate=604800"
          : "public, max-age=3600",
      },
    });
  }

  let promise = inFlight.get(cacheKey);
  if (!promise) {
    promise =
      type === "track"
        ? resolveTrackArtwork(uri, track, artist)
        : resolveArtistArtwork(artist, size);
    inFlight.set(cacheKey, promise);
  }

  try {
    const result = await promise;
    setCached(cacheKey, result);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": result.url
          ? "public, max-age=86400, stale-while-revalidate=604800"
          : "public, max-age=3600",
      },
    });
  } finally {
    inFlight.delete(cacheKey);
  }
}
