# Wavelength

A client-side, privacy-first **Spotify Extended Streaming History Analyzer** built with Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, `motion/react`, Recharts, `jszip`, IndexedDB, `@google/genai`, and Zod v4.

## Features

- **100% Local Parsing:** Drop your Spotify `.zip` export or audio `.json` files directly in the browser. Files are unzipped and aggregated inside a Web Worker and persisted in IndexedDB. `ip_addr`, `incognito_mode`, and `offline` fields are stripped immediately on read.
- **Core Analytics:**
  - **Overview:** Listening time (in minutes), play counts, streaks, Top Artists & Tracks, and monthly telemetry.
  - **Obsessions:** Single-day binges, True Loyalty Score (unique days played), first listen timeline, and buried treasures.
  - **Habits:** Daily listening heatmap, 24-hour clock, day-of-week matrix, shuffle vs. linear gauge, and skip graveyard.
  - **Timeline:** Animated cumulative Artist Racing Bar Chart and interactive Life Eras timeline.
  - **Deep Cuts:** Marathon sessions explorer, playback pairs, Run It Back loops/rewinds, on-demand vs. passive plays, travel eras, longest silence & comeback track, album purist vs. cherry-picker, discography depth, discovery vs. comfort ratio, weekly artist variety, skip timing, attention span over time, Wrapped Blind Spot, and duplicate release splits.
- **Exclude Songs & Artists:** Queue multiple song or artist removals/restores, apply them in a single recalculation, and export a cleaned `.zip` of your JSON files.
- **Artwork & Portraits:** Zero-key server proxy (`/api/artwork`) using Spotify oEmbed, iTunes Search fallback, and Deezer artist search with two-layer memory + IndexedDB caching and monogram fallbacks.
- **AI Studio:** Structured visual insight cards powered by Gemini (`@google/genai` + Zod v4 `z.toJSONSchema()`), including a full-history **Deep Scan** data-magazine report. Works in **Demo Mode** or simulated preview when `GEMINI_API_KEY` is unset.

## Getting Started

```bash
npm install
cp .env.example .env.local
# Optional: add GEMINI_API_KEY to enable live AI Studio insights
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and drop your Spotify Extended Streaming History archive, or click **Explore Demo Mode**.

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | No | — | Enables live Gemini responses in AI Studio. |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model used by `/api/ai/insight`. |

## Scripts

- `npm run dev` — Start local dev server (Turbopack)
- `npm run build` — Production build
- `npm run typecheck` — Run `tsc --noEmit`
