# Wavelength

Privacy-first, client-side **Spotify Extended Streaming History Analyzer** with interactive telemetry, an interactive Wrapped-style **Highlight Reel**, zero-key artwork & 30s audio previews, and structured AI insights.

**Stack:** Next.js 16 (Turbopack) · React 19 · Tailwind CSS v4 · `motion/react` · Recharts · `jszip` · IndexedDB · `@google/genai` · Zod v4

---

## Views

| View | What's Inside |
| --- | --- |
| **Overview** | Listening time (minutes), plays, streaks, Top Artists & Tracks, monthly chart, plain-English headline |
| **Explore → Obsessions** | Single-day binges, True Loyalty Score, first listen timeline, buried treasures |
| **Explore → Habits** | Daily heatmap, 24-hour clock, weekday/weekend split, shuffle gauge, skip graveyard |
| **Explore → Timeline** | Artist racing bar chart & 4-per-row connected **Life Eras** flow graph |
| **Explore → Deep Cuts** | Top 4 highlights upfront (Longest Silence, Sessions Explorer with adjustable `1–180m` gap, Travel Eras with manual home country & 10-day merged trips, Wrapped Blind Spot) + collapsible 9-module **More Analytics** |
| **AI Studio** | Structured Gemini insight cards & full-history **Deep Scan** report (works in Demo/preview mode without an API key) |
| **Highlight Reel** | 9-slide interactive story (matte charcoal, thermal iridescent gradients, analog film grain, periwinkle typography) with **Pick a Period**, free **30s song previews**, AI eras/archetype/roast, and downloadable `1080×1920` PNG poster |

## Highlights

- **Local & Private:** Unzips and aggregates inside a Web Worker, persists to IndexedDB, and strips `ip_addr`, `incognito_mode`, and `offline` immediately.
- **Simple / Deep Mode:** Defaults to a streamlined `Simple` view with plain-English takeaway banners; toggle `Deep` for power controls and expanded analytics.
- **Free Artwork & Previews:** Zero-key proxies for album art/artist portraits (`/api/artwork` — Spotify oEmbed, iTunes, Deezer) and 30s song previews (`/api/preview` — iTunes, Deezer) with caching.
- **Entity Telemetry Drawer:** Click any artist or track for `#X` timeline rank, streaks, skip timing, next-up pair, sparkline, and one-click AI Studio launch.
- **Batch Exclusions:** Remove/restore multiple songs or artists via the settings popover, apply once to recalculate, and export a cleaned `.zip`.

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

## To-Do

- [ ] **In-app song previews:** Play 30s song previews throughout the app (leaderboards, cards, and entity drawer), not just in the Highlight Reel.
- [ ] **Highlighted AI answers:** Format text-heavy AI responses with semantic highlights (e.g., red for drops like `-25%`, green for positive stats) plus bold, italics, and underlining for faster scanning.

## Scripts

`npm run dev` · `npm run build` · `npm run typecheck`
