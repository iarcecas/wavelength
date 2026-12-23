"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  ArrowRight,
  ChevronRight,
  Radar as RadarIcon,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type { DeepScanOutput } from "@/lib/aiSchemas";
import type { EntityIndex, SelectedEntity } from "@/types/summary";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RadialGauge } from "@/components/ui/RadialGauge";
import { Artwork } from "@/components/ui/Artwork";

interface DeepScanReportProps {
  data: DeepScanOutput;
  entityIndex: EntityIndex;
  onSelectEntity: (entity: SelectedEntity) => void;
}

interface ResolvedEntity {
  selected: SelectedEntity;
  variant: "artist" | "track";
  name: string;
  artist: string;
  uri: string | null;
}

function resolveEntity(
  kind: "artist" | "track" | "none",
  name: string,
  entityIndex: EntityIndex
): ResolvedEntity | null {
  if (kind === "none") return null;
  const q = name.trim().toLowerCase();
  if (!q) return null;

  if (kind === "artist") {
    const exact = entityIndex.artists[name];
    if (exact) {
      return {
        selected: { kind: "artist", key: exact.name },
        variant: "artist",
        name: exact.name,
        artist: exact.name,
        uri: null,
      };
    }
    const found = Object.values(entityIndex.artists).find(
      (a) => a.name.toLowerCase() === q
    );
    if (found) {
      return {
        selected: { kind: "artist", key: found.name },
        variant: "artist",
        name: found.name,
        artist: found.name,
        uri: null,
      };
    }
    return null;
  }

  const foundTrack =
    Object.values(entityIndex.tracks).find((t) => t.name.toLowerCase() === q) ??
    Object.values(entityIndex.tracks).find(
      (t) =>
        `${t.name} by ${t.artist}`.toLowerCase() === q ||
        t.name.toLowerCase().includes(q)
    );
  if (foundTrack) {
    return {
      selected: { kind: "track", key: foundTrack.key },
      variant: "track",
      name: foundTrack.name,
      artist: foundTrack.artist,
      uri: foundTrack.uri ?? foundTrack.key,
    };
  }
  return null;
}

const ACCENT_HEX: Record<"mint" | "amber" | "coral", string> = {
  mint: "#22E58B",
  amber: "#F5A623",
  coral: "#FF6B6B",
};

const ACCENT_BADGE: Record<"mint" | "amber" | "coral", string> = {
  mint: "border-[#22E58B]/30 bg-[#22E58B]/12 text-[#22E58B]",
  amber: "border-[#F5A623]/30 bg-[#F5A623]/12 text-[#F5A623]",
  coral: "border-[#FF6B6B]/30 bg-[#FF6B6B]/12 text-[#FF6B6B]",
};

