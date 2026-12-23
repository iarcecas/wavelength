"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Disc3, Mic2, Search, X } from "lucide-react";
import type { EntityIndex, SelectedEntity } from "@/types/summary";
import { formatDurationCompact } from "@/lib/format";
import { Artwork } from "@/components/ui/Artwork";

interface EntitySearchModalProps {
  open: boolean;
  onClose: () => void;
  entityIndex: EntityIndex;
  onSelect: (entity: SelectedEntity) => void;
}

export function EntitySearchModal({
  open,
  onClose,
  entityIndex,
  onSelect,
}: EntitySearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const artistList = Object.values(entityIndex.artists);
    const trackList = Object.values(entityIndex.tracks);

    const matchedArtists = (
      q
        ? artistList.filter((a) => a.name.toLowerCase().includes(q))
        : artistList
    )
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, q ? 8 : 6);

    const matchedTracks = (
      q
        ? trackList.filter(
            (t) =>
              t.name.toLowerCase().includes(q) ||
              t.artist.toLowerCase().includes(q)
          )
        : trackList
    )
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, q ? 10 : 6);

    return { artists: matchedArtists, tracks: matchedTracks };
  }, [entityIndex, query]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-1/2 top-[12vh] z-50 w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111114] shadow-2xl shadow-black/80"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[#22E58B]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any artist or track…"
                className="flex-1 bg-transparent text-sm text-[#FAFAFA] placeholder-[#71717A] outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-[#71717A] hover:bg-white/[0.08] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {results.artists.length > 0 && (
                <div className="mb-2">
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
                    Artists
                  </div>
                  {results.artists.map((a) => (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => {
                        onSelect({ kind: "artist", key: a.name });
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Artwork
                          variant="artist"
                          size="sm"
                          name={a.name}
                          artist={a.name}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#FAFAFA]">
                            {a.name}
                          </div>
                          <div className="text-xs text-[#71717A]">
                            {a.uniqueTracks} tracks · {a.uniqueDays} days
                          </div>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-medium text-[#A1A1AA]">
                        {formatDurationCompact(a.totalMs)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.tracks.length > 0 && (
                <div>
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
                    Tracks
                  </div>
                  {results.tracks.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => {
                        onSelect({ kind: "track", key: t.key });
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Artwork
                          variant="track"
                          size="sm"
                          name={t.name}
                          artist={t.artist}
                          uri={t.uri ?? t.key}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#FAFAFA]">
                            {t.name}
                          </div>
                          <div className="truncate text-xs text-[#71717A]">
                            {t.artist}
                          </div>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-medium text-[#A1A1AA]">
                        {t.plays.toLocaleString()} plays
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.artists.length === 0 && results.tracks.length === 0 && (
                <div className="py-10 text-center text-sm text-[#71717A]">
                  No artists or tracks match &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
