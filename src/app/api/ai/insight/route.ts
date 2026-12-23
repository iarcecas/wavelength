import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  AI_SCHEMA_MAP,
  getCleanJsonSchema,
  templateIdSchema,
  type TemplateId,
} from "@/lib/aiSchemas";
import { buildMockAiPayload } from "@/lib/aiMockPayloads";

const MAX_METRIC_KEYS = 40;
const BLOCKED_KEYS = ["ip_addr", "incognito", "offline", "events", "rawrecords"];

function sanitizeValue(val: unknown, depth: number): unknown {
  if (depth > 3) return undefined;
  if (
    typeof val === "string" ||
    typeof val === "number" ||
    typeof val === "boolean" ||
    val === null
  ) {
    return val;
  }
  if (Array.isArray(val)) {
    return val
      .slice(0, 12)
      .map((item) => sanitizeValue(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  if (typeof val === "object") {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(val as Record<string, unknown>).slice(0, 24);
    for (const k of keys) {
      const lower = k.toLowerCase();
      if (BLOCKED_KEYS.some((b) => lower.includes(b)) || lower === "ip") {
        continue;
      }
      const cleanVal = sanitizeValue(
        (val as Record<string, unknown>)[k],
        depth + 1
      );
      if (cleanVal !== undefined) out[k] = cleanVal;
    }
    return out;
  }
  return undefined;
}

function sanitizeMetrics(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const obj = input as Record<string, unknown>;

  // Hard privacy guard: reject raw event arrays
  if ("events" in obj && Array.isArray(obj.events)) return null;

  const clean: Record<string, unknown> = {};
  const keys = Object.keys(obj).slice(0, MAX_METRIC_KEYS);
  for (const key of keys) {
    const lower = key.toLowerCase();
    if (BLOCKED_KEYS.some((b) => lower.includes(b)) || lower === "ip") {
      continue;
    }
    const cleanVal = sanitizeValue(obj[key], 1);
    if (cleanVal !== undefined) {
      clean[key] = cleanVal;
    }
  }
  return clean;
}

function buildPrompt(
  templateId: TemplateId,
  metrics: Record<string, unknown>
): string {
  const statsJson = JSON.stringify(metrics, null, 2);

  const sharedRules = `You are a sharp, witty music-telemetry analyst writing structured UI cards for a Spotify listening history app.
Rules:
- Ground every claim in the exact numbers provided below.
- Be punchy, editorial, and concise—no prose walls or filler.
- Infer musical vibes/genres from artist/track knowledge without mentioning APIs.
- Respond strictly matching the requested JSON schema.

Pre-aggregated listener metrics:
${statsJson}`;

  switch (templateId) {
    case "deep_scan":
      return `${sharedRules}\n\nTask: Act as an editorial music-data magazine designer running a full-history Deep Scan. Study the entire dossier for the funniest, weirdest, and most surprising real trends, contradictions, or listening quirks.
Requirements:
- "fingerprint": exact 5 axes ("Loyalty", "Discovery", "Chaos", "Patience", "Nostalgia") scored 0-100 from the data.
- "plotTwist": the single biggest contradiction or sudden shift across years/habits. Set entityKind ("artist" | "track" | "none") and copy the exact entityName string from the dossier when applicable.
- "anomalies": 4 to 6 distinct cards. VARY visualType across "split_bar", "before_after", "radial_gauge", and "stat_callout" so the bento grid looks visually rich. Keep "oneLiner" <= 140 chars. Always supply percent (0-100) for split_bar / radial_gauge cards. Copy exact artist or track names into entityName (never combine artist+track in entityName; put just the track name for "track" and artist name for "artist").
- "superlatives": exactly 3 fun award badges using exact winner names from the dossier so they link to artwork and detail drawers.`;
    case "artist_deep_dive":
      return `${sharedRules}\n\nTask: Produce an Artist Deep-Dive card diagnosing the listener's relationship with this artist, their peak era, loyalty score (1-100), 3 similar-vibe artists, and a playful roast line.`;
    case "song_autopsy":
      return `${sharedRules}\n\nTask: Produce a Song Relationship Autopsy card with a 3-stage emotional arc (discovery, peak, now), skip diagnosis, best listening time, scores (replayability, burnoutRisk, nostalgia 0-100), and a memorable one-liner.`;
    case "stop_listening":
      return `${sharedRules}\n\nTask: Explain why the listener likely stopped playing this artist or track recently, list concrete evidence chips, and give a comebackProbability (0-100).`;
    case "compare_artists":
      return `${sharedRules}\n\nTask: Compare Artist A and Artist B head-to-head. Name the exact artist name strings for loyaltyWinner (more unique days), bingeWinner (higher single-day binge), and skipWinner (lower skip rate). Add eraOverlapNote, tasteBridge, and a punchy verdictBadge.`;
    case "music_taste_roast":
      return `${sharedRules}\n\nTask: Roast the listener's music taste affectionately based on the aggregate stats. Include a roastTitle, archetype, exactly 3 brutalStats ({label, value, jab}), habitBadges, and chaosScore (0-100).`;
    case "next_obsession":
      return `${sharedRules}\n\nTask: Recommend exactly 4 real songs/artists tailored to the seed artist or top rotation. Provide matchScore (0-100), concise whyItFits, and 2-4 vibeTags per recommendation.`;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Explicit privacy rejection for raw payloads
    if (body && ("events" in body || "rawRecords" in body)) {
      return NextResponse.json(
        { error: "Raw event arrays are not accepted. Send compact aggregates only." },
        { status: 400 }
      );
    }

    const templateParsed = templateIdSchema.safeParse(body?.templateId);
    if (!templateParsed.success) {
      return NextResponse.json(
        { error: "Invalid insight templateId." },
        { status: 400 }
      );
    }
    const templateId = templateParsed.data;
    const isDemoMode = body?.isDemoMode === true;

    const cleanMetrics = sanitizeMetrics(body?.metrics);
    if (!cleanMetrics) {
      return NextResponse.json(
        { error: "Invalid metrics payload." },
        { status: 400 }
      );
    }

    const schema = AI_SCHEMA_MAP[templateId];
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey || isDemoMode) {
      const mockPayload = buildMockAiPayload(templateId, cleanMetrics);
      const validated = schema.parse(mockPayload);
      return NextResponse.json({
        data: validated,
        isMock: true,
        model: isDemoMode ? "demo-mode" : "simulated-no-key",
      });
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: buildPrompt(templateId, cleanMetrics),
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: getCleanJsonSchema(schema),
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Model returned an empty response." },
        { status: 502 }
      );
    }

    const parsedJson = JSON.parse(rawText);
    const validated = schema.parse(parsedJson);

    return NextResponse.json({
      data: validated,
      isMock: false,
      model,
    });
  } catch (err) {
    console.error("AI insight route error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate structured insight.",
      },
      { status: 500 }
    );
  }
}