export function DeepScanReport({
  data,
  entityIndex,
  onSelectEntity,
}: DeepScanReportProps) {
  const plotTwistEntity = useMemo(
    () =>
      resolveEntity(
        data.plotTwist.entityKind,
        data.plotTwist.entityName,
        entityIndex
      ),
    [data.plotTwist, entityIndex]
  );

  const radarData = data.fingerprint.map((pt) => ({
    axis: pt.axis,
    score: pt.score,
  }));

  return (
    <div className="space-y-6">
      {/* Hero Edition Header + 5-Axis Radar Fingerprint */}
      <SpotlightCard className="p-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22E58B]/30 bg-[#22E58B]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#22E58B]">
                <RadarIcon className="h-3.5 w-3.5" />
                {data.editionBadge}
              </span>
              <span className="rounded-full border border-white/[0.12] bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#FAFAFA]">
                {data.archetype}
              </span>
            </div>

            <h3 className="text-2xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-3xl">
              {data.headline}
            </h3>

            <p className="max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
              {data.archetypeTagline}
            </p>

            {/* Compact trait score pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {data.fingerprint.map((pt) => (
                <div
                  key={pt.axis}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#16161A] px-2.5 py-1 text-xs"
                >
                  <span className="text-[#A1A1AA]">{pt.axis}</span>
                  <span className="tabular-nums font-bold text-[#22E58B]">
                    {pt.score}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="h-60 w-full lg:col-span-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="74%">
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: "#A1A1AA", fontSize: 11, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as (typeof radarData)[number];
                    return (
                      <div className="rounded-xl border border-white/[0.14] bg-[#16161A] px-3 py-2 text-xs shadow-2xl shadow-black/80">
                        <div className="font-semibold text-[#FAFAFA]">
                          {p.axis}
                        </div>
                        <div className="tabular-nums mt-0.5 font-bold text-[#22E58B]">
                          {p.score} / 100
                        </div>
                      </div>
                    );
                  }}
                />
                <Radar
                  dataKey="score"
                  stroke="#22E58B"
                  strokeWidth={2}
                  fill="#22E58B"
                  fillOpacity={0.22}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </SpotlightCard>

      {/* Plot Twist Hero Banner */}
      <SpotlightCard
        accent="amber"
        className="p-5 sm:p-6"
        onClick={
          plotTwistEntity
            ? () => onSelectEntity(plotTwistEntity.selected)
            : undefined
        }
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            {plotTwistEntity && (
              <Artwork
                variant={plotTwistEntity.variant}
                size="lg"
                name={plotTwistEntity.name}
                artist={plotTwistEntity.artist}
                uri={plotTwistEntity.uri}
                eager
                hoverZoom
              />
            )}
            <div className="min-w-0 space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5A623]/35 bg-[#F5A623]/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F5A623]">
                <Zap className="h-3 w-3" />
                {data.plotTwist.badge}
              </div>
              <h4 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
                {data.plotTwist.title}
              </h4>
              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                {data.plotTwist.note}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#16161A] px-3.5 py-2.5 text-center">
              <div className="text-[10px] uppercase tracking-wider text-[#71717A]">
                {data.plotTwist.beforeLabel}
              </div>
              <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                {data.plotTwist.beforeValue}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#F5A623]" />
            <div className="rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/[0.08] px-3.5 py-2.5 text-center">
              <div className="text-[10px] uppercase tracking-wider text-[#F5A623]">
                {data.plotTwist.afterLabel}
              </div>
              <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                {data.plotTwist.afterValue}
              </div>
            </div>
            {plotTwistEntity && (
              <ChevronRight className="hidden h-4 w-4 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#F5A623] sm:block" />
            )}
          </div>
        </div>
      </SpotlightCard>

      {/* Anomaly Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.anomalies.map((card, idx) => {
          const resolved = resolveEntity(
            card.entityKind,
            card.entityName,
            entityIndex
          );
          const hex = ACCENT_HEX[card.accent];
          const clampedPct = Math.max(0, Math.min(100, card.percent));

          return (
            <motion.div
              key={`${card.title}-${idx}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full"
            >
              <SpotlightCard
                accent={card.accent}
                className="h-full p-5"
                onClick={
                  resolved
                    ? () => onSelectEntity(resolved.selected)
                    : undefined
                }
              >
                <div className="flex h-full flex-col justify-between gap-4">
                  {/* Top Meta */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${ACCENT_BADGE[card.accent]}`}
                      >
                        {card.category}
                      </span>
                      {resolved && (
                        <Artwork
                          variant={resolved.variant}
                          size="xs"
                          name={resolved.name}
                          artist={resolved.artist}
                          uri={resolved.uri}
                        />
                      )}
                    </div>
                    <h4 className="text-sm font-bold tracking-tight text-[#FAFAFA]">
                      {card.title}
                    </h4>
                  </div>

                  {/* Mini Visualization */}
                  <div>
                    {card.visualType === "split_bar" && (
                      <div className="space-y-2">
                        <div className="flex items-end justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="truncate text-[10px] text-[#71717A]">
                              {card.primaryLabel}
                            </div>
                            <div
                              className="tabular-nums text-lg font-extrabold"
                              style={{ color: hex }}
                            >
                              {card.primaryValue}
                            </div>
                          </div>
                          <div className="min-w-0 text-right">
                            <div className="truncate text-[10px] text-[#71717A]">
                              {card.secondaryLabel}
                            </div>
                            <div className="tabular-nums text-sm font-bold text-[#FAFAFA]">
                              {card.secondaryValue}
                            </div>
                          </div>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <motion.div
                            className="h-full"
                            style={{ backgroundColor: hex }}
                            initial={{ width: 0 }}
                            animate={{ width: `${clampedPct}%` }}
                            transition={{
                              duration: 0.7,
                              delay: idx * 0.06,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {card.visualType === "before_after" && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#16161A] px-3 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-[10px] uppercase tracking-wider text-[#71717A]">
                            {card.primaryLabel}
                          </div>
                          <div className="tabular-nums mt-0.5 text-sm font-bold text-[#FAFAFA]">
                            {card.primaryValue}
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0"
                          style={{ color: hex }}
                        />
                        <div className="min-w-0 text-right">
                          <div className="truncate text-[10px] uppercase tracking-wider text-[#71717A]">
                            {card.secondaryLabel}
                          </div>
                          <div
                            className="tabular-nums mt-0.5 text-sm font-bold"
                            style={{ color: hex }}
                          >
                            {card.secondaryValue}
                          </div>
                        </div>
                      </div>
                    )}

                    {card.visualType === "radial_gauge" && (
                      <div className="flex items-center justify-between gap-3">
                        <RadialGauge
                          value={clampedPct}
                          label={card.primaryLabel}
                          sublabel="%"
                          color={hex}
                          size={88}
                          strokeWidth={8}
                        />
                        <div className="min-w-0 flex-1 space-y-1 text-right">
                          <div
                            className="tabular-nums text-2xl font-extrabold"
                            style={{ color: hex }}
                          >
                            {card.primaryValue}
                          </div>
                          {card.secondaryLabel && (
                            <div className="text-[11px] text-[#71717A]">
                              {card.secondaryLabel}:{" "}
                              <span className="tabular-nums font-medium text-[#FAFAFA]">
                                {card.secondaryValue}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {card.visualType === "stat_callout" && (
                      <div className="rounded-xl border border-white/[0.06] bg-[#16161A] px-3.5 py-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="tabular-nums text-2xl font-extrabold"
                            style={{ color: hex }}
                          >
                            {card.primaryValue}
                          </span>
                          <span className="truncate text-[11px] text-[#71717A]">
                            {card.primaryLabel}
                          </span>
                        </div>
                        {card.secondaryLabel && (
                          <div className="mt-1 truncate text-[11px] text-[#A1A1AA]">
                            {card.secondaryLabel}:{" "}
                            <span className="font-medium text-[#FAFAFA]">
                              {card.secondaryValue}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* One-liner + Inspect cue */}
                  <div className="space-y-2 border-t border-white/[0.06] pt-3">
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {card.oneLiner}
                    </p>
                    {resolved && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22E58B]">
                        Inspect {resolved.variant}
                        <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Superlatives Strip */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
          <Trophy className="h-3.5 w-3.5 text-[#F5A623]" />
          Superlatives &amp; Awards
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {data.superlatives.map((sup, idx) => {
            const resolved = resolveEntity(
              sup.entityKind,
              sup.winner,
              entityIndex
            );
            return (
              <button
                key={`${sup.award}-${idx}`}
                type="button"
                disabled={!resolved}
                onClick={
                  resolved ? () => onSelectEntity(resolved.selected) : undefined
                }
                className={`flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#111114] p-4 text-left transition-colors ${
                  resolved
                    ? "cursor-pointer hover:border-[#F5A623]/40 hover:bg-[#16161A]"
                    : "cursor-default"
                }`}
              >
                {resolved ? (
                  <Artwork
                    variant={resolved.variant}
                    size="md"
                    name={resolved.name}
                    artist={resolved.artist}
                    uri={resolved.uri}
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5A623]/12 text-[#F5A623]">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F5A623]">
                    {sup.award}
                  </div>
                  <div className="truncate text-sm font-bold text-[#FAFAFA]">
                    {sup.winner}
                  </div>
                  <div className="truncate text-[11px] text-[#71717A]">
                    {sup.detail}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
