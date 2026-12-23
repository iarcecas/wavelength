"use client";

import { useEffect, useState } from "react";
import {
  buildArtworkCacheKey,
  fetchArtworkUrl,
  getSyncArtworkUrl,
  type ArtworkLookupParams,
} from "@/lib/artworkCache";

interface UseArtworkOptions extends ArtworkLookupParams {
  enabled?: boolean;
}

export function useArtwork({
  variant,
  name,
  artist,
  uri,
  size = "md",
  enabled = true,
}: UseArtworkOptions): { url: string | null; loading: boolean } {
  const key = buildArtworkCacheKey({ variant, name, artist, uri, size });

  const [state, setState] = useState<{
    key: string;
    url: string | null;
    loading: boolean;
  }>(() => {
    const sync = getSyncArtworkUrl({ variant, name, artist, uri, size });
    return {
      key,
      url: sync.hit ? sync.url : null,
      loading: !sync.hit && enabled && Boolean(name.trim() || artist?.trim()),
    };
  });

  useEffect(() => {
    if (!name.trim() && !artist?.trim()) {
      setState({ key, url: null, loading: false });
      return;
    }

    const sync = getSyncArtworkUrl({ variant, name, artist, uri, size });
    if (sync.hit) {
      setState({ key, url: sync.url, loading: false });
      return;
    }

    if (!enabled) return;

    let cancelled = false;
    setState((prev) =>
      prev.key === key && prev.url !== null
        ? prev
        : { key, url: null, loading: true }
    );

    fetchArtworkUrl({ variant, name, artist, uri, size }).then((resolved) => {
      if (cancelled) return;
      setState({ key, url: resolved, loading: false });
    });

    return () => {
      cancelled = true;
    };
  }, [key, variant, name, artist, uri, size, enabled]);

  if (state.key !== key) {
    const sync = getSyncArtworkUrl({ variant, name, artist, uri, size });
    return {
      url: sync.hit ? sync.url : null,
      loading: !sync.hit && enabled,
    };
  }

  return { url: state.url, loading: state.loading };
}
