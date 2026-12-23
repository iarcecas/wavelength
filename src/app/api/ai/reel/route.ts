import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  HighlightReelAiStorySchema,
  buildMockReelStory,
} from "@/lib/reelSchemas";

const BLOCKED_KEYS = ["ip_addr", "incognito", "offline", "events", "rawrecords"];

function sanitizeObject(input: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (
    typeof input === "string" ||
    typeof input === "number" ||
    typeof input === "boolean" ||
    input === null
  ) {
    return input;
  }
  if (Array.isArray(input)) {
    return input
      .slice(0, 24)
      .map((item) => sanitizeObject(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (BLOCKED_KEYS.some((b) => lower.includes(b)) || lower === "ip") {
        continue;
      }
      const clean = sanitizeObject(v, depth + 1);
      if (clean !== undefined) out[k] = clean;
    }
    return out;
  }
  return undefined;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      stats?: unknown;
      isDemo?: boolean;
    };

    if (!body?.stats || typeof body.stats !== "object") {
      return NextResponse.json(
        { error: "Missing stats payload." },
        { status: 400 }
      );
    }

    const rawStats = body.stats as Record<string, unknown>;
    if ("events" in rawStats && Array.isArray(rawStats.events)) {
      return NextResponse.json(
        { error: "Raw event arrays are not accepted." },
        { status: 400 }
      );
    }

    const sanitized = sanitizeObject(rawStats) as Record<string, unknown>;
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey || body.isDemo) {
      const fallback = buildMockReelStory(
        sanitized as Parameters<typeof buildMockReelStory>[0]
      );
      return NextResponse.json({
        story: fallback,
        isMock: true,
        reason: body.isDemo ? "demo_mode" : "missing_api_key",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

    const prompt = `You are the Creative Director for "Wavelength", producing an artsy, minimal, high-impact Spotify Wrapped experience.

STRICT RULE: NO PARAGRAPHS. Keep every text field ultra-short and punchy (poster-art captions, NOT prose):
1. "archetype":
   - "title": 2–3 word bold archetype (e.g. "Nocturnal Repeater", "Album Loyalist").
   - "badge": 1–2 word uppercase stamp (e.g. "AFTER HOURS").
   - "explanation": ONE short 5–8 word caption max (no multi-sentence text).
   - "traits": 3 ultra-short chips (2–3 words each).
2. "musicalEras": 3–4 chapters:
   - "name": 2–3 evocative words.
   - "periodLabel": short date/month range.
   - "mood": 1–2 word vibe.
   - "soundtrackNote": 3–6 words max (e.g. "Macklemore & midnight hooks").
3. "vibeSynthesis":
   - "summary": 4–6 word poetic aura tagline (NOT a paragraph).
   - "subgenres": 4–5 crisp tags.
   - "themes": 3 short mood tags.
   - "tempoVibe": 2–3 words (e.g. "Upbeat · 118 BPM").
   - "languages": 1–3 languages.
4. "anomalyRoast":
   - "headline": 1 punchy 5–8 word zinger.
   - "roastParagraph": 1 short 6–10 word follow-up line (never a paragraph).
   - "callouts": 2–3 items with short "label" (2–3 words), "stat" (2–4 words), and "quip" (4–7 words max).
5. "closingTagline": 4–7 word mic-drop sign-off.

Ground everything strictly in this telemetry JSON:
${JSON.stringify(sanitized)}`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(HighlightReelAiStorySchema),
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Empty response from Gemini.");
    }

    const parsed = HighlightReelAiStorySchema.parse(JSON.parse(rawText));
    return NextResponse.json({
      story: parsed,
      isMock: false,
    });
  } catch (err) {
    console.error("AI Highlight Reel error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate Highlight Reel narrative.",
      },
      { status: 500 }
    );
  }
}
