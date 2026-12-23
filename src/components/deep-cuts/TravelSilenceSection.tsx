"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Disc3,
  Globe2,
  MapPin,
  PauseCircle,
  Play,
} from "lucide-react";
import type { DeepCutsSlice } from "@/types/deepCuts";
import type { SelectedEntity } from "@/types/summary";
import { RevealSection } from "@/components/ui/RevealSection";
import { Artwork } from "@/components/ui/Artwork";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { computeTripsForHomeCountry } from "@/lib/deepCutsAggregator";
import {
  formatDateShort,
  formatDateTimeShort,
  formatDurationCompact,
} from "@/lib/format";

const HOME_COUNTRY_STORAGE_KEY = "wavelength-home-country";

interface TravelSilenceSectionProps {
  deepCuts: DeepCutsSlice;
  scopeLabel: string;
  part?: "all" | "travel" | "silence";
  onSelectEntity: (entity: SelectedEntity) => void;
}

export function TravelSilenceSection({
  deepCuts,
  scopeLabel,
  part = "all",
  onSelectEntity,
}: TravelSilenceSectionProps) {
  const { travelEras, longestSilence } = deepCuts;
  const [hideBlips, setHideBlips] = useState(true);
  const [showRunnerUps, setShowRunnerUps] = useState(false);
  const [manualHomeCode, setManualHomeCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(HOME_COUNTRY_STORAGE_KEY);
      if (saved) setManualHomeCode(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const availableCountries = travelEras.availableCountries ?? [];
  const activeHomeCode = useMemo(() => {
    if (
      manualHomeCode &&
      availableCountries.some((c) => c.code === manualHomeCode)
    ) {
      return manualHomeCode;
    }
    return travelEras.homeCountryCode;
  }, [manualHomeCode, availableCountries, travelEras.homeCountryCode]);

  const activeHomeName = useMemo(() => {
    const match = availableCountries.find((c) => c.code === activeHomeCode);
    return match?.name ?? travelEras.homeCountryName ?? null;
  }, [availableCountries, activeHomeCode, travelEras.homeCountryName]);

  const computedTrips = useMemo(() => {
    if (travelEras.allCountrySpans && activeHomeCode) {
      return computeTripsForHomeCountry(
        travelEras.allCountrySpans,
        activeHomeCode
      );
    }
    return travelEras.trips;
  }, [travelEras.allCountrySpans, travelEras.trips, activeHomeCode]);

  const handleHomeCountryChange = (code: string) => {
    setManualHomeCode(code);
    try {
      window.localStorage.setItem(HOME_COUNTRY_STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
  };

  const visibleTrips = hideBlips
    ? computedTrips.filter((t) => !t.isBriefBlip)
    : computedTrips;
  const blipCount = computedTrips.filter((t) => t.isBriefBlip).length;

  const topGap = longestSilence.topGaps[0] ?? null;
  const runnerUps = longestSilence.topGaps.slice(1);

  const showTravel = part === "all" || part === "travel";
  const showSilence = part === "all" || part === "silence";

  return (
    <div id={showTravel ? "dc-travel" : "dc-silence"} className="scroll-mt-36 space-y-5">
      {part === "all" && (
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#F5A623]" />
          <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
            Travel &amp; Silence
          </h2>
          <span className="text-xs text-[#71717A]">{scopeLabel}</span>
        </div>
      )}

      {/* 5. Travel Era Cards */}
      {showTravel && (
      <RevealSection>
        <SpotlightCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-[#22E58B]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  Travel Era Cards
                  <InfoTooltip text="Stretches where Spotify logged plays from another country outside the one you spend the most listening time in." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  Trips away from your home country{" "}
                  {activeHomeName ? (
                    <span className="font-medium text-[#FAFAFA]">
                      {activeHomeName}
                    </span>
                  ) : (
                    "—"
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {availableCountries.length > 1 && (
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#16161A] px-2.5 py-1.5 text-xs text-[#A1A1AA]">
                  <span>Home:</span>
                  <select
                    value={activeHomeCode ?? ""}
                    onChange={(e) => handleHomeCountryChange(e.target.value)}
                    className="bg-transparent font-semibold text-[#FAFAFA] outline-none cursor-pointer"
                  >
                    {availableCountries.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        className="bg-[#16161A] text-[#FAFAFA]"
                      >
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {blipCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHideBlips((v) => !v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    hideBlips
                      ? "border-[#22E58B]/30 bg-[#22E58B]/10 text-[#22E58B]"
                      : "border-white/[0.1] bg-[#16161A] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {hideBlips
                    ? `Hiding ${blipCount} brief ${blipCount === 1 ? "blip" : "blips"}`
                    : `Showing ${blipCount} brief ${blipCount === 1 ? "blip" : "blips"}`}
                </button>
              )}
            </div>
          </div>

          {visibleTrips.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-[#16161A]/60 py-10 text-center">
              <MapPin className="mb-2 h-6 w-6 text-[#71717A] opacity-50" />
              <div className="text-xs font-medium text-[#A1A1AA]">
                {computedTrips.length === 0
                  ? `Only listened from ${
                      activeHomeName ?? "one country"
                    } in ${scopeLabel.toLowerCase()}.`
                  : "All detected country switches were brief blips (<2 days & <10 plays)."}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {visibleTrips.slice(0, 9).map((trip) => (
                <div
                  key={trip.id}
                  className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#16161A] p-4"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FAFAFA]">
                        <MapPin className="h-3.5 w-3.5 text-[#22E58B]" />
                        {trip.countryName}
                      </span>
                      {trip.isBriefBlip ? (
                        <span className="rounded-full bg-[#F5A623]/12 px-2 py-0.5 text-[10px] font-semibold text-[#F5A623]">
                          Brief Blip
                        </span>
                      ) : (
                        <span className="tabular-nums rounded-full bg-[#22E58B]/12 px-2 py-0.5 text-[10px] font-semibold text-[#22E58B]">
                          {trip.days} {trip.days === 1 ? "day" : "days"}
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums text-[11px] text-[#71717A]">
                      {formatDateShort(trip.startDate)}
                      {trip.endDate !== trip.startDate &&
                        ` → ${formatDateShort(trip.endDate)}`}
                    </div>
                    <div className="tabular-nums mt-1 text-xs font-medium text-[#A1A1AA]">
                      {formatDurationCompact(trip.totalMs)} ·{" "}
                      {trip.plays.toLocaleString()} plays
                    </div>
                  </div>

                  {trip.topTracks.length > 0 && (
                    <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-2.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                        Trip Soundtrack
                      </div>
                      {trip.topTracks.map((tr) => (
                        <button
                          key={tr.key}
                          type="button"
                          onClick={() =>
                            onSelectEntity({ kind: "track", key: tr.key })
                          }
                          className="flex w-full items-center justify-between gap-2 text-left text-[11px] transition-colors hover:text-[#22E58B]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Artwork
                              variant="track"
                              size="xs"
                              name={tr.name}
                              artist={tr.artist}
                              uri={tr.key}
                            />
                            <span className="truncate font-medium text-[#FAFAFA]">
                              {tr.name}
                            </span>
                          </div>
                          <span className="tabular-nums shrink-0 text-[#71717A]">
                            {tr.plays}×
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>
      )}

      {/* 6. Longest Silence & Comeback Track */}
      {showSilence && (
      <RevealSection delay={0.05}>
        <SpotlightCard accent="amber" className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PauseCircle className="h-4 w-4 text-[#F5A623]" />
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#FAFAFA]">
                  Longest Silence &amp; Comeback Track
                  <InfoTooltip text="Your longest stretch without playing any music, along with the very first song you played when you came back." />
                </h3>
                <p className="text-xs text-[#71717A]">
                  Widest gap between consecutive valid plays ({scopeLabel})
                </p>
              </div>
            </div>
          </div>

          {!topGap ? (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No multi-hour listening gaps recorded in this scope.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-5 rounded-2xl border border-[#F5A623]/25 bg-[#F5A623]/[0.05] p-5 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F5A623]">
                    Radio Silence Duration
                  </div>
                  <div className="tabular-nums text-4xl font-extrabold tracking-tight text-[#FAFAFA]">
                    {topGap.durationDays >= 1
                      ? `${topGap.durationDays.toFixed(1)} days`
                      : `${Math.round(topGap.durationHours)} hrs`}
                  </div>
                  <div className="tabular-nums text-xs text-[#A1A1AA]">
                    Paused {formatDateTimeShort(topGap.pauseIso)} → Returned{" "}
                    {formatDateTimeShort(topGap.returnIso)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectEntity({
                      kind: "track",
                      key: topGap.comebackTrack.key,
                    })
                  }
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.1] bg-[#16161A] px-4 py-3 text-left transition-colors hover:border-[#22E58B]/40 hover:bg-[#1C1C22]"
                >
                  <Artwork
                    variant="track"
                    size="lg"
                    name={topGap.comebackTrack.name}
                    artist={topGap.comebackTrack.artist}
                    uri={topGap.comebackTrack.key}
                    hoverZoom
                  />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#22E58B]">
                      <Play className="h-2.5 w-2.5 fill-current" /> Comeback Track
                    </div>
                    <div className="truncate text-sm font-bold text-[#FAFAFA]">
                      {topGap.comebackTrack.name}
                    </div>
                    <div className="truncate text-xs text-[#71717A]">
                      {topGap.comebackTrack.artist}
                    </div>
                  </div>
                </button>
              </div>

              {runnerUps.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowRunnerUps((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showRunnerUps ? "rotate-180" : ""
                      }`}
                    />
                    {showRunnerUps
                      ? "Hide runner-up gaps"
                      : `Show ${runnerUps.length} runner-up silence gaps`}
                  </button>

                  <AnimatePresence initial={false}>
                    {showRunnerUps && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-2.5 space-y-1.5 overflow-hidden"
                      >
                        {runnerUps.map((gap, idx) => (
                          <button
                            key={`${gap.pauseIso}-${idx}`}
                            type="button"
                            onClick={() =>
                              onSelectEntity({
                                kind: "track",
                                key: gap.comebackTrack.key,
                              })
                            }
                            className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-[#1C1C22]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Disc3 className="h-3.5 w-3.5 shrink-0 text-[#F5A623]" />
                              <span className="truncate font-semibold text-[#FAFAFA]">
                                {gap.comebackTrack.name}
                              </span>
                              <span className="truncate text-[#71717A]">
                                {gap.comebackTrack.artist}
                              </span>
                            </div>
                            <span className="tabular-nums shrink-0 text-[#A1A1AA]">
                              {gap.durationDays >= 1
                                ? `${gap.durationDays.toFixed(1)}d`
                                : `${Math.round(gap.durationHours)}h`}{" "}
                              · {formatDateShort(gap.returnIso)}
                            </span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </SpotlightCard>
      </RevealSection>
      )}
    </div>
  );
}
