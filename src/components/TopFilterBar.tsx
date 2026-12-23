"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Ban,
  BarChart3,
  Calendar,
  Compass,
  Film,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { ActiveTab, PlayMode, ViewMode } from "@/types/summary";
import { InfoTooltip } from "@/components/ui/InfoTooltip";

interface TopFilterBarProps {
  activeTab: ActiveTab;
  lastExploreTab: "obsessions" | "habits" | "timeline" | "deep-cuts";
  onTabChange: (tab: ActiveTab) => void;
  years: string[];
  selectedYear: string; // "all" or YYYY
  onYearChange: (year: string) => void;
  playMode: PlayMode;
  onPlayModeChange: (mode: PlayMode) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenHighlightReel: () => void;
  onOpenSearch: () => void;
  onOpenExcluded: () => void;
  excludedCount: number;
  onUploadNew: () => void;
  onClearData: () => void;
  isDemo: boolean;
  sourceName: string;
}

const EXPLORE_TABS = new Set<ActiveTab>([
  "obsessions",
  "habits",
  "timeline",
  "deep-cuts",
]);

export function TopFilterBar({
  activeTab,
  lastExploreTab,
  onTabChange,
  years,
  selectedYear,
  onYearChange,
  playMode,
  onPlayModeChange,
  viewMode,
  onViewModeChange,
  onOpenHighlightReel,
  onOpenSearch,
  onOpenExcluded,
  excludedCount,
  onUploadNew,
  onClearData,
  isDemo,
  sourceName,
}: TopFilterBarProps) {
  const yearOptions = ["all", ...years];
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [settingsOpen]);

  const navItems: Array<{
    id: "overview" | "explore" | "ai-studio";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
    targetTab: ActiveTab;
  }> = [
    {
      id: "overview",
      label: "Overview",
      icon: BarChart3,
      isActive: activeTab === "overview",
      targetTab: "overview",
    },
    {
      id: "explore",
      label: "Explore",
      icon: Compass,
      isActive: EXPLORE_TABS.has(activeTab),
      targetTab: lastExploreTab,
    },
    {
      id: "ai-studio",
      label: "AI Studio",
      icon: Sparkles,
      isActive: activeTab === "ai-studio",
      targetTab: "ai-studio",
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Top Row: Brand, 3 Nav Tabs, View Mode + Search + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/wavelength-logo.png"
              alt="Wavelength"
              className="h-8 w-8 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(34,229,139,0.28)]"
            />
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

          {/* 3 Top-Level Nav Tabs */}
          <nav className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#111114] p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.targetTab)}
                  className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    item.isActive
                      ? "text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {item.isActive && (
                    <motion.span
                      layoutId="nav-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#22E58B]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Highlight Reel, Simple/Deep toggle, Search, Settings Popover */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHighlightReel}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#22E58B]/40 bg-[#22E58B]/12 px-3 py-1.5 text-xs font-semibold text-[#22E58B] transition-colors hover:bg-[#22E58B]/20"
              title="Open Highlight Reel video studio"
            >
              <Film className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Highlight Reel</span>
            </button>

            {/* Simple / Deep Mode Toggle */}
            <div
              className="flex items-center rounded-full border border-white/[0.08] bg-[#111114] p-0.5"
              role="group"
              aria-label="Detail level"
            >
              {(["simple", "deep"] as const).map((mode) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onViewModeChange(mode)}
                    className={`relative rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                      active
                        ? "text-[#FAFAFA]"
                        : "text-[#71717A] hover:text-[#A1A1AA]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="view-mode-pill"
                        transition={{ type: "spring", stiffness: 450, damping: 35 }}
                        className="absolute inset-0 rounded-full bg-white/[0.12]"
                      />
                    )}
                    <span className="relative z-10">{mode}</span>
                  </button>
                );
              })}
            </div>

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

            {/* Controls / Settings Popover */}
            <div ref={settingsRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                className={`relative flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                  settingsOpen
                    ? "border-[#22E58B]/40 bg-[#22E58B]/10 text-[#FAFAFA]"
                    : "border-white/[0.08] bg-[#111114] text-[#A1A1AA] hover:border-white/[0.18] hover:text-[#FAFAFA]"
                }`}
                title="Data controls & settings"
                aria-expanded={settingsOpen}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {excludedCount > 0 && (
                  <span className="tabular-nums rounded-full bg-[#FF6B6B] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#09090B]">
                    {excludedCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {settingsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-white/[0.12] bg-[#16161A] p-3 shadow-2xl shadow-black/80"
                  >
                    {/* Play Mode Switch */}
                    <div className="mb-3 border-b border-white/[0.07] pb-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                        <span>Play Filter</span>
                        <InfoTooltip
                          title="30s+ Plays vs. All Rows"
                          text="30s+ Plays only counts songs played for at least 30 seconds. All Rows includes quick skips under 30 seconds."
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#111114] p-0.5">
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
                              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                                active
                                  ? "bg-[#22E58B] text-[#09090B]"
                                  : "text-[#71717A] hover:text-[#FAFAFA]"
                              }`}
                            >
                              {mode.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Menu Actions */}
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          onOpenExcluded();
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/[0.06]"
                      >
                        <span className="flex items-center gap-2">
                          <Ban className="h-3.5 w-3.5 text-[#FF6B6B]" />
                          Excluded Songs &amp; Artists
                        </span>
                        {excludedCount > 0 && (
                          <span className="tabular-nums rounded-full bg-[#FF6B6B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF6B6B]">
                            {excludedCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          onUploadNew();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/[0.06]"
                      >
                        <UploadCloud className="h-3.5 w-3.5 text-[#22E58B]" />
                        Upload New Export
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          onClearData();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#FF9E9E] transition-colors hover:bg-[#FF6B6B]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#FF6B6B]" />
                        Clear Saved Data
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Filter Row: Prominent Period Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.08] py-2.5">
          <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              <Calendar className="h-3.5 w-3.5 text-[#22E58B]" />
              Period
            </span>
            <div
              role="group"
              aria-label="Time period filter"
              className="flex items-center gap-1 rounded-xl border border-white/[0.1] bg-[#111114] p-1"
            >
              {yearOptions.map((year) => {
                const isSelected = selectedYear === year;
                const label = year === "all" ? "All Time" : year;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => onYearChange(year)}
                    className={`relative shrink-0 rounded-lg px-3 py-1 text-xs transition-colors ${
                      isSelected
                        ? "font-bold text-[#09090B]"
                        : "font-medium text-[#A1A1AA] hover:bg-white/[0.05] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="year-filter-pill"
                        transition={{ type: "spring", stiffness: 450, damping: 36 }}
                        className="absolute inset-0 rounded-lg bg-[#22E58B] shadow-[0_0_14px_rgba(34,229,139,0.28)]"
                      />
                    )}
                    <span className="tabular-nums relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedYear !== "all" ? (
            <button
              type="button"
              onClick={() => onYearChange("all")}
              className="hidden shrink-0 items-center gap-1.5 rounded-full border border-[#22E58B]/30 bg-[#22E58B]/10 px-2.5 py-1 text-[11px] font-medium text-[#22E58B] transition-colors hover:bg-[#22E58B]/20 sm:inline-flex"
            >
              Filtered: {selectedYear} · Reset
            </button>
          ) : (
            <span className="hidden text-[11px] text-[#71717A] sm:inline">
              Showing full history
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
