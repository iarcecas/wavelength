# Wavelength

Privacy-first, client-side **Spotify Extended Streaming History Analyzer** with interactive telemetry, smooth motion, zero-key artwork, and structured AI insights.

**Stack:** Next.js 16 (Turbopack) · React 19 · Tailwind CSS v4 · `motion/react` · Recharts · `jszip` · IndexedDB · `@google/genai` · Zod v4

---

## Views

| Tab | What's Inside |
| --- | --- |
| **Overview** | Listening time (minutes), plays, streaks, Top Artists & Tracks, monthly chart |
| **Obsessions** | Single-day binges, True Loyalty Score, first listen timeline, buried treasures |
| **Habits** | Daily heatmap, 24-hour clock, weekday/weekend split, shuffle gauge, skip graveyard |
| **Timeline** | Artist racing bar chart & 4-per-row connected **Life Eras** flow graph |
| **Deep Cuts** | Sessions explorer (adjustable `1–180m` gap), playback pairs, Run It Back, travel eras (manual home country + merged multi-day trips), longest silence, album depth, plays/track ratio, discovery vs. comfort, weekly variety, skip timing, attention span, Wrapped Blind Spot |
| **AI Studio** | Structured Gemini insight cards & full-history **Deep Scan** report (works in Demo/preview mode without an API key) |

## Highlights

- **Local & Private:** Unzips and aggregates inside a Web Worker, persists to IndexedDB, and strips `ip_addr`, `incognito_mode`, and `offline` immediately.
- **Entity Telemetry Drawer:** Click any artist or track for `#X` timeline rank, streaks, skip timing, next-up pair, sparkline, and one-click AI Studio launch. Plain-English hover tooltips explain metrics throughout.
- **Batch Exclusions:** Remove/restore multiple songs or artists, apply once to recalculate, and export a cleaned `.zip`.
- **Auto-Merged Releases & Artwork:** Duplicate URIs merge automatically. Album art and artist portraits load lazily via `/api/artwork` (Spotify oEmbed, iTunes, Deezer) with memory + IndexedDB caching.

## Quick Start

```bash
npm install
cp .env.example .env.local # Optional: add GEMINI_API_KEY
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and drop your Spotify `.zip` / `.json` files, or click **Explore Demo Mode**.

## Env Vars

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | — |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` |

## Scripts

`npm run dev` · `npm run build` · `npm run typecheck`
