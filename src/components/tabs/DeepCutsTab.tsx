"use client";

import { GitMerge, Globe2, Layers, Library, SkipForward } from "lucide-react";
import type {
  AttentionSpanData,
  DeepCutsSlice,
  WrappedYearData,
} from "@/types/deepCuts";
import type { SelectedEntity } from "@/types/summary";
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
  mergeDuplicates: boolean;
  onToggleMergeDuplicates: () => void;
  onSelectEntity: (entity: SelectedEntity) => void;
}

const SECTION_LINKS = [
  { id: "dc-sessions", label: "Sessions & Flow", icon: Layers },
  { id: "dc-travel", label: "Travel & Silence", icon: Globe2 },
  { id: "dc-discovery", label: "Album & Discovery", icon: Library },
  { id: "dc-skips", label: "Skips & Year-End", icon: SkipForward },
];

export function DeepCutsTab({
  deepCuts,
  attentionSpan,
  wrappedBlindSpot,
  years,
  selectedYear,
  mergeDuplicates,
  onToggleMergeDuplicates,
  onSelectEntity,
}: DeepCutsTabProps) {
  const scopeLabel = selectedYear === "all" ? "All Time" : selectedYear;

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-10">
      {/* Section Anchor Pills & Global Merge Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111114] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SECTION_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollTo(link.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#16161A] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-[#22E58B]/35 hover:text-[#FAFAFA]"
              >
                <Icon className="h-3.5 w-3.5 text-[#22E58B]" />
                {link.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleMergeDuplicates}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            mergeDuplicates
              ? "border-[#22E58B]/40 bg-[#22E58B]/12 text-[#22E58B]"
              : "border-white/[0.08] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          <GitMerge className="h-3.5 w-3.5" />
          Merge releases: {mergeDuplicates ? "ON" : "OFF"}
        </button>
      </div>

      <SessionsFlowSection
        deepCuts={deepCuts}
        mergeDuplicates={mergeDuplicates}
        onSelectEntity={onSelectEntity}
      />

      <TravelSilenceSection
        deepCuts={deepCuts}
        scopeLabel={scopeLabel}
        onSelectEntity={onSelectEntity}
      />

      <AlbumDiscoverySection
        deepCuts={deepCuts}
        selectedYear={selectedYear}
        mergeDuplicates={mergeDuplicates}
        onSelectEntity={onSelectEntity}
      />

      <SkipsReleasesSection
        deepCuts={deepCuts}
        attentionSpan={attentionSpan}
        wrappedBlindSpot={wrappedBlindSpot}
        years={years}
        selectedYear={selectedYear}
        mergeDuplicates={mergeDuplicates}
        onToggleMergeDuplicates={onToggleMergeDuplicates}
        onSelectEntity={onSelectEntity}
      />
    </div>
  );
}
