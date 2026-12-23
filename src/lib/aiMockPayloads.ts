import type {
  AiOutputMap,
  TemplateId,
} from "@/lib/aiSchemas";

type MetricsBag = Record<string, unknown>;

function str(m: MetricsBag, key: string, fallback: string): string {
  const v = m[key];
  return typeof v === "string" && v.trim().length > 0 ? v : fallback;
}

function num(m: MetricsBag, key: string, fallback = 0): number {
  const v = Number(m[key]);
  return Number.isFinite(v) ? v : fallback;
}

export function buildMockAiPayload<T extends TemplateId>(
  templateId: T,
  metrics: MetricsBag
): AiOutputMap[T] {
  switch (templateId) {
    case "artist_deep_dive": {
      const name = str(metrics, "artistName", "This Artist");
      const plays = Math.round(num(metrics, "plays", 240));
      const uniqueDays = Math.round(num(metrics, "uniqueDays", 48));
      const skipRate = num(metrics, "skipRate", 11.4);
      const peakMonth = str(metrics, "peakMonth", "Oct 2024");
      const loyaltyScore = Math.max(
        18,
        Math.min(98, Math.round(40 + Math.min(45, uniqueDays * 0.45) - skipRate * 0.5))
      );
      const status =
        uniqueDays >= 90
          ? "Ride or Die"
          : skipRate < 10
          ? "Comfort Rotation"
          : uniqueDays >= 35
          ? "Seasonal Obsession"
          : "Recent Spark";

      return {
        archetypeBadge:
          loyaltyScore >= 80 ? "Core Soundtrack Pillar" : "High-Rotation Fixation",
        relationshipStatus: status,
        headline: `${name} carried ${uniqueDays} separate days of your life with ${plays.toLocaleString()} plays.`,
        phaseTags: [
          `Peak: ${peakMonth}`,
          skipRate < 12 ? "Zero-Skip Discipline" : "Selective Loyalist",
          uniqueDays > 60 ? "Long-Term Habit" : "Concentrated Burst",
          "Late-Night Friendly",
        ],
        peakObsessionCallout: `Your heaviest chapter landed in ${peakMonth}, where ${name} shifted from casual background sound into an intentional daily ritual.`,
        loyaltyScore,
        similarVibeArtists: ["Caribou", "Bicep", "Overmono"],
        roastLine: `You kept ${name} at a ${skipRate.toFixed(1)}% skip rate—if only you showed that kind of commitment to going to bed on time.`,
      } as AiOutputMap[T];
    }

    case "song_autopsy": {
      const track = str(metrics, "trackName", "This Track");
      const artist = str(metrics, "artistName", "Unknown Artist");
      const plays = Math.round(num(metrics, "plays", 64));
      const skipRate = num(metrics, "skipRate", 14);
      const bingePlays = Math.round(num(metrics, "bingePlays", 7));
      const peakHour = str(metrics, "peakHour", "9 PM");
      const peakMonth = str(metrics, "peakMonth", "Summer 2024");
      const recentPlays = Math.round(num(metrics, "recentYearPlays", 4));

      const burnoutRisk = Math.max(
        10,
        Math.min(96, Math.round(bingePlays * 3.5 + skipRate * 0.9))
      );
      const replayability = Math.max(
        20,
        Math.min(99, Math.round(92 - skipRate * 1.1 + Math.min(18, plays * 0.15)))
      );
      const nostalgia = Math.max(
        15,
        Math.min(97, Math.round(recentPlays <= 3 ? 86 : 58 + Math.min(25, plays * 0.2)))
      );

      return {
        statusBadge:
          recentPlays <= 2
            ? "Preserved Time Capsule"
            : bingePlays >= 12
            ? "Overplayed Survivor"
            : "Certified Comfort Loop",
        emotionalArc: {
          discovery: `First play sparked an instant save—${track} slipped cleanly into rotation without needing five warm-up listens.`,
          peak: `Reigned in ${peakMonth}, topping out at ${bingePlays} plays inside a single day when you clearly had one mood on repeat.`,
          now:
            recentPlays <= 2
              ? `Cooling off in the archive with just ${recentPlays} recent plays—waiting for the right rainy commute.`
              : `Still pulling weight in ${artist} rotations with ${recentPlays} spins in the last year.`,
        },
        skipDiagnosis:
          skipRate < 10
            ? `Rarely skipped (${skipRate.toFixed(1)}%). When this starts, you stay for the whole ride.`
            : skipRate < 22
            ? `Moderate skip rate (${skipRate.toFixed(1)}%)—mostly a mood-dependent opener rather than genuine dislike.`
            : `High skip rate (${skipRate.toFixed(1)}%). Classic symptom of post-binge fatigue after ${plays} plays.`,
        bestTimeFit: `${peakHour} headphone sessions & transit decompression`,
        scores: {
          replayability,
          burnoutRisk,
          nostalgia,
        },
        oneLiner: `"${track}" survived ${plays.toLocaleString()} rounds with your skip thumb hovering nervously nearby.`,
      } as AiOutputMap[T];
    }

    case "stop_listening": {
      const name = str(metrics, "name", "This Favorite");
      const priorPlays = Math.round(num(metrics, "plays", 82));
      const peakMonth = str(metrics, "peakMonth", "2023");
      const recentPlays = Math.round(num(metrics, "recentYearPlays", 0));
      const skipRate = num(metrics, "skipRate", 16);

      return {
        dropOffBadge:
          recentPlays === 0 ? "Complete Radio Silence" : "Quiet Fading Exit",
        declineSummary: `${name} went from ${priorPlays.toLocaleString()} total plays around ${peakMonth} down to just ${recentPlays} plays in the latest 12 months—classic natural era turnover.`,
        evidenceChips: [
          `Peak window: ${peakMonth}`,
          `${priorPlays} historical plays`,
          `${recentPlays} plays last 12m`,
          `${skipRate.toFixed(1)}% skip rate`,
        ],
        comebackProbability: Math.max(
          22,
          Math.min(91, Math.round(78 - skipRate * 1.1 + (recentPlays > 0 ? 12 : -5)))
        ),
      } as AiOutputMap[T];
    }

    case "compare_artists": {
      const a = str(metrics, "artistA", "Artist A");
      const b = str(metrics, "artistB", "Artist B");
      const aDays = num(metrics, "artistADays", 60);
      const bDays = num(metrics, "artistBDays", 48);
      const aBinge = num(metrics, "artistABinge", 12);
      const bBinge = num(metrics, "artistBBinge", 15);
      const aSkip = num(metrics, "artistASkipRate", 9);
      const bSkip = num(metrics, "artistBSkipRate", 14);

      const loyaltyWinner = aDays >= bDays ? a : b;
      const bingeWinner = aBinge >= bBinge ? a : b;
      const skipWinner = aSkip <= bSkip ? a : b;

      return {
        loyaltyWinner,
        bingeWinner,
        skipWinner,
        eraOverlapNote: `${a} peaks in consistent day-to-day longevity (${aDays} days), while ${b} brings sharper replay momentum (${bDays} days). Both anchor distinct moods in your archive.`,
        tasteBridge: `Together they bridge atmospheric texture with rhythmic immediacy—proof you gravitate toward detail-heavy production over disposable hooks.`,
        verdictBadge:
          loyaltyWinner === skipWinner
            ? `${loyaltyWinner} Takes the Belt`
            : "Split Decision: Mood-Dependent",
      } as AiOutputMap[T];
    }

    case "music_taste_roast": {
      const scope = str(metrics, "scope", "All Time");
      const topArtist = str(metrics, "topArtist", "your #1 artist");
      const skipRate = num(metrics, "skipRate", 14.2);
      const shufflePct = num(metrics, "shufflePct", 62);
      const minutes = Math.round(
        num(metrics, "totalMinutes", num(metrics, "totalHours", 480) * 60)
      );
      const peakHour = str(metrics, "peakHour", "4 PM");

      return {
        roastTitle: `${scope}: Emotionally Attached to the Skip Button`,
        archetype:
          shufflePct >= 60
            ? "Chaotic Mood-Jumper"
            : "Album Sequence Purist",
        brutalStats: [
          {
            label: "Total Minutes Logged",
            value: `${minutes.toLocaleString()} min`,
            jab: `Enough time to learn an instrument, yet you spent it replaying ${topArtist}.`,
          },
          {
            label: "Global Skip Rate",
            value: `${skipRate.toFixed(1)}%`,
            jab: "Your patience lasts roughly 14 seconds unless the intro slaps immediately.",
          },
          {
            label: "Shuffle Reliance",
            value: `${shufflePct.toFixed(0)}%`,
            jab:
              shufflePct >= 55
                ? "Commit to a full album tracklist challenge (impossible)."
                : `Even linear listening peaks at ${peakHour} like a well-scheduled daydream.`,
          },
        ],
        habitBadges: [
          `${topArtist} Apologist`,
          `${peakHour} Main Character`,
          skipRate > 15 ? "Chronic Intro Skipper" : "Track-Done Loyalist",
          shufflePct >= 55 ? "Shuffle Roulette" : "Sequencing Purist",
        ],
        chaosScore: Math.max(
          18,
          Math.min(96, Math.round(shufflePct * 0.65 + skipRate * 1.9))
        ),
      } as AiOutputMap[T];
    }

    case "deep_scan": {
      const ov = (metrics.overview ?? {}) as MetricsBag;
      const bl = (metrics.bingesAndLoops ?? {}) as MetricsBag;
      const sf = (metrics.sessionsAndFlow ?? {}) as MetricsBag;
      const sp = (metrics.skipPatterns ?? {}) as MetricsBag;
      const eq = (metrics.erasAndQuirks ?? {}) as MetricsBag;
      const topArtists = Array.isArray(metrics.topArtists)
        ? (metrics.topArtists as MetricsBag[])
        : [];

      const scope = str(metrics, "scope", "All Time");
      const skipRate = num(ov, "skipRatePct", 14);
      const shufflePct = num(ov, "shufflePct", 58);
      const weekdayPct = num(ov, "weekdayPct", 70);
      const weekendPct = num(ov, "weekendPct", 30);
      const discoveryPct = num(eq, "discoveryPct", 18);
      const peakHour = str(ov, "peakHour", "9 PM");
      const topArtistName = str(topArtists[0] ?? {}, "name", "Fred again..");
      const binge = (bl.topSingleDayBinge ?? null) as MetricsBag | null;
      const run = (bl.topRunItBack ?? null) as MetricsBag | null;
      const silence = (eq.longestSilence ?? null) as MetricsBag | null;
      const buried = (eq.buriedTreasureArtist ?? null) as MetricsBag | null;
      const cherry = (eq.cherryPickedAlbum ?? null) as MetricsBag | null;
      const trip = (eq.topTrip ?? null) as MetricsBag | null;
      const wrapped = (eq.wrappedBlindSpot ?? null) as MetricsBag | null;
      const sought = (bl.mostSoughtTrack ?? null) as MetricsBag | null;

      return {
        editionBadge: `Deep Scan · ${scope}`,
        headline:
          shufflePct >= 55
            ? "A Loyal Creature of Habit Disguised as a Shuffle Agent"
            : "Curated Precision With Occasional Loop-Button Chaos",
        archetype:
          skipRate > 16
            ? "Impatient Midnight Curator"
            : "Deep-Catalog Ritualist",
        archetypeTagline: `Peaks around ${peakHour} with ${topArtistName} anchoring your rotation and a ${skipRate.toFixed(1)}% skip reflex.`,
        fingerprint: [
          {
            axis: "Loyalty",
            score: Math.max(25, Math.min(96, Math.round(100 - discoveryPct * 1.4))),
          },
          {
            axis: "Discovery",
            score: Math.max(15, Math.min(95, Math.round(discoveryPct * 2.2))),
          },
          {
            axis: "Chaos",
            score: Math.max(20, Math.min(96, Math.round(shufflePct * 0.65 + skipRate * 1.6))),
          },
          {
            axis: "Patience",
            score: Math.max(20, Math.min(96, Math.round(100 - num(sp, "instantVetoPct", 30) * 0.9))),
          },
          {
            axis: "Nostalgia",
            score: Math.max(30, Math.min(95, Math.round(62 + (buried ? 22 : 0)))),
          },
        ],
        plotTwist: buried
          ? {
              badge: "Plot Twist",
              title: `${str(buried, "name", "A Former Staple")} Went From Obsession to Ghost`,
              beforeLabel: `Peak (${str(buried, "peakYear", "Earlier")})`,
              beforeValue: `${Math.round(num(buried, "priorPlays", 60))} plays`,
              afterLabel: "Last 12 Months",
              afterValue: `${Math.round(num(buried, "recentPlays", 0))} plays`,
              note: "One era ended cleanly — you moved on without looking back.",
              entityKind: "artist",
              entityName: str(buried, "name", topArtistName),
            }
          : {
              badge: "Plot Twist",
              title: "Your Shuffle Button Runs the Show — Until One Song Hits",
              beforeLabel: "Auto-Flow",
              beforeValue: `${num(sf, "passiveFlowPct", 55).toFixed(0)}%`,
              afterLabel: "On-Demand",
              afterValue: `${num(sf, "onDemandPct", 30).toFixed(0)}%`,
              note: `Despite letting autoplay carry the queue, ${str(sought ?? {}, "track", topArtistName)} kept getting manually searched.`,
              entityKind: sought ? "track" : "artist",
              entityName: str(sought ?? {}, "track", topArtistName),
            },
        anomalies: [
          {
            title: "Weekday vs. Weekend Tilt",
            category: "Rhythm",
            visualType: "split_bar",
            accent: "mint",
            primaryLabel: "Weekdays",
            primaryValue: `${weekdayPct.toFixed(0)}%`,
            secondaryLabel: "Weekend",
            secondaryValue: `${weekendPct.toFixed(0)}%`,
            percent: Math.round(weekdayPct),
            oneLiner: `Your peak hour lands around ${peakHour}, shaping your entire listening cadence.`,
            entityKind: "none",
            entityName: "",
          },
          {
            title: silence
              ? `${num(silence, "days", 12)} Days of Silence Ended Here`
              : "On-Demand Deliberation",
            category: silence ? "Comeback" : "Control",
            visualType: silence ? "before_after" : "radial_gauge",
            accent: "amber",
            primaryLabel: silence ? "Paused" : "On-Demand",
            primaryValue: silence
              ? str(silence, "pauseDate", "Pause")
              : `${num(sf, "onDemandPct", 35).toFixed(0)}%`,
            secondaryLabel: silence ? "Returned" : "Auto-Flow",
            secondaryValue: silence
              ? str(silence, "returnDate", "Return")
              : `${num(sf, "passiveFlowPct", 55).toFixed(0)}%`,
            percent: Math.round(num(sf, "onDemandPct", 35)),
            oneLiner: silence
              ? `After ${num(silence, "days", 12)} quiet days, you broke the streak with ${str(silence, "comebackTrack", "a comfort classic")}.`
              : "Share of tracks you deliberately tapped instead of letting autoplay decide.",
            entityKind: silence ? "track" : "none",
            entityName: silence ? str(silence, "comebackTrack", "") : "",
          },
          {
            title: "Instant Veto Reflex",
            category: "Skip Timing",
            visualType: "radial_gauge",
            accent: "coral",
            primaryLabel: "Under 10s",
            primaryValue: `${num(sp, "instantVetoPct", 35).toFixed(0)}%`,
            secondaryLabel: "Outro Skips",
            secondaryValue: `${num(sp, "outroSkipPct", 22).toFixed(0)}%`,
            percent: Math.round(num(sp, "instantVetoPct", 35)),
            oneLiner: `That share of your skips happens before the 10-second mark.`,
            entityKind: sp.topInstantVeto ? "track" : "none",
            entityName: sp.topInstantVeto
              ? str(sp.topInstantVeto as MetricsBag, "track", "")
              : "",
          },
          {
            title: binge ? "Unapologetic Single-Day Loop" : "One-Song Visit Habit",
            category: "Obsession",
            visualType: "stat_callout",
            accent: "amber",
            primaryLabel: binge ? str(binge, "date", "Peak Day") : "Quick Visits",
            primaryValue: binge
              ? `${Math.round(num(binge, "plays", 18))}×`
              : `${num(sf, "oneSongVisitsPct", 28).toFixed(0)}%`,
            secondaryLabel: binge ? "Artist" : "Avg Session",
            secondaryValue: binge
              ? str(binge, "artist", topArtistName)
              : `${Math.round(num(sf, "avgSessionMin", 24))} min`,
            percent: Math.min(100, Math.round(num(binge ?? {}, "plays", 18) * 3)),
            oneLiner: binge
              ? `${str(binge, "track", "One track")} was looped ${Math.round(num(binge, "plays", 18))} times in a single day.`
              : `Nearly a third of your sessions start and end with just one song.`,
            entityKind: binge ? "track" : "none",
            entityName: binge ? str(binge, "track", "") : "",
          },
          {
            title: cherry ? "Ultimate Cherry-Picked Album" : "Shuffle vs. Linear Split",
            category: "Album Habit",
            visualType: "split_bar",
            accent: "mint",
            primaryLabel: cherry ? str(cherry, "topTrack", "Top Track") : "Shuffle",
            primaryValue: cherry
              ? `${num(cherry, "topTrackSharePct", 78).toFixed(0)}%`
              : `${shufflePct.toFixed(0)}%`,
            secondaryLabel: cherry ? "Rest of Album" : "Linear",
            secondaryValue: cherry
              ? `${(100 - num(cherry, "topTrackSharePct", 78)).toFixed(0)}%`
              : `${(100 - shufflePct).toFixed(0)}%`,
            percent: Math.round(
              cherry ? num(cherry, "topTrackSharePct", 78) : shufflePct
            ),
            oneLiner: cherry
              ? `${str(cherry, "album", "This album")} basically existed in your library as a single.`
              : "How often you let shuffle scramble the sequence.",
            entityKind: cherry ? "track" : "none",
            entityName: cherry ? str(cherry, "topTrack", "") : "",
          },
        ],
        superlatives: [
          {
            award: "Top Repeat Offender",
            winner: run
              ? str(run, "track", topArtistName)
              : topArtistName,
            detail: run
              ? `${Math.round(num(run, "total", 12))} instant loops & rewinds`
              : "Unchallenged #1 anchor in your library",
            entityKind: run ? "track" : "artist",
          },
          {
            award: trip ? "Best Trip Soundtrack" : "Marathon Champion",
            winner: trip
              ? str(trip, "topTrack", topArtistName)
              : str(
                  Array.isArray(sf.longestMarathonArtists)
                    ? { a: sf.longestMarathonArtists[0] }
                    : {},
                  "a",
                  topArtistName
                ),
            detail: trip
              ? `${Math.round(num(trip, "days", 5))} days in ${str(trip, "country", "abroad")}`
              : `${Math.round(num(sf, "longestMarathonMin", 180))} min nonstop run`,
            entityKind: trip ? "track" : "artist",
          },
          {
            award:
              wrapped && wrapped.lateSurge
                ? `Wrapped ${str(wrapped, "year", "")} Late Surge`
                : "Biggest Ghosted Era",
            winner:
              wrapped && wrapped.lateSurge
                ? str(wrapped, "lateSurge", topArtistName)
                : buried
                ? str(buried, "name", topArtistName)
                : topArtistName,
            detail:
              wrapped && wrapped.lateSurge
                ? "Crashed the Top 5 after mid-November"
                : "Still waiting for its nostalgic comeback",
            entityKind: wrapped && wrapped.lateSurge ? "track" : "artist",
          },
        ],
      } as AiOutputMap[T];
    }

    case "next_obsession":
    default: {
      const seed = str(metrics, "seedLabel", "your top rotation");
      return {
        recommendations: [
          {
            artist: "Overmono",
            track: "Good Lies",
            matchScore: 95,
            whyItFits: `Pairs the kinetic groove and vocal chop intimacy of ${seed} with crisp late-night sub-bass.`,
            vibeTags: ["Kinetic", "Nocturnal", "Detail-Rich"],
          },
          {
            artist: "Sault",
            track: "Wildfires",
            matchScore: 91,
            whyItFits: `Warm, unhurried rhythm section that balances immediate replayability with long-term loyalty.`,
            vibeTags: ["Soulful", "Minimalist", "Replayable"],
          },
          {
            artist: "Sampha",
            track: "Spirit 2.0",
            matchScore: 89,
            whyItFits: `Percussive texture shifts reward active headphone listening around your peak hours.`,
            vibeTags: ["Textural", "Introspective", "Warm"],
          },
          {
            artist: "Nia Archives",
            track: "Baianá",
            matchScore: 85,
            whyItFits: `A high-energy counterweight to prevent burnout in your heavier repeat-binge playlists.`,
            vibeTags: ["Upbeat", "Breakbeat", "Fresh"],
          },
        ],
      } as AiOutputMap[T];
    }
  }
}
