import type { DeepCutsSlice } from "@/types/deepCuts";
import type { LifeEra, MonthlyPoint, SummarySlice } from "@/types/summary";
import {
  formatDurationCompact,
  formatHourLabel,
  formatMinutes,
  formatMonthLabel,
} from "@/lib/format";

export interface TakeawayHeadline {
  lead: string;
  detail?: string;
}

export function getOverviewHeadline(
  slice: SummarySlice,
  selectedYear: string
): TakeawayHeadline {
  const scope = selectedYear === "all" ? "overall" : `in ${selectedYear}`;
  const mins = formatMinutes(slice.kpis.totalMs);
  const topArtist = slice.topArtists[0];
  const topTrack = slice.topTracks[0];

  if (!topArtist) {
    return {
      lead: `You listened for ${mins.toLocaleString()} min ${scope}.`,
    };
  }

  return {
    lead: `You spent ${mins.toLocaleString()} min listening ${scope}, led by ${topArtist.name}.`,
    detail: topTrack
      ? `Top track: “${topTrack.name}” (${topTrack.plays.toLocaleString()} plays).`
      : undefined,
  };
}

export function getObsessionsHeadline(slice: SummarySlice): TakeawayHeadline {
  const topBinge = slice.singleDayBinges[0];
  const topLoyal = slice.loyaltyArtists[0];

  if (topBinge) {
    return {
      lead: `Your hardest single-day loop was “${topBinge.trackName}” — ${topBinge.plays} plays in one day.`,
      detail: topLoyal
        ? `Most loyal artist: ${topLoyal.name} across ${topLoyal.uniqueDays.toLocaleString()} different days.`
        : undefined,
    };
  }

  if (topLoyal) {
    return {
      lead: `Your most loyal artist is ${topLoyal.name}, appearing on ${topLoyal.uniqueDays.toLocaleString()} different days.`,
    };
  }

  return {
    lead: "Your biggest loops, loyal favorites, and buried throwbacks live here.",
  };
}

export function getHabitsHeadline(slice: SummarySlice): TakeawayHeadline {
  const { hourly, kpis, dayOfWeek } = slice;
  let peakHour = hourly[0];
  for (const h of hourly) {
    if (h.ms > (peakHour?.ms ?? 0)) peakHour = h;
  }

  const shuffleTotal = kpis.shufflePlays + kpis.linearPlays;
  const shufflePct =
    shuffleTotal > 0 ? Math.round((kpis.shufflePlays / shuffleTotal) * 100) : 0;
  const shuffleStyle =
    shufflePct >= 60
      ? `shuffle ${shufflePct}% of the time`
      : shufflePct <= 40
      ? `prefer linear order (${100 - shufflePct}% unshuffled)`
      : `split evenly between shuffle and linear (${shufflePct}% shuffled)`;

  const weekdayTotal = dayOfWeek.weekdayMs + dayOfWeek.weekendMs;
  const weekendPct =
    weekdayTotal > 0
      ? Math.round((dayOfWeek.weekendMs / weekdayTotal) * 100)
      : 0;

  return {
    lead: `You peak around ${formatHourLabel(peakHour?.hour ?? 20)} and ${shuffleStyle}.`,
    detail: `Skip rate: ${kpis.skipRate.toFixed(1)}% · ${weekendPct}% weekend listening.`,
  };
}

export function getTimelineHeadline(
  lifeEras: LifeEra[],
  monthlyTimeline: MonthlyPoint[]
): TakeawayHeadline {
  const crownChanges = lifeEras.filter((e) => e.type === "crown_change").length;
  const peakMonth = monthlyTimeline.reduce<MonthlyPoint | null>(
    (best, cur) => (!best || cur.ms > best.ms ? cur : best),
    null
  );

  if (peakMonth) {
    return {
      lead: `Your #1 artist changed ${crownChanges} ${
        crownChanges === 1 ? "time" : "times"
      }, peaking in ${formatMonthLabel(peakMonth.month)} (${formatMinutes(
        peakMonth.ms
      ).toLocaleString()} min).`,
      detail: `Led that month by ${peakMonth.topArtist}.`,
    };
  }

  return {
    lead: `Your listening history spans ${monthlyTimeline.length} recorded months.`,
  };
}

export function getDeepCutsHeadline(deepCuts: DeepCutsSlice): TakeawayHeadline {
  const { sessions, discoveryVsComfort, skipTiming } = deepCuts;
  const avgMin = formatMinutes(sessions.avgSessionMs);
  const longest = sessions.longestSession;
  const comfortPct = Math.round(100 - discoveryVsComfort.discoveryPct);

  const parts: string[] = [];
  if (sessions.totalSessions > 0) {
    parts.push(
      `Your average session is ${avgMin} min${
        longest ? `, with one ${formatDurationCompact(longest.durationMs)} marathon` : ""
      }.`
    );
  } else {
    parts.push(`${comfortPct}% of your plays are comfort songs you already knew.`);
  }

  const details: string[] = [];
  if (sessions.totalSessions > 0) {
    details.push(`${comfortPct}% comfort replays`);
  }
  if (skipTiming.totalSkips > 0) {
    if (skipTiming.instantVetoPct >= skipTiming.midBailPct && skipTiming.instantVetoPct >= skipTiming.outroSkipPct) {
      details.push(`${Math.round(skipTiming.instantVetoPct)}% of skips happen under 10s`);
    } else if (skipTiming.outroSkipPct >= skipTiming.midBailPct) {
      details.push(`${Math.round(skipTiming.outroSkipPct)}% of skips happen after 90s`);
    } else {
      details.push(`${Math.round(skipTiming.midBailPct)}% of skips happen between 10–90s`);
    }
  }

  return {
    lead: parts[0],
    detail: details.length > 0 ? details.join(" · ") : undefined,
  };
}
