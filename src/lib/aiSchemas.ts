import { z } from "zod";

export const templateIdSchema = z.enum([
  "deep_scan",
  "artist_deep_dive",
  "song_autopsy",
  "stop_listening",
  "compare_artists",
  "music_taste_roast",
  "next_obsession",
]);

export type TemplateId = z.infer<typeof templateIdSchema>;

export interface AiLaunchRequest {
  templateId: TemplateId;
  primaryKey?: string;
  secondaryKey?: string;
  entityKind?: "artist" | "track";
}

// 1. Artist Deep-Dive Card
export const artistDeepDiveSchema = z.object({
  archetypeBadge: z.string(),
  relationshipStatus: z.enum([
    "Ride or Die",
    "Seasonal Obsession",
    "Fading Flame",
    "Comfort Rotation",
    "Recent Spark",
  ]),
  headline: z.string(),
  phaseTags: z.array(z.string()).min(2).max(5),
  peakObsessionCallout: z.string(),
  loyaltyScore: z.number().int().min(1).max(100),
  similarVibeArtists: z.array(z.string()).length(3),
  roastLine: z.string(),
});
export type ArtistDeepDiveOutput = z.infer<typeof artistDeepDiveSchema>;

// 2. Song Relationship Autopsy
export const songAutopsySchema = z.object({
  statusBadge: z.string(),
  emotionalArc: z.object({
    discovery: z.string(),
    peak: z.string(),
    now: z.string(),
  }),
  skipDiagnosis: z.string(),
  bestTimeFit: z.string(),
  scores: z.object({
    replayability: z.number().int().min(0).max(100),
    burnoutRisk: z.number().int().min(0).max(100),
    nostalgia: z.number().int().min(0).max(100),
  }),
  oneLiner: z.string(),
});
export type SongAutopsyOutput = z.infer<typeof songAutopsySchema>;

// 3. Why Did I Stop Listening?
export const stopListeningSchema = z.object({
  dropOffBadge: z.string(),
  declineSummary: z.string(),
  evidenceChips: z.array(z.string()).min(2).max(5),
  comebackProbability: z.number().int().min(0).max(100),
});
export type StopListeningOutput = z.infer<typeof stopListeningSchema>;

// 4. Compare Two Artists
export const compareArtistsSchema = z.object({
  loyaltyWinner: z.string(),
  bingeWinner: z.string(),
  skipWinner: z.string(),
  eraOverlapNote: z.string(),
  tasteBridge: z.string(),
  verdictBadge: z.string(),
});
export type CompareArtistsOutput = z.infer<typeof compareArtistsSchema>;

// 5. Music Taste Roast
export const musicTasteRoastSchema = z.object({
  roastTitle: z.string(),
  archetype: z.string(),
  brutalStats: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        jab: z.string(),
      })
    )
    .length(3),
  habitBadges: z.array(z.string()).min(2).max(5),
  chaosScore: z.number().int().min(0).max(100),
});
export type MusicTasteRoastOutput = z.infer<typeof musicTasteRoastSchema>;

// 6. Next Obsession Finder
export const nextObsessionSchema = z.object({
  recommendations: z
    .array(
      z.object({
        artist: z.string(),
        track: z.string(),
        matchScore: z.number().int().min(0).max(100),
        whyItFits: z.string(),
        vibeTags: z.array(z.string()).min(2).max(4),
      })
    )
    .length(4),
});
export type NextObsessionOutput = z.infer<typeof nextObsessionSchema>;

// 7. Full-History Deep Scan (Editorial Data Magazine)
export const deepScanSchema = z.object({
  editionBadge: z.string(),
  headline: z.string(),
  archetype: z.string(),
  archetypeTagline: z.string(),
  fingerprint: z
    .array(
      z.object({
        axis: z.enum([
          "Loyalty",
          "Discovery",
          "Chaos",
          "Patience",
          "Nostalgia",
        ]),
        score: z.number().int().min(0).max(100),
      })
    )
    .length(5),
  plotTwist: z.object({
    badge: z.string(),
    title: z.string(),
    beforeLabel: z.string(),
    beforeValue: z.string(),
    afterLabel: z.string(),
    afterValue: z.string(),
    note: z.string(),
    entityKind: z.enum(["artist", "track", "none"]),
    entityName: z.string(),
  }),
  anomalies: z
    .array(
      z.object({
        title: z.string(),
        category: z.string(),
        visualType: z.enum([
          "split_bar",
          "before_after",
          "radial_gauge",
          "stat_callout",
        ]),
        accent: z.enum(["mint", "amber", "coral"]),
        primaryLabel: z.string(),
        primaryValue: z.string(),
        secondaryLabel: z.string(),
        secondaryValue: z.string(),
        percent: z.number().int().min(0).max(100),
        oneLiner: z.string(),
        entityKind: z.enum(["artist", "track", "none"]),
        entityName: z.string(),
      })
    )
    .min(4)
    .max(6),
  superlatives: z
    .array(
      z.object({
        award: z.string(),
        winner: z.string(),
        detail: z.string(),
        entityKind: z.enum(["artist", "track", "none"]),
      })
    )
    .length(3),
});
export type DeepScanOutput = z.infer<typeof deepScanSchema>;

export const AI_SCHEMA_MAP = {
  deep_scan: deepScanSchema,
  artist_deep_dive: artistDeepDiveSchema,
  song_autopsy: songAutopsySchema,
  stop_listening: stopListeningSchema,
  compare_artists: compareArtistsSchema,
  music_taste_roast: musicTasteRoastSchema,
  next_obsession: nextObsessionSchema,
} as const;

export type AiOutputMap = {
  deep_scan: DeepScanOutput;
  artist_deep_dive: ArtistDeepDiveOutput;
  song_autopsy: SongAutopsyOutput;
  stop_listening: StopListeningOutput;
  compare_artists: CompareArtistsOutput;
  music_taste_roast: MusicTasteRoastOutput;
  next_obsession: NextObsessionOutput;
};

/**
 * Converts a Zod v4 schema into a clean JSON Schema using native `z.toJSONSchema()`.
 */
export function getCleanJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema) as Record<string, unknown>;
  const cleaned = { ...raw };
  delete cleaned.$schema;
  return cleaned;
}

export interface AiInsightApiResponse<T extends TemplateId = TemplateId> {
  data: AiOutputMap[T];
  isMock: boolean;
  model: string;
}
