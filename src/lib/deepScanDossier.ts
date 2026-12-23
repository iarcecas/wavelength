import type {
  EntityIndex,
  PlayMode,
  SummarySlice,
  UserListeningSummaryV1,
} from "@/types/summary";
import {
  formatDateShort,
  formatHourLabel,
  formatIsoWeekLabel,
  formatMinutes,
  formatMonthLabel,
} from "@/lib/format";

export interface DeepScanDossier {
  scope: string;
  playMode: PlayMode;
  overview: {
    totalMinutes: number;
    totalPlays: number;
    uniqueArtists: number;
    uniqueTracks: number;
    longestStreakDays: number;
    skipRatePct: number;
    shufflePct: number;
    weekdayPct: number;
    weekendPct: number;
    peakHour: string;
    dateRange: string;
  };
  topArtists: Array<{ name: string; minutes: number; plays: number; uniqueDays: number; skipRatePct: number }>;
  topTracks: Array<{ name: string; artist: string; plays: number; minutes: number; skipRatePct: number }>;
  nocturnalEntities: Array<{ kind: "artist" | "track"; name: string; artist?: string; peakHour: string; plays: number }>;
  daytimeEntities: Array<{ kind: "artist" | "track"; name: string; artist?: string; peakHour: string; plays: number }>;
  bingesAndLoops: {
    topSingleDayBinge: { track: string; artist: string; date: string; plays: number } | null;
    topRunItBack: { track: string; artist: string; total: number; loops: number; rewinds: number } | null;
    mostSoughtTrack: { track: string; artist: string; clickrowPct: number; plays: number } | null;
    topLoyaltyArtist: { name: string; uniqueDays: number; ratio: number } | null;
  };
  sessionsAndFlow: {
    totalSessions: number;
    avgSessionMin: number;
    oneSongVisitsPct: number;
    longestMarathonMin: number;
    longestMarathonPlays: number;
    longestMarathonArtists: string[];
    onDemandPct: number;
    passiveFlowPct: number;
    topTrackPair: { from: string; to: string; count: number } | null;
  };
  skipPatterns: {
    instantVetoPct: number;
    midBailPct: number;
    outroSkipPct: number;
    topInstantVeto: { track: string; artist: string; count: number } | null;
    topOutroSkip: { track: string; artist: string; count: number } | null;
    attentionTrend: string | null;
  };
  erasAndQuirks: {
    homeCountry: string | null;
    tripCount: number;
    topTrip: { country: string; days: number; plays: number; topTrack: string | null } | null;
    longestSilence: { days: number; pauseDate: string; returnDate: string; comebackTrack: string; comebackArtist: string } | null;
    buriedTreasureArtist: { name: string; priorPlays: number; peakYear: string; recentPlays: number } | null;
    buriedTreasureTrack: { name: string; artist: string; priorPlays: number; peakYear: string } | null;
    puristAlbum: { album: string; artist: string; linearPct: number; uniqueTracks: number } | null;
    cherryPickedAlbum: { album: string; artist: string; topTrack: string; topTrackSharePct: number } | null;
    discoveryPct: number;
    mostEclecticWeek: { label: string; uniqueArtists: number; plays: number } | null;
    mostTunnelVisionWeek: { label: string; topArtist: string; sharePct: number } | null;
    wrappedBlindSpot: { year: string; lateSurge: string | null; bumped: string | null } | null;
    fragmentedTracksCount: number;
    topSplitTrack: { name: string; artist: string; uriCount: number } | null;
  };
}

/**
 * Mines a compact (~2.5 KB) Telemetry Dossier from already-computed v2 aggregates.
 * Strictly excludes raw records, `ip_addr`, `incognito_mode`, and `offline`.
 */
