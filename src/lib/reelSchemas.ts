import { z } from "zod";
import type { SummarySlice } from "@/types/summary";
import { formatDateShort, formatHourLabel, formatMinutes, formatMonthLabel } from "@/lib/format";

export const HighlightReelAiStorySchema = z.object({
  archetype: z.object({
    title: z.string(),
    badge: z.string(),
    explanation: z.string(),
    traits: z.array(z.string()).min(2).max(4),
  }),
  musicalEras: z
    .array(
      z.object({
        name: z.string(),
        periodLabel: z.string(),
        mood: z.string(),
        soundtrackNote: z.string(),
      })
    )
    .min(2)
    .max(4),
  vibeSynthesis: z.object({
    summary: z.string(),
    subgenres: z.array(z.string()).min(3).max(6),
    themes: z.array(z.string()).min(2).max(4),
    tempoVibe: z.string(),
    languages: z.array(z.string()).min(1).max(4),
  }),
  anomalyRoast: z.object({
    headline: z.string(),
    roastParagraph: z.string(),
    callouts: z
      .array(
        z.object({
          label: z.string(),
          stat: z.string(),
          quip: z.string(),
        })
      )
      .min(2)
      .max(3),
  }),
  closingTagline: z.string(),
});

export type HighlightReelAiStory = z.infer<typeof HighlightReelAiStorySchema>;

export interface ReelTimeOfDayBucket {
  id: "morning" | "afternoon" | "evening" | "late_night";
  label: string;
  hoursLabel: string;
  ms: number;
  pct: number;
}

export interface ReelSeasonBucket {
  id: "winter" | "spring" | "summer" | "fall";
  label: string;
  ms: number;
  pct: number;
  topArtist: string;
}

export interface HighlightReelCompositionProps {
  periodLabel: string;
  totalMs: number;
  totalMinutes: number;
  totalHours: number;
  totalDays: number;
  totalPlays: number;
  uniqueArtists: number;
  uniqueTracks: number;
  uniqueAlbums: number;
  longestStreakDays: number;
  skipRate: number;
  shufflePct: number;
  discoveryPct: number;
  peakHourLabel: string;
  topArtists: Array<{
    name: string;
    ms: number;
    plays: number;
    uniqueDays: number;
    artworkUrl: string | null;
  }>;
  topTracks: Array<{
    key: string;
    name: string;
    artist: string;
    ms: number;
    plays: number;
    artworkUrl: string | null;
  }>;
  topAlbums: Array<{
    album: string;
    artist: string;
    ms: number;
    plays: number;
    topTrackKey: string;
    artworkUrl: string | null;
  }>;
  highestMinuteDay: {
    dateLabel: string;
    minutes: number;
    plays: number;
    topTrack: string;
    topArtist: string;
  } | null;
  topBinge: {
    trackName: string;
    artistName: string;
    dateLabel: string;
    plays: number;
    minutes: number;
    artworkUrl: string | null;
  } | null;
  loyaltyArtist: {
    name: string;
    uniqueDays: number;
    plays: number;
  } | null;
  timeOfDay: ReelTimeOfDayBucket[];
  seasons: ReelSeasonBucket[];
  platforms: Array<{ name: string; pct: number; ms: number }>;
  puristAlbum: {
    album: string;
    artist: string;
    linearPct: number;
  } | null;
  longestSession: {
    minutes: number;
    plays: number;
    dateLabel: string;
    topArtists: string[];
  } | null;
  longestSilence: {
    days: number;
    comebackTrack: string;
    comebackArtist: string;
    artworkUrl: string | null;
  } | null;
  travelSummary: {
    tripCount: number;
    countriesCount: number;
    topCountry: string;
    topTrack: string;
  } | null;
  flashObsession: {
    name: string;
    artist: string;
    peakWeekPlays: number;
    totalPlays: number;
  } | null;
  aiStory: HighlightReelAiStory;
}

export function computeTimeOfDayBuckets(
  hourly: SummarySlice["hourly"]
): ReelTimeOfDayBucket[] {
  const defs = [
    {
      id: "morning" as const,
      label: "Morning",
      hoursLabel: "6 AM – 12 PM",
      hours: [6, 7, 8, 9, 10, 11],
    },
    {
      id: "afternoon" as const,
      label: "Afternoon",
      hoursLabel: "12 PM – 5 PM",
      hours: [12, 13, 14, 15, 16],
    },
    {
      id: "evening" as const,
      label: "Evening",
      hoursLabel: "5 PM – 10 PM",
      hours: [17, 18, 19, 20, 21],
    },
    {
      id: "late_night" as const,
      label: "Late Night",
      hoursLabel: "10 PM – 6 AM",
      hours: [22, 23, 0, 1, 2, 3, 4, 5],
    },
  ];
  let total = 0;
  const sums = defs.map((d) => {
    const ms = d.hours.reduce((acc, h) => acc + (hourly[h]?.ms ?? 0), 0);
    total += ms;
    return { ...d, ms };
  });
  const denom = total || 1;
  return sums.map((s) => ({
    id: s.id,
    label: s.label,
    hoursLabel: s.hoursLabel,
    ms: s.ms,
    pct: Number(((s.ms / denom) * 100).toFixed(1)),
  }));
}

