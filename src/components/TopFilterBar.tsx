"use client";

import { motion } from "motion/react";
import {
  Activity,
  Ban,
  BarChart3,
  Clock,
  Compass,
  Flame,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { ActiveTab, PlayMode } from "@/types/summary";
import { InfoTooltip } from "@/components/ui/InfoTooltip";

interface TopFilterBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  years: string[];
  selectedYear: string; // "all" or YYYY
  onYearChange: (year: string) => void;
  playMode: PlayMode;
  onPlayModeChange: (mode: PlayMode) => void;
  onOpenSearch: () => void;
  onOpenExcluded: () => void;
  excludedCount: number;
  onUploadNew: () => void;
  onClearData: () => void;
  isDemo: boolean;
  sourceName: string;
}

const TABS: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "obsessions", label: "Obsessions", icon: Flame },
  { id: "habits", label: "Habits", icon: Activity },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "deep-cuts", label: "Deep Cuts", icon: Compass },
  { id: "ai-studio", label: "AI Studio", icon: Sparkles },
];

export function TopFilterBar({
  activeTab,
  onTabChange,
  years,
  selectedYear,
  onYearChange,
  playMode,
  onPlayModeChange,
  onOpenSearch,
  onOpenExcluded,
  excludedCount,
  onUploadNew,
  onClearData,
  isDemo,
  sourceName,
}: TopFilterBarProps) {
  const yearOptions = ["all", ...years];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Top Row: Brand, Nav Tabs, Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#22E58B]/15 text-[#22E58B]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden
              >
                <rect x="1.5" y="6" width="2.2" height="4" rx="1.1" fill="currentColor" />
                <rect x="5" y="3" width="2.2" height="10" rx="1.1" fill="currentColor" />
                <rect x="8.5" y="5" width="2.2" height="6" rx="1.1" fill="currentColor" />
                <rect x="12" y="2" width="2.2" height="12" rx="1.1" fill="currentColor" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-[#FAFAFA]">
                  Wavelength
                </span>
                {isDemo && (
                  <span className="rounded-full border border-[#F5A623]/30 bg-[#F5A623]/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5A623]">
                    Demo
                  </span>
                )}
              </div>
              <div className="max-w-[160px] truncate text-[10px] text-[#71717A]">
                {sourceName}
              </div>
            </div>
          </div>

          {/* Nav Tabs with shared-element layoutId */}
          <nav className="flex items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#111114] p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#22E58B]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-1.5 text-xs text-[#A1A1AA] transition-colors hover:border-white/[0.18] hover:text-[#FAFAFA]"
              title="Search artists or tracks (Cmd/Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-white/[0.12] bg-white/[0.04] px-1 py-0.5 font-mono text-[10px] text-[#71717A] md:inline">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={onOpenExcluded}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                excludedCount > 0
                  ? "border-[#FF6B6B]/35 bg-[#FF6B6B]/10 text-[#FF6B6B] hover:bg-[#FF6B6B]/15"
                  : "border-white/[0.08] bg-[#111114] text-[#A1A1AA] hover:border-white/[0.18] hover:text-[#FAFAFA]"
              }`}
              title="Exclude or restore songs from your data"
            >
              <Ban className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exclude</span>
              {excludedCount > 0 && (
                <span className="tabular-nums rounded-full bg-[#FF6B6B] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#09090B]">
                  {excludedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onUploadNew}
              title="Upload new Spotify export"
              className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111114] px-2.5 py-1.5 text-xs text-[#A1A1AA] transition-colors hover:border-white/[0.18] hover:text-[#FAFAFA]"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Upload</span>
            </button>
            <button
              type="button"
              onClick={onClearData}
              title="Clear Saved Data from IndexedDB"
              className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111114] px-2.5 py-1.5 text-xs text-[#A1A1AA] transition-colors hover:border-[#FF6B6B]/40 hover:text-[#FF6B6B]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Clear Saved Data</span>
            </button>
          </div>
        </div>

        {/* Filter Row: Year Pills & Play Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.06] py-2.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {yearOptions.map((year) => {
              const isSelected = selectedYear === year;
              const label = year === "all" ? "All Time" : year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => onYearChange(year)}
                  className={`relative shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? "text-[#22E58B]"
                      : "text-[#71717A] hover:text-[#FAFAFA]"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="year-filter-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 36 }}
                      className="absolute inset-0 rounded-lg border border-[#22E58B]/30 bg-[#22E58B]/12"
                    />
                  )}
                  <span className="tabular-nums relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <InfoTooltip
              title="30s+ Plays vs. All Rows"
              text="30s+ Plays only counts songs played for at least 30 seconds (like Spotify's stream rule). All Rows includes quick skips under 30 seconds."
            />
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111114] p-0.5">
              {(
                [
                  { id: "valid30s", label: "30s+ Plays" },
                  { id: "allRows", label: "All Rows" },
                ] as const
              ).map((mode) => {
                const active = playMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onPlayModeChange(mode.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-white/[0.12] text-[#FAFAFA]"
                        : "text-[#71717A] hover:text-[#A1A1AA]"
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
