"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Layers } from "lucide-react";
import type {
  AttentionSpanData,
  DeepCutsSlice,
  WrappedYearData,
} from "@/types/deepCuts";
import type { SelectedEntity, ViewMode } from "@/types/summary";
import { TakeawayBanner } from "@/components/ui/TakeawayBanner";
import { getDeepCutsHeadline } from "@/lib/headlines";
import { SessionsFlowSection } from "@/components/deep-cuts/SessionsFlowSection";
import { TravelSilenceSection } from "@/components/deep-cuts/TravelSilenceSection";
import { AlbumDiscoverySection } from "@/components/deep-cuts/AlbumDiscoverySection";
import { SkipsReleasesSection } from "@/components/deep-cuts/SkipsReleasesSection";

interface DeepCutsTabProps {
  deepCuts: DeepCutsSlice;
  attentionSpan: AttentionSpanData;
  wrappedBlindSpot: Record<string, WrappedYearData>;
  years: string[];
  selectedYear: string;
  viewMode: ViewMode;
  isRecomputing: boolean;
  onChangeSessionGap: (minutes: number) => Promise<boolean>;
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function DeepCutsTab({
  deepCuts,
  attentionSpan,
  wrappedBlindSpot,
  years,
  selectedYear,
  viewMode,
  isRecomputing,
  onChangeSessionGap,
  onSelectEntity,
}: DeepCutsTabProps) {
  const scopeLabel = selectedYear === "all" ? "All Time" : selectedYear;
  const [moreOpen, setMoreOpen] = useState(viewMode === "deep");

  useEffect(() => {
    setMoreOpen(viewMode === "deep");
  }, [viewMode]);

  return (
    <div className="space-y-8">
      <TakeawayBanner headline={getDeepCutsHeadline(deepCuts)} />

      {/* Top 4 Highlight Cards */}
      <TravelSilenceSection
        deepCuts={deepCuts}
        scopeLabel={scopeLabel}
        part="silence"
        onSelectEntity={onSelectEntity}
      />

      <SessionsFlowSection
        deepCuts={deepCuts}
        part="sessions"
        viewMode={viewMode}
        isRecomputing={isRecomputing}
        onChangeSessionGap={onChangeSessionGap}
        onSelectEntity={onSelectEntity}
      />

      <TravelSilenceSection
        deepCuts={deepCuts}
        scopeLabel={scopeLabel}
        part="travel"
        onSelectEntity={onSelectEntity}
      />

      <SkipsReleasesSection
        deepCuts={deepCuts}
        attentionSpan={attentionSpan}
        wrappedBlindSpot={wrappedBlindSpot}
        years={years}
        selectedYear={selectedYear}
        part="wrapped"
        viewMode={viewMode}
        onSelectEntity={onSelectEntity}
      />

      {/* Collapsible More Analytics Accordion */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114]">
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22E58B]/12 text-[#22E58B]">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#FAFAFA]">
                More Deep Cuts Analytics
                <span className="ml-2 rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold text-[#A1A1AA]">
                  9 modules
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-[#71717A]">
                Playback Pairs · Run It Back · On-Demand · Album Purist · Plays/Track · Discovery vs. Comfort · Weekly Variety · Skip Timing · Attention Span
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
              moreOpen ? "rotate-180 text-[#22E58B]" : ""
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {moreOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-white/[0.06]"
            >
              <div className="space-y-10 p-4 sm:p-6">
                <SessionsFlowSection
                  deepCuts={deepCuts}
                  part="flow"
                  viewMode={viewMode}
                  isRecomputing={isRecomputing}
                  onChangeSessionGap={onChangeSessionGap}
                  onSelectEntity={onSelectEntity}
                />

                <AlbumDiscoverySection
                  deepCuts={deepCuts}
                  selectedYear={selectedYear}
                  onSelectEntity={onSelectEntity}
                />

                <SkipsReleasesSection
                  deepCuts={deepCuts}
                  attentionSpan={attentionSpan}
                  wrappedBlindSpot={wrappedBlindSpot}
                  years={years}
                  selectedYear={selectedYear}
                  part="skips"
                  viewMode={viewMode}
                  onSelectEntity={onSelectEntity}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