export function computeSeasonBuckets(
  monthlyTimeline: SummarySlice["monthlyTimeline"]
): ReelSeasonBucket[] {
  const buckets: Record<
    ReelSeasonBucket["id"],
    { label: string; ms: number; artists: Map<string, number> }
  > = {
    winter: { label: "Winter", ms: 0, artists: new Map() },
    spring: { label: "Spring", ms: 0, artists: new Map() },
    summer: { label: "Summer", ms: 0, artists: new Map() },
    fall: { label: "Fall", ms: 0, artists: new Map() },
  };

  for (const m of monthlyTimeline) {
    const mo = Number(m.month.slice(5, 7));
    const id: ReelSeasonBucket["id"] =
      mo === 12 || mo <= 2
        ? "winter"
        : mo <= 5
        ? "spring"
        : mo <= 8
        ? "summer"
        : "fall";
    const b = buckets[id];
    b.ms += m.ms;
    if (m.topArtist && m.topArtist !== "—") {
      b.artists.set(
        m.topArtist,
        (b.artists.get(m.topArtist) ?? 0) + (m.topArtistMs || m.ms)
      );
    }
  }

  const total = Object.values(buckets).reduce((acc, b) => acc + b.ms, 0) || 1;
  return (["winter", "spring", "summer", "fall"] as const).map((id) => {
    const b = buckets[id];
    let topArtist = "—";
    let best = -1;
    for (const [a, ms] of b.artists) {
      if (ms > best) {
        best = ms;
        topArtist = a;
      }
    }
    return {
      id,
      label: b.label,
      ms: b.ms,
      pct: Number(((b.ms / total) * 100).toFixed(1)),
      topArtist,
    };
  });
}

export function buildReelAiInput(slice: SummarySlice, periodLabel: string) {
  const { kpis, deepCuts } = slice;
  const totalMinutes = formatMinutes(kpis.totalMs);
  const shuffleTotal = kpis.shufflePlays + kpis.linearPlays;
  const shufflePct =
    shuffleTotal > 0 ? Math.round((kpis.shufflePlays / shuffleTotal) * 100) : 0;

  let peakHour = slice.hourly[0];
  for (const h of slice.hourly) {
    if (h.ms > (peakHour?.ms ?? 0)) peakHour = h;
  }

  const tod = computeTimeOfDayBuckets(slice.hourly);
  const seasons = computeSeasonBuckets(slice.monthlyTimeline);

  return {
    periodLabel,
    totalMinutes,
    totalPlays: kpis.totalPlays,
    uniqueArtists: kpis.uniqueArtists,
    uniqueTracks: kpis.uniqueTracks,
    longestStreakDays: kpis.longestStreakDays,
    skipRatePct: Number(kpis.skipRate.toFixed(1)),
    shufflePct,
    discoveryPct: Number(deepCuts.discoveryVsComfort.discoveryPct.toFixed(1)),
    avgSessionMin: formatMinutes(deepCuts.sessions.avgSessionMs),
    longestSessionMin: deepCuts.sessions.longestSession
      ? formatMinutes(deepCuts.sessions.longestSession.durationMs)
      : 0,
    peakHour: formatHourLabel(peakHour?.hour ?? 20),
    timeOfDay: tod.map((b) => ({ label: b.label, pct: b.pct })),
    seasons: seasons.map((s) => ({
      season: s.label,
      pct: s.pct,
      topArtist: s.topArtist,
    })),
    topArtists: slice.topArtists.slice(0, 10).map((a) => ({
      name: a.name,
      min: formatMinutes(a.ms),
      plays: a.plays,
      uniqueDays: a.uniqueDays,
    })),
    topTracks: slice.topTracks.slice(0, 10).map((t) => ({
      name: t.name,
      artist: t.artist,
      plays: t.plays,
      min: formatMinutes(t.ms),
    })),
    topAlbums: slice.topAlbums.slice(0, 5).map((a) => ({
      album: a.album,
      artist: a.artist,
      min: formatMinutes(a.ms),
    })),
    monthlyErasSample: slice.monthlyTimeline.slice(-18).map((m) => ({
      month: formatMonthLabel(m.month),
      min: formatMinutes(m.ms),
      topArtist: m.topArtist,
      topTrack: m.topTrack ?? "",
    })),
    biggestDay: slice.highestMinuteDay
      ? {
          date: formatDateShort(slice.highestMinuteDay.date),
          min: formatMinutes(slice.highestMinuteDay.ms),
          topTrack: slice.highestMinuteDay.topTrack,
        }
      : null,
    hardestBinge: slice.singleDayBinges[0]
      ? {
          track: slice.singleDayBinges[0].trackName,
          artist: slice.singleDayBinges[0].artistName,
          plays: slice.singleDayBinges[0].plays,
          date: formatDateShort(slice.singleDayBinges[0].date),
        }
      : null,
    flashObsession: slice.flashObsessions[0]
      ? {
          track: slice.flashObsessions[0].name,
          artist: slice.flashObsessions[0].artist,
          peakWeekPlays: slice.flashObsessions[0].peakWeekPlays,
          totalPlays: slice.flashObsessions[0].totalPlays,
        }
      : null,
    instantVetoPct: Number(deepCuts.skipTiming.instantVetoPct.toFixed(1)),
  };
}

