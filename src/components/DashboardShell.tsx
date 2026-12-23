"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Clock,
  Compass,
  Flame,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import type {
  ActiveTab,
  ExcludedTrackEntry,
  PlayMode,
  SelectedEntity,
  UserListeningSummaryV1,
  ViewMode,
} from "@/types/summary";
import type { AiLaunchRequest } from "@/lib/aiSchemas";
import { TopFilterBar } from "@/components/TopFilterBar";
import { EntityDetailDrawer } from "@/components/EntityDetailDrawer";
import { EntitySearchModal } from "@/components/EntitySearchModal";
import { ExcludedTracksModal } from "@/components/ExcludedTracksModal";
import { HighlightReelModal } from "@/components/HighlightReelModal";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { ObsessionsTab } from "@/components/tabs/ObsessionsTab";
import { HabitsTab } from "@/components/tabs/HabitsTab";
import { TimelineTab } from "@/components/tabs/TimelineTab";
import { DeepCutsTab } from "@/components/tabs/DeepCutsTab";
import { AiStudioTab } from "@/components/tabs/AiStudioTab";

interface DashboardShellProps {
  summary: UserListeningSummaryV1;
  hasStoredFiles: boolean;
  isRecomputing: boolean;
  isExportingZip: boolean;
  recomputeError: string | null;
  onClearRecomputeError: () => void;
  onExcludeTrack: (track: ExcludedTrackEntry) => Promise<boolean>;
  onRestoreTrack: (trackKey: string) => Promise<boolean>;
  onExcludeArtist: (artistName: string) => Promise<boolean>;
  onRestoreArtist: (artistName: string) => Promise<boolean>;
  onRestoreAllTracks: () => Promise<boolean>;
  onApplyExclusions: (
    nextTracks: ExcludedTrackEntry[],
    nextArtists: string[]
  ) => Promise<boolean>;
  onChangeSessionGap: (minutes: number) => Promise<boolean>;
  onExportCleanedZip: () => void;
  onQuickReupload: (files: File[]) => void;
  onUploadNew: () => void;
  onClearData: () => void;
}

type ExploreSubTab = "obsessions" | "habits" | "timeline" | "deep-cuts";

const EXPLORE_SUB_TABS: Array<{
  id: ExploreSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "obsessions", label: "Obsessions", icon: Flame },
  { id: "habits", label: "Habits", icon: Activity },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "deep-cuts", label: "Deep Cuts", icon: Compass },
];

const VIEW_MODE_STORAGE_KEY = "wavelength-view-mode";

