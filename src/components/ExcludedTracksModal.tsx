"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Ban,
  Check,
  ChevronDown,
  Disc3,
  Download,
  Loader2,
  Mic2,
  RotateCcw,
  Search,
  UploadCloud,
  X,
} from "lucide-react";
import type { EntityIndex, ExcludedTrackEntry } from "@/types/summary";
import { formatDurationCompact } from "@/lib/format";
import { Artwork } from "@/components/ui/Artwork";

interface ExcludedTracksModalProps {
  open: boolean;
  onClose: () => void;
  entityIndex: EntityIndex;
  excludedTracks: ExcludedTrackEntry[];
  excludedArtists: string[];
  hasStoredFiles: boolean;
  isDemo: boolean;
  isUpdating: boolean;
  isExporting: boolean;
  error: string | null;
  onApplyExclusions: (
    nextTracks: ExcludedTrackEntry[],
    nextArtists: string[]
  ) => Promise<boolean>;
  onExportCleanedZip: () => void;
  onQuickReupload: (files: File[]) => void;
}

export function ExcludedTracksModal({
  open,
  onClose,
  entityIndex,
  excludedTracks,
  excludedArtists,
  hasStoredFiles,
  isDemo,
  isUpdating,
  isExporting,
  error,
  onApplyExclusions,
  onExportCleanedZip,
  onQuickReupload,
}: ExcludedTracksModalProps) {
  const [query, setQuery] = useState("");
  const [searchKind, setSearchKind] = useState<"songs" | "artists">("songs");
  const [removedExpanded, setRemovedExpanded] = useState(false);

  // Local draft selections so multiple songs/artists can be queued before clicking Apply
  const [draftTracks, setDraftTracks] =
    useState<ExcludedTrackEntry[]>(excludedTracks);
  const [draftArtists, setDraftArtists] = useState<string[]>(excludedArtists);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canModify = hasStoredFiles || isDemo;

  // Reset draft whenever modal opens or committed exclusions change while closed
  useEffect(() => {
    if (open) {
      setDraftTracks(excludedTracks);
      setDraftArtists(excludedArtists);
      setQuery("");
      setRemovedExpanded(false);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, excludedTracks, excludedArtists]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const totalDraftRemoved = draftTracks.length + draftArtists.length;

  const hasPendingChanges = useMemo(() => {
    if (
      draftTracks.length !== excludedTracks.length ||
      draftArtists.length !== excludedArtists.length
    ) {
      return true;
    }
    const origTrackKeys = new Set(excludedTracks.map((t) => t.key));
    if (draftTracks.some((t) => !origTrackKeys.has(t.key))) return true;
    const origArtists = new Set(
      excludedArtists.map((a) => a.trim().toLowerCase())
    );
    if (draftArtists.some((a) => !origArtists.has(a.trim().toLowerCase()))) {
      return true;
    }
    return false;
  }, [draftTracks, draftArtists, excludedTracks, excludedArtists]);

  const draftPendingDelta = useMemo(() => {
    const origTrackKeys = new Set(excludedTracks.map((t) => t.key));
    const draftTrackKeys = new Set(draftTracks.map((t) => t.key));
    const origArtists = new Set(
      excludedArtists.map((a) => a.trim().toLowerCase())
    );
    const draftArtistSet = new Set(
      draftArtists.map((a) => a.trim().toLowerCase())
    );

    let added = 0;
    let restored = 0;
    for (const k of draftTrackKeys) if (!origTrackKeys.has(k)) added += 1;
    for (const k of origTrackKeys) if (!draftTrackKeys.has(k)) restored += 1;
    for (const a of draftArtistSet) if (!origArtists.has(a)) added += 1;
    for (const a of origArtists) if (!draftArtistSet.has(a)) restored += 1;
    return { added, restored, total: added + restored };
  }, [draftTracks, draftArtists, excludedTracks, excludedArtists]);

  const excludedKeySet = useMemo(
    () => new Set(draftTracks.map((t) => t.key)),
    [draftTracks]
  );

  const excludedPairSet = useMemo(
    () =>
      new Set(
        draftTracks.map(
          (t) =>
            `${t.artist.trim().toLowerCase()}::${t.name.trim().toLowerCase()}`
        )
      ),
    [draftTracks]
  );

  const excludedArtistSet = useMemo(
    () => new Set(draftArtists.map((a) => a.trim().toLowerCase())),
    [draftArtists]
  );

  const trackResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(entityIndex.tracks)
      .filter((t) => {
        if (excludedArtistSet.has(t.artist.trim().toLowerCase())) return false;
        if (excludedKeySet.has(t.key)) return false;
        const pair = `${t.artist.trim().toLowerCase()}::${t.name.trim().toLowerCase()}`;
        return !excludedPairSet.has(pair);
      })
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      )
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, q ? 20 : 10);
  }, [
    entityIndex.tracks,
    excludedArtistSet,
    excludedKeySet,
    excludedPairSet,
    query,
  ]);

  const artistResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(entityIndex.artists)
      .filter((a) => !excludedArtistSet.has(a.name.trim().toLowerCase()))
      .filter((a) => !q || a.name.toLowerCase().includes(q))
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, q ? 20 : 10);
  }, [entityIndex.artists, excludedArtistSet, query]);

  const handleStageTrack = (track: ExcludedTrackEntry) => {
    setDraftTracks((prev) =>
      prev.some((t) => t.key === track.key) ? prev : [...prev, track]
    );
  };

  const handleUnstageTrack = (trackKey: string) => {
    setDraftTracks((prev) => prev.filter((t) => t.key !== trackKey));
  };

  const handleStageArtist = (artistName: string) => {
    setDraftArtists((prev) =>
      prev.some((a) => a.trim().toLowerCase() === artistName.trim().toLowerCase())
        ? prev
        : [...prev, artistName]
    );
  };

  const handleUnstageArtist = (artistName: string) => {
    setDraftArtists((prev) =>
      prev.filter(
        (a) => a.trim().toLowerCase() !== artistName.trim().toLowerCase()
      )
    );
  };

  const handleDiscard = () => {
    setDraftTracks(excludedTracks);
    setDraftArtists(excludedArtists);
  };

  const handleApply = async () => {
    const ok = await onApplyExclusions(draftTracks, draftArtists);
    if (ok) {
      onClose();
    }
  };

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
            className="fixed left-1/2 top-[8vh] z-50 flex max-h-[84vh] w-[min(92vw,600px)] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111114] shadow-2xl shadow-black/80"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Ban className="h-4 w-4 text-[#FF6B6B]" />
                  <h2 className="text-sm font-bold text-[#FAFAFA]">
                    Exclude Songs &amp; Artists
                  </h2>
                  {isUpdating && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#22E58B]/12 px-2 py-0.5 text-[10px] font-medium text-[#22E58B]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Recalculating JSON…
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  Queue as many removals or restores as you like, then click{" "}
                  <span className="font-medium text-[#FAFAFA]">
                    Apply Changes
                  </span>{" "}
                  to recalculate once.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#71717A] transition-colors hover:bg-white/[0.08] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* One-time re-import notice if older cached summary has no stored JSON files */}
            {!canModify && (
              <div className="mx-5 mt-4 flex flex-col gap-3 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#F5A623]">
                    One-time re-import needed
                  </div>
                  <p className="leading-relaxed text-[#E4E4E7]">
                    Your current archive was loaded before JSON-level exclusion
                    was added. Re-select your Spotify{" "}
                    <code className="text-[#F5A623]">.zip</code> or{" "}
                    <code className="text-[#F5A623]">.json</code> files once to
                    enable removing songs/artists &amp; exporting cleaned JSON.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".zip,.json"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      onClose();
                      onQuickReupload(files);
                    }
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F5A623] px-3.5 py-2 text-xs font-bold text-[#09090B] transition-opacity hover:opacity-90"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  Re-import .zip / .json
                </button>
              </div>
            )}

            {/* Error notice */}
            {error && (
              <div className="mx-5 mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 px-3.5 py-2.5 text-xs text-[#FF9E9E]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B6B]" />
                <span>{error}</span>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Collapsible Removed Dropdown */}
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#16161A]">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setRemovedExpanded((v) => !v)}
                    className="flex flex-1 items-center gap-2 text-left text-xs font-semibold text-[#FAFAFA] transition-colors hover:text-[#22E58B]"
                  >
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
                        removedExpanded ? "rotate-180 text-[#22E58B]" : ""
                      }`}
                    />
                    <span className="uppercase tracking-wider text-[#A1A1AA]">
                      Removed
                    </span>
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        totalDraftRemoved > 0
                          ? "bg-[#FF6B6B]/15 text-[#FF6B6B]"
                          : "bg-white/[0.08] text-[#71717A]"
                      }`}
                    >
                      {totalDraftRemoved}
                    </span>
                    {draftPendingDelta.total > 0 && (
                      <span className="rounded-full bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F5A623]">
                        {draftPendingDelta.added > 0
                          ? `+${draftPendingDelta.added} queued`
                          : ""}
                        {draftPendingDelta.added > 0 &&
                        draftPendingDelta.restored > 0
                          ? " · "
                          : ""}
                        {draftPendingDelta.restored > 0
                          ? `${draftPendingDelta.restored} restored`
                          : ""}
                      </span>
                    )}
                  </button>

                  {totalDraftRemoved > 0 && canModify && (
                    <div className="flex items-center gap-1.5">
                      {!hasPendingChanges && (
                        <button
                          type="button"
                          disabled={isUpdating || isExporting}
                          onClick={onExportCleanedZip}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#22E58B]/30 bg-[#22E58B]/10 px-2 py-1 text-[11px] font-semibold text-[#22E58B] transition-colors hover:bg-[#22E58B]/20 disabled:opacity-50"
                        >
                          {isExporting ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Download className="h-3 w-3" />
                          )}
                          Cleaned .zip
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => {
                          setDraftTracks([]);
                          setDraftArtists([]);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-[#FAFAFA] disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore all
                      </button>
                    </div>
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {removedExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-white/[0.06]"
                    >
                      {totalDraftRemoved === 0 ? (
                        <div className="px-4 py-4 text-center text-xs text-[#71717A]">
                          Nothing removed yet. Search below to queue songs or
                          artists.
                        </div>
                      ) : (
                        <div className="max-h-52 space-y-1.5 overflow-y-auto p-3">
                          {draftArtists.map((artistName) => (
                            <div
                              key={`artist-${artistName}`}
                              className="flex items-center justify-between gap-3 rounded-xl border border-[#FF6B6B]/20 bg-[#FF6B6B]/[0.06] px-3 py-2"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <Artwork
                                  variant="artist"
                                  size="xs"
                                  name={artistName}
                                  artist={artistName}
                                />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-medium text-[#FAFAFA] line-through decoration-white/30">
                                    {artistName}
                                  </div>
                                  <div className="text-[10px] text-[#FF9E9E]">
                                    Entire Artist
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isUpdating || !canModify}
                                onClick={() => handleUnstageArtist(artistName)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.12] bg-[#111114] px-2 py-1 text-[11px] font-medium text-[#FAFAFA] transition-colors hover:border-[#22E58B]/40 hover:text-[#22E58B] disabled:opacity-50"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Restore
                              </button>
                            </div>
                          ))}
                          {draftTracks.map((t) => (
                            <div
                              key={t.key}
                              className="flex items-center justify-between gap-3 rounded-xl border border-[#FF6B6B]/15 bg-[#FF6B6B]/[0.04] px-3 py-2"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <Artwork
                                  variant="track"
                                  size="xs"
                                  name={t.name}
                                  artist={t.artist}
                                  uri={t.key}
                                />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-medium text-[#FAFAFA] line-through decoration-white/30">
                                    {t.name}
                                  </div>
                                  <div className="truncate text-[10px] text-[#71717A]">
                                    {t.artist}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isUpdating || !canModify}
                                onClick={() => handleUnstageTrack(t.key)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.12] bg-[#111114] px-2 py-1 text-[11px] font-medium text-[#FAFAFA] transition-colors hover:border-[#22E58B]/40 hover:text-[#22E58B] disabled:opacity-50"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Restore
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Search & Remove */}
              <div className={!canModify ? "pointer-events-none opacity-50" : ""}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    Search to Remove
                  </span>
                  <div className="flex rounded-lg border border-white/[0.08] bg-[#16161A] p-0.5">
                    {(["songs", "artists"] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setSearchKind(kind)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                          searchKind === kind
                            ? "bg-[#22E58B] text-[#09090B]"
                            : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {kind === "songs" ? (
                          <Disc3 className="h-3 w-3" />
                        ) : (
                          <Mic2 className="h-3 w-3" />
                        )}
                        {kind}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#16161A] px-3.5 py-2.5">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    disabled={!canModify}
                    placeholder={
                      searchKind === "songs"
                        ? "Search tracks or artists to remove…"
                        : "Search artists to remove completely…"
                    }
                    className="w-full bg-transparent text-sm text-[#FAFAFA] placeholder-[#71717A] outline-none"
                  />
                </div>

                {searchKind === "songs" ? (
                  <div className="space-y-1.5">
                    {trackResults.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#71717A]">
                        No matching tracks available to remove.
                      </div>
                    ) : (
                      trackResults.map((t) => (
                        <div
                          key={t.key}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5"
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
                                {t.artist} · {formatDurationCompact(t.totalMs)} ·{" "}
                                {t.plays.toLocaleString()} plays
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isUpdating || !canModify}
                            onClick={() =>
                              handleStageTrack({
                                key: t.key,
                                name: t.name,
                                artist: t.artist,
                              })
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FF6B6B]/25 bg-[#FF6B6B]/10 px-2.5 py-1.5 text-xs font-medium text-[#FF6B6B] transition-colors hover:bg-[#FF6B6B]/20 disabled:opacity-50"
                          >
                            <Ban className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {artistResults.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#71717A]">
                        No matching artists available to remove.
                      </div>
                    ) : (
                      artistResults.map((a) => (
                        <div
                          key={a.name}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5"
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
                              <div className="truncate text-xs text-[#71717A]">
                                {a.uniqueTracksMerged} tracks ·{" "}
                                {formatDurationCompact(a.totalMs)} ·{" "}
                                {a.plays.toLocaleString()} plays
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isUpdating || !canModify}
                            onClick={() => handleStageArtist(a.name)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FF6B6B]/25 bg-[#FF6B6B]/10 px-2.5 py-1.5 text-xs font-medium text-[#FF6B6B] transition-colors hover:bg-[#FF6B6B]/20 disabled:opacity-50"
                          >
                            <Ban className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Batch Apply Footer */}
            {canModify && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0E0E11] px-5 py-3.5">
                <div className="text-xs text-[#A1A1AA]">
                  {hasPendingChanges ? (
                    <span className="tabular-nums text-[#F5A623]">
                      {draftPendingDelta.total} pending{" "}
                      {draftPendingDelta.total === 1 ? "change" : "changes"} —
                      not applied yet
                    </span>
                  ) : (
                    <span>All changes applied</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {hasPendingChanges && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={handleDiscard}
                      className="rounded-xl border border-white/[0.1] bg-[#16161A] px-3.5 py-2 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA] disabled:opacity-50"
                    >
                      Discard
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isUpdating || !hasPendingChanges}
                    onClick={() => void handleApply()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#22E58B] px-4 py-2 text-xs font-bold text-[#09090B] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isUpdating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Applying…
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Apply Changes
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