export function buildMockReelStory(
  input: ReturnType<typeof buildReelAiInput>
): HighlightReelAiStory {
  const top1 = input.topArtists[0]?.name ?? "Your #1 Artist";
  const top2 = input.topArtists[1]?.name ?? "Your #2 Artist";
  const top3 = input.topArtists[2]?.name ?? "Your #3 Artist";
  const topTrack = input.topTracks[0]?.name ?? "your top track";
  const isNocturnal =
    (input.timeOfDay.find((t) => t.label === "Late Night")?.pct ?? 0) >= 32;
  const isPurist = input.shufflePct < 40;

  const eras =
    input.monthlyErasSample.length >= 3
      ? [
          {
            name: "Opening Orbit",
            periodLabel: input.monthlyErasSample[0].month,
            mood: "Warm Drift",
            soundtrackNote: `${input.monthlyErasSample[0].topArtist}${
              input.monthlyErasSample[0].topTrack
                ? ` · ${input.monthlyErasSample[0].topTrack}`
                : ""
            }`,
          },
          {
            name: "Peak Surge",
            periodLabel:
              input.monthlyErasSample[
                Math.floor(input.monthlyErasSample.length / 2)
              ].month,
            mood: "Electric",
            soundtrackNote: `${
              input.monthlyErasSample[
                Math.floor(input.monthlyErasSample.length / 2)
              ].topArtist
            } takeover`,
          },
          {
            name: "Afterglow",
            periodLabel:
              input.monthlyErasSample[input.monthlyErasSample.length - 1].month,
            mood: "High Replay",
            soundtrackNote: `${
              input.monthlyErasSample[input.monthlyErasSample.length - 1]
                .topArtist
            } lock-in`,
          },
        ]
      : [
          {
            name: "Core Orbit",
            periodLabel: input.periodLabel,
            mood: "Locked In",
            soundtrackNote: `${top1} · ${top2}`,
          },
          {
            name: "Loop Season",
            periodLabel: input.periodLabel,
            mood: "Comfort",
            soundtrackNote: `“${topTrack}” on repeat`,
          },
        ];

  const callouts = [
    ...(input.flashObsession
      ? [
          {
            label: "Flash Obsession",
            stat: `${input.flashObsession.peakWeekPlays}× / 1 wk`,
            quip: `“${input.flashObsession.track}” then vanished.`,
          },
        ]
      : []),
    ...(input.hardestBinge
      ? [
          {
            label: "24h Loop",
            stat: `${input.hardestBinge.plays}×`,
            quip: `“${input.hardestBinge.track}” all day.`,
          },
        ]
      : []),
    {
      label: "Skip Reflex",
      stat: `${input.skipRatePct}%`,
      quip: `${input.instantVetoPct}% skipped under 10s.`,
    },
  ].slice(0, 3);

  return {
    archetype: {
      title: isNocturnal
        ? "Nocturnal Repeater"
        : isPurist
        ? "Album Loyalist"
        : "Comfort Curator",
      badge: isNocturnal ? "AFTER HOURS" : isPurist ? "LINEAR PURIST" : "HIGH REPLAY",
      explanation: `Peaks ${input.peakHour} · ${input.shufflePct}% shuffle`,
      traits: [
        `${input.avgSessionMin}m sessions`,
        `${input.discoveryPct}% new`,
        `${input.longestStreakDays}d streak`,
      ],
    },
    musicalEras: eras,
    vibeSynthesis: {
      summary: `${top1} × ${top2} × ${top3}`,
      subgenres: [
        "Alt-Pop",
        "Melodic Hip-Hop",
        "Indie Electronic",
        "Late-Night R&B",
      ],
      themes: ["Night Drive", "High Energy", "Nostalgia"],
      tempoVibe: "95–128 BPM",
      languages: ["English"],
    },
    anomalyRoast: {
      headline: "You loop favorites into dust.",
      roastParagraph: `${top1} owns the queue.`,
      callouts,
    },
    closingTagline: `${input.totalMinutes.toLocaleString()} min · pure ${top1}`,
  };
}