export function DashboardShell({
  summary,
  hasStoredFiles,
  isRecomputing,
  isExportingZip,
  recomputeError,
  onClearRecomputeError,
  onExcludeTrack,
  onRestoreTrack,
  onExcludeArtist,
  onRestoreArtist,
  onRestoreAllTracks,
  onApplyExclusions,
  onChangeSessionGap,
  onExportCleanedZip,
  onQuickReupload,
  onUploadNew,
  onClearData,
}: DashboardShellProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [lastExploreTab, setLastExploreTab] =
    useState<ExploreSubTab>("obsessions");
  const [viewMode, setViewMode] = useState<ViewMode>("simple");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [playMode, setPlayMode] = useState<PlayMode>("valid30s");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === "simple" || saved === "deep") {
        setViewMode(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleTabChange = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    if (
      tab === "obsessions" ||
      tab === "habits" ||
      tab === "timeline" ||
      tab === "deep-cuts"
    ) {
      setLastExploreTab(tab);
    }
  }, []);

  const isExploreTab =
    activeTab === "obsessions" ||
    activeTab === "habits" ||
    activeTab === "timeline" ||
    activeTab === "deep-cuts";
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(
    null
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [excludedOpen, setExcludedOpen] = useState(false);
  const [reelOpen, setReelOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<
    | { kind: "track"; key: string; name: string }
    | { kind: "artist"; name: string }
    | null
  >(null);
  const [aiLaunchRequest, setAiLaunchRequest] = useState<AiLaunchRequest | null>(
    null
  );

  const excludedTracks = summary.excludedTracks ?? [];
  const excludedArtists = summary.excludedArtists ?? [];
  const excludedCount = excludedTracks.length + excludedArtists.length;

  // Keep selectedYear valid if excluding a song removed the last play of a year
  const effectiveYear =
    selectedYear !== "all" && !summary.slices[playMode][selectedYear]
      ? "all"
      : selectedYear;

  // Cmd+K / Ctrl+K shortcut for entity quick search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Auto-dismiss Undo toast
  useEffect(() => {
    if (!undoToast) return;
    const t = window.setTimeout(() => setUndoToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [undoToast]);

  const currentSlice =
    summary.slices[playMode][effectiveYear] ?? summary.slices[playMode].all;
  const currentEntityIndex = summary.entityIndex[playMode];

  const handleExclude = useCallback(
    async (track: ExcludedTrackEntry) => {
      if (!hasStoredFiles && !summary.isDemo) {
        setExcludedOpen(true);
        return;
      }
      const ok = await onExcludeTrack(track);
      if (ok) {
        setUndoToast({ kind: "track", key: track.key, name: track.name });
      }
    },
    [hasStoredFiles, onExcludeTrack, summary.isDemo]
  );

  const handleExcludeArtistLocal = useCallback(
    async (artistName: string) => {
      if (!hasStoredFiles && !summary.isDemo) {
        setExcludedOpen(true);
        return;
      }
      const ok = await onExcludeArtist(artistName);
      if (ok) {
        setUndoToast({ kind: "artist", name: artistName });
      }
    },
    [hasStoredFiles, onExcludeArtist, summary.isDemo]
  );

  const handleLaunchAi = useCallback((req: AiLaunchRequest) => {
    setAiLaunchRequest(req);
    setActiveTab("ai-studio");
  }, []);

  const handleLaunchHandled = useCallback(() => {
    setAiLaunchRequest(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#09090B] pb-16">
      <TopFilterBar
        activeTab={activeTab}
        lastExploreTab={lastExploreTab}
        onTabChange={handleTabChange}
        years={summary.years}
        selectedYear={effectiveYear}
        onYearChange={setSelectedYear}
        playMode={playMode}
        onPlayModeChange={setPlayMode}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        onOpenHighlightReel={() => setReelOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenExcluded={() => {
          onClearRecomputeError();
          setExcludedOpen(true);
        }}
        excludedCount={excludedCount}
        onUploadNew={onUploadNew}
        onClearData={onClearData}
        isDemo={summary.isDemo}
        sourceName={summary.sourceName}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {isExploreTab && (
          <div className="mb-5 flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111114] p-1 w-fit max-w-full">
            {EXPLORE_SUB_TABS.map((sub) => {
              const Icon = sub.icon;
              const active = activeTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleTabChange(sub.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "text-[#22E58B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="explore-subtab-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 35 }}
                      className="absolute inset-0 rounded-lg border border-[#22E58B]/30 bg-[#22E58B]/12"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{sub.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTab}-${effectiveYear}-${playMode}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === "overview" && (
              <OverviewTab
                slice={currentSlice}
                nonMusic={summary.nonMusic}
                selectedYear={effectiveYear}
                onSelectEntity={setSelectedEntity}
              />
            )}
            {activeTab === "obsessions" && (
              <ObsessionsTab
                slice={currentSlice}
                onSelectEntity={setSelectedEntity}
              />
            )}
            {activeTab === "habits" && (
              <HabitsTab
                slice={currentSlice}
                years={summary.years}
                selectedYear={effectiveYear}
                viewMode={viewMode}
                onSelectEntity={setSelectedEntity}
              />
            )}
            {activeTab === "timeline" && (
              <TimelineTab
                frames={summary.racingBarFrames[playMode]}
                lifeEras={summary.lifeEras[playMode]}
                monthlyTimeline={summary.slices[playMode].all.monthlyTimeline}
                onSelectEntity={setSelectedEntity}
              />
            )}
            {activeTab === "deep-cuts" && (
              <DeepCutsTab
                deepCuts={currentSlice.deepCuts}
                attentionSpan={summary.attentionSpan[playMode]}
                wrappedBlindSpot={summary.wrappedBlindSpot[playMode]}
                years={summary.years}
                selectedYear={effectiveYear}
                viewMode={viewMode}
                isRecomputing={isRecomputing}
                onChangeSessionGap={onChangeSessionGap}
                onSelectEntity={setSelectedEntity}
              />
            )}
            {activeTab === "ai-studio" && (
              <AiStudioTab
                summary={summary}
                entityIndex={currentEntityIndex}
                slice={currentSlice}
                years={summary.years}
                selectedYear={effectiveYear}
                playMode={playMode}
                isDemo={summary.isDemo}
                launchRequest={aiLaunchRequest}
                onLaunchHandled={handleLaunchHandled}
                onSelectEntity={setSelectedEntity}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <HighlightReelModal
        open={reelOpen}
        onClose={() => setReelOpen(false)}
        summary={summary}
        playMode={playMode}
        initialYear={effectiveYear}
      />

      <EntitySearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        entityIndex={currentEntityIndex}
        onSelect={setSelectedEntity}
      />

      <ExcludedTracksModal
        open={excludedOpen}
        onClose={() => setExcludedOpen(false)}
        entityIndex={currentEntityIndex}
        excludedTracks={excludedTracks}
        excludedArtists={excludedArtists}
        hasStoredFiles={hasStoredFiles}
        isDemo={summary.isDemo}
        isUpdating={isRecomputing}
        isExporting={isExportingZip}
        error={recomputeError}
        onApplyExclusions={onApplyExclusions}
        onExportCleanedZip={onExportCleanedZip}
        onQuickReupload={onQuickReupload}
      />

      <EntityDetailDrawer
        selected={selectedEntity}
        entityIndex={currentEntityIndex}
        slice={currentSlice}
        selectedYear={effectiveYear}
        onClose={() => setSelectedEntity(null)}
        onSelectEntity={setSelectedEntity}
        onLaunchAi={handleLaunchAi}
        onExcludeTrack={(track) => {
          void handleExclude(track);
        }}
        onExcludeArtist={(artistName) => {
          void handleExcludeArtistLocal(artistName);
        }}
      />

      {/* Recalculating / Undo toast */}
      <AnimatePresence>
        {(isRecomputing || undoToast || recomputeError) && !excludedOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-40 flex max-w-sm items-center gap-3 rounded-xl border border-white/[0.12] bg-[#16161A] px-4 py-3 text-xs shadow-2xl shadow-black/70"
          >
            {isRecomputing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#22E58B]" />
                <span className="text-[#FAFAFA]">Recalculating stats…</span>
              </>
            ) : recomputeError ? (
              <>
                <span className="text-[#FF9E9E]">{recomputeError}</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearRecomputeError();
                    setExcludedOpen(true);
                  }}
                  className="shrink-0 rounded-lg bg-[#F5A623]/15 px-2.5 py-1 font-semibold text-[#F5A623] hover:bg-[#F5A623]/25"
                >
                  Fix
                </button>
                <button
                  type="button"
                  onClick={onClearRecomputeError}
                  className="text-[#71717A] hover:text-[#FAFAFA]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </>
            ) : undoToast ? (
              <>
                <span className="truncate text-[#FAFAFA]">
                  Removed &ldquo;{undoToast.name}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (undoToast.kind === "track") {
                      void onRestoreTrack(undoToast.key);
                    } else {
                      void onRestoreArtist(undoToast.name);
                    }
                    setUndoToast(null);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#22E58B]/15 px-2.5 py-1 font-semibold text-[#22E58B] transition-colors hover:bg-[#22E58B]/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => setUndoToast(null)}
                  className="text-[#71717A] hover:text-[#FAFAFA]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