export function buildDeepScanDossier(params: {
  summary: UserListeningSummaryV1;
  slice: SummarySlice;
  entityIndex: EntityIndex;
  scope: string; // "all" or YYYY
  playMode: PlayMode;
}): DeepScanDossier {
  const { summary, slice, entityIndex, scope, playMode } = params;
  const { kpis, hourly, dayOfWeek, topArtists, topTracks, singleDayBinges, loyaltyArtists, buriedTreasure, deepCuts } = slice;

  const scopeLabel = scope === "all" ? "All Time" : scope;
  const shuffleTotal = kpis.shufflePlays + kpis.linearPlays || 1;
  const dowTotal = dayOfWeek.weekdayMs + dayOfWeek.weekendMs || 1;

  let peakH = hourly[0];
  for (const h of hourly) {
    if (h.ms > peakH.ms) peakH = h;
  }

  // Mine nocturnal (12 AM - 4 AM) vs daytime (9 AM - 3 PM) high-play entities
  const nocturnalEntities: DeepScanDossier["nocturnalEntities"] = [];
  const daytimeEntities: DeepScanDossier["daytimeEntities"] = [];

  const artistList = Object.values(entityIndex.artists).sort((a, b) => b.plays - a.plays);
  for (const a of artistList) {
    if (a.plays < 15) continue;
    if (a.peakHour >= 0 && a.peakHour <= 4 && nocturnalEntities.length < 3) {
      nocturnalEntities.push({
        kind: "artist",
        name: a.name,
        peakHour: formatHourLabel(a.peakHour),
        plays: a.plays,
      });
    } else if (a.peakHour >= 9 && a.peakHour <= 15 && daytimeEntities.length < 3) {
      daytimeEntities.push({
        kind: "artist",
        name: a.name,
        peakHour: formatHourLabel(a.peakHour),
        plays: a.plays,
      });
    }
    if (nocturnalEntities.length >= 3 && daytimeEntities.length >= 3) break;
  }

  const trackList = Object.values(entityIndex.tracks).sort((a, b) => b.plays - a.plays);
  for (const t of trackList) {
    if (t.plays < 8) continue;
    if (t.peakHour >= 0 && t.peakHour <= 4 && nocturnalEntities.length < 5) {
      nocturnalEntities.push({
        kind: "track",
        name: t.name,
        artist: t.artist,
        peakHour: formatHourLabel(t.peakHour),
        plays: t.plays,
      });
    } else if (t.peakHour >= 9 && t.peakHour <= 15 && daytimeEntities.length < 5) {
      daytimeEntities.push({
        kind: "track",
        name: t.name,
        artist: t.artist,
        peakHour: formatHourLabel(t.peakHour),
        plays: t.plays,
      });
    }
    if (nocturnalEntities.length >= 5 && daytimeEntities.length >= 5) break;
  }

  // Wrapped Blind Spot summary for the chosen year (or latest available year)
  const wrappedMap = summary.wrappedBlindSpot[playMode];
  const wrappedYearKey =
    scope !== "all" && wrappedMap[scope]
      ? scope
      : Object.keys(wrappedMap).sort().pop() ?? null;
  let wrappedSummary: DeepScanDossier["erasAndQuirks"]["wrappedBlindSpot"] = null;
  if (wrappedYearKey && wrappedMap[wrappedYearKey]) {
    const wy = wrappedMap[wrappedYearKey];
    const beforeSet = new Set(wy.cutoffs["11-15"].beforeTopTracks.slice(0, 5).map((t) => t.key));
    const fullTop5 = wy.fullTopTracks.slice(0, 5);
    const fullSet = new Set(fullTop5.map((t) => t.key));
    const lateSurge = fullTop5.find((t) => !beforeSet.has(t.key))?.name ?? null;
    const bumped =
      wy.cutoffs["11-15"].beforeTopTracks
        .slice(0, 5)
        .find((t) => !fullSet.has(t.key))?.name ?? null;
    wrappedSummary = {
      year: wrappedYearKey,
      lateSurge,
      bumped,
    };
  }

  const realTrips = deepCuts.travelEras.trips.filter((t) => !t.isBriefBlip);
  const topTrip = realTrips[0] ?? null;
  const topGap = deepCuts.longestSilence.topGaps[0] ?? null;
  const topBinge = singleDayBinges[0] ?? null;
  const topRun = deepCuts.runItBack.topMerged[0] ?? null;
  const topSought = deepCuts.onDemand.mostSoughtTracks[0] ?? null;
  const topPair = deepCuts.playbackPairs.tracksMerged.all[0] ?? null;
  const topSplit = deepCuts.duplicateSplits.splits[0] ?? null;
  const attention = summary.attentionSpan[playMode];

  const rangeStart = summary.dateRange.start ? formatMonthLabel(summary.dateRange.start.slice(0, 7)) : "—";
  const rangeEnd = summary.dateRange.end ? formatMonthLabel(summary.dateRange.end.slice(0, 7)) : "—";

  return {
    scope: scopeLabel,
    playMode,
    overview: {
      totalMinutes: formatMinutes(kpis.totalMs),
      totalPlays: kpis.totalPlays,
      uniqueArtists: kpis.uniqueArtists,
      uniqueTracks: kpis.uniqueTracks,
      longestStreakDays: kpis.longestStreakDays,
      skipRatePct: Number(kpis.skipRate.toFixed(1)),
      shufflePct: Number(((kpis.shufflePlays / shuffleTotal) * 100).toFixed(1)),
      weekdayPct: Number(((dayOfWeek.weekdayMs / dowTotal) * 100).toFixed(1)),
      weekendPct: Number(((dayOfWeek.weekendMs / dowTotal) * 100).toFixed(1)),
      peakHour: formatHourLabel(peakH.hour),
      dateRange: scope === "all" ? `${rangeStart} – ${rangeEnd}` : scope,
    },
    topArtists: topArtists.slice(0, 5).map((a) => ({
      name: a.name,
      minutes: formatMinutes(a.ms),
      plays: a.plays,
      uniqueDays: a.uniqueDays,
      skipRatePct: Number(a.skipRate.toFixed(1)),
    })),
    topTracks: topTracks.slice(0, 5).map((t) => ({
      name: t.name,
      artist: t.artist,
      plays: t.plays,
      minutes: formatMinutes(t.ms),
      skipRatePct: Number(t.skipRate.toFixed(1)),
    })),
    nocturnalEntities,
    daytimeEntities,
    bingesAndLoops: {
      topSingleDayBinge: topBinge
        ? {
            track: topBinge.trackName,
            artist: topBinge.artistName,
            date: formatDateShort(topBinge.date),
            plays: topBinge.plays,
          }
        : null,
      topRunItBack: topRun
        ? {
            track: topRun.name,
            artist: topRun.artist,
            total: topRun.total,
            loops: topRun.backToBack,
            rewinds: topRun.rewinds,
          }
        : null,
      mostSoughtTrack: topSought
        ? {
            track: topSought.name,
            artist: topSought.artist,
            clickrowPct: Number(topSought.clickrowPct.toFixed(1)),
            plays: topSought.plays,
          }
        : null,
      topLoyaltyArtist: loyaltyArtists[0]
        ? {
            name: loyaltyArtists[0].name,
            uniqueDays: loyaltyArtists[0].uniqueDays,
            ratio: Number(loyaltyArtists[0].ratio.toFixed(2)),
          }
        : null,
    },
    sessionsAndFlow: {
      totalSessions: deepCuts.sessions.totalSessions,
      avgSessionMin: formatMinutes(deepCuts.sessions.avgSessionMs),
      oneSongVisitsPct: Number(deepCuts.sessions.oneSongPct.toFixed(1)),
      longestMarathonMin: deepCuts.sessions.longestSession
        ? formatMinutes(deepCuts.sessions.longestSession.durationMs)
        : 0,
      longestMarathonPlays: deepCuts.sessions.longestSession?.playCount ?? 0,
      longestMarathonArtists: deepCuts.sessions.longestSession?.topArtists ?? [],
      onDemandPct: Number(deepCuts.onDemand.clickrowPct.toFixed(1)),
      passiveFlowPct: Number(deepCuts.onDemand.trackdonePct.toFixed(1)),
      topTrackPair: topPair
        ? {
            from: topPair.fromName,
            to: topPair.toName,
            count: topPair.count,
          }
        : null,
    },
    skipPatterns: {
      instantVetoPct: Number(deepCuts.skipTiming.instantVetoPct.toFixed(1)),
      midBailPct: Number(deepCuts.skipTiming.midBailPct.toFixed(1)),
      outroSkipPct: Number(deepCuts.skipTiming.outroSkipPct.toFixed(1)),
      topInstantVeto: deepCuts.skipTiming.topInstantVetoes[0]
        ? {
            track: deepCuts.skipTiming.topInstantVetoes[0].name,
            artist: deepCuts.skipTiming.topInstantVetoes[0].artist,
            count: deepCuts.skipTiming.topInstantVetoes[0].count,
          }
        : null,
      topOutroSkip: deepCuts.skipTiming.topOutroSkips[0]
        ? {
            track: deepCuts.skipTiming.topOutroSkips[0].name,
            artist: deepCuts.skipTiming.topOutroSkips[0].artist,
            count: deepCuts.skipTiming.topOutroSkips[0].count,
          }
        : null,
      attentionTrend: attention.trendSummary,
    },
    erasAndQuirks: {
      homeCountry: deepCuts.travelEras.homeCountryName,
      tripCount: realTrips.length,
      topTrip: topTrip
        ? {
            country: topTrip.countryName,
            days: topTrip.days,
            plays: topTrip.plays,
            topTrack: topTrip.topTracks[0]?.name ?? null,
          }
        : null,
      longestSilence: topGap
        ? {
            days: Number(topGap.durationDays.toFixed(1)),
            pauseDate: formatDateShort(topGap.pauseIso),
            returnDate: formatDateShort(topGap.returnIso),
            comebackTrack: topGap.comebackTrack.name,
            comebackArtist: topGap.comebackTrack.artist,
          }
        : null,
      buriedTreasureArtist: buriedTreasure.artists[0]
        ? {
            name: buriedTreasure.artists[0].name,
            priorPlays: buriedTreasure.artists[0].priorPlays,
            peakYear: buriedTreasure.artists[0].peakYear,
            recentPlays: buriedTreasure.artists[0].recentPlays,
          }
        : null,
      buriedTreasureTrack: buriedTreasure.tracks[0]
        ? {
            name: buriedTreasure.tracks[0].name,
            artist: buriedTreasure.tracks[0].artist ?? "",
            priorPlays: buriedTreasure.tracks[0].priorPlays,
            peakYear: buriedTreasure.tracks[0].peakYear,
          }
        : null,
      puristAlbum: deepCuts.albumDepth.puristAlbums[0]
        ? {
            album: deepCuts.albumDepth.puristAlbums[0].album,
            artist: deepCuts.albumDepth.puristAlbums[0].artist,
            linearPct: Number(deepCuts.albumDepth.puristAlbums[0].linearPct.toFixed(1)),
            uniqueTracks: deepCuts.albumDepth.puristAlbums[0].uniqueTracks,
          }
        : null,
      cherryPickedAlbum: deepCuts.albumDepth.cherryPickedAlbums[0]
        ? {
            album: deepCuts.albumDepth.cherryPickedAlbums[0].album,
            artist: deepCuts.albumDepth.cherryPickedAlbums[0].artist,
            topTrack: deepCuts.albumDepth.cherryPickedAlbums[0].topTrackName,
            topTrackSharePct: Number(
              deepCuts.albumDepth.cherryPickedAlbums[0].topTrackSharePct.toFixed(1)
            ),
          }
        : null,
      discoveryPct: Number(deepCuts.discoveryVsComfort.discoveryPct.toFixed(1)),
      mostEclecticWeek: deepCuts.weeklyVariety.mostEclectic
        ? {
            label: formatIsoWeekLabel(deepCuts.weeklyVariety.mostEclectic.week, "long"),
            uniqueArtists: deepCuts.weeklyVariety.mostEclectic.uniqueArtists,
            plays: deepCuts.weeklyVariety.mostEclectic.plays,
          }
        : null,
      mostTunnelVisionWeek: deepCuts.weeklyVariety.mostTunnelVision
        ? {
            label: formatIsoWeekLabel(deepCuts.weeklyVariety.mostTunnelVision.week, "long"),
            topArtist: deepCuts.weeklyVariety.mostTunnelVision.topArtist,
            sharePct: Number(deepCuts.weeklyVariety.mostTunnelVision.topArtistSharePct.toFixed(1)),
          }
        : null,
      wrappedBlindSpot: wrappedSummary,
      fragmentedTracksCount: deepCuts.duplicateSplits.totalFragmentedTracks,
      topSplitTrack: topSplit
        ? {
            name: topSplit.name,
            artist: topSplit.artist,
            uriCount: topSplit.uriCount,
          }
        : null,
    },
  };
}
