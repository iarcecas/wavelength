import type {
  SanitizedMusicEvent,
  SanitizedRawSpotifyRecord,
  StoredJsonFile,
} from "@/types/spotify";
import type { NonMusicStats, UserListeningSummaryV1 } from "@/types/summary";
import { buildUserListeningSummary, sanitizeRawRecord } from "@/lib/aggregator";

interface DemoArtistSeed {
  name: string;
  album: string;
  tracks: string[];
  eraPeak: number; // 0..1 position across timeline
  eraSpread: number;
  baseWeight: number;
  skipBias: number; // 0..1
  buried?: boolean; // heavy early, near-zero last 12 months
}

const DEMO_ARTISTS: DemoArtistSeed[] = [
  {
    name: "Fred again..",
    album: "Actual Life 3",
    tracks: ["Delilah (pull me out of this)", "Danielle (smile on my face)", "Clara (the night is dark)", "Marea (we've lost dancing)", "ten"],
    eraPeak: 0.72,
    eraSpread: 0.25,
    baseWeight: 1.45,
    skipBias: 0.08,
  },
  {
    name: "Tame Impala",
    album: "Currents",
    tracks: ["Let It Happen", "The Less I Know The Better", "Eventually", "Borderline", "New Person, Same Old Mistakes"],
    eraPeak: 0.25,
    eraSpread: 0.35,
    baseWeight: 1.35,
    skipBias: 0.09,
  },
  {
    name: "Frank Ocean",
    album: "Blonde",
    tracks: ["Nights", "Self Control", "Pink + White", "Ivy", "Chanel"],
    eraPeak: 0.45,
    eraSpread: 0.42,
    baseWeight: 1.3,
    skipBias: 0.06,
  },
  {
    name: "Radiohead",
    album: "In Rainbows",
    tracks: ["Weird Fishes / Arpeggi", "Nude", "Jigsaw Falling Into Place", "Reckoner", "Everything In Its Right Place"],
    eraPeak: 0.38,
    eraSpread: 0.4,
    baseWeight: 1.15,
    skipBias: 0.11,
  },
  {
    name: "SZA",
    album: "SOS",
    tracks: ["Kill Bill", "Snooze", "Good Days", "Blind", "Love Galore"],
    eraPeak: 0.65,
    eraSpread: 0.28,
    baseWeight: 1.25,
    skipBias: 0.12,
  },
  {
    name: "Kaytranada",
    album: "BUBBA",
    tracks: ["10%", "LITE SPOTS", "You're The One", "GLOWED UP", "Intimidated"],
    eraPeak: 0.58,
    eraSpread: 0.32,
    baseWeight: 1.05,
    skipBias: 0.1,
  },
  {
    name: "Daft Punk",
    album: "Random Access Memories",
    tracks: ["Instant Crush", "Digital Love", "Touch", "One More Time", "Something About Us"],
    eraPeak: 0.5,
    eraSpread: 0.5,
    baseWeight: 1.0,
    skipBias: 0.09,
  },
  {
    name: "Phoebe Bridgers",
    album: "Punisher",
    tracks: ["Kyoto", "Motion Sickness", "I Know The End", "Scott Street", "Garden Song"],
    eraPeak: 0.22,
    eraSpread: 0.18,
    baseWeight: 1.15,
    skipBias: 0.14,
    buried: true,
  },
  {
    name: "Kendrick Lamar",
    album: "good kid, m.A.A.d city",
    tracks: ["Money Trees", "N95", "PRIDE.", "Count Me Out", "Luther"],
    eraPeak: 0.85,
    eraSpread: 0.3,
    baseWeight: 1.35,
    skipBias: 0.13,
  },
  {
    name: "Arctic Monkeys",
    album: "AM",
    tracks: ["Do I Wanna Know?", "505", "R U Mine?", "Why'd You Only Call Me When You're High?", "Body Paint"],
    eraPeak: 0.15,
    eraSpread: 0.16,
    baseWeight: 1.1,
    skipBias: 0.16,
    buried: true,
  },
  {
    name: "Khruangbin",
    album: "Con Todo El Mundo",
    tracks: ["Time (You and I)", "Maria También", "White Gloves", "People Everywhere", "Evan Finds the Third Room"],
    eraPeak: 0.52,
    eraSpread: 0.36,
    baseWeight: 0.9,
    skipBias: 0.07,
  },
  {
    name: "Jamie xx",
    album: "In Colour",
    tracks: ["Loud Places", "Gosh", "Baddy On The Floor", "Sleep Sound", "Treat Each Other Right"],
    eraPeak: 0.88,
    eraSpread: 0.25,
    baseWeight: 0.95,
    skipBias: 0.1,
  },
  {
    name: "Charli xcx",
    album: "BRAT",
    tracks: ["360", "Von dutch", "Apple", "Track 10", "Guess"],
    eraPeak: 0.82,
    eraSpread: 0.18,
    baseWeight: 1.0,
    skipBias: 0.22,
  },
  {
    name: "Beach House",
    album: "Depression Cherry",
    tracks: ["Space Song", "Silver Soul", "Myth", "PPP", "Lazuli"],
    eraPeak: 0.3,
    eraSpread: 0.2,
    baseWeight: 0.85,
    skipBias: 0.1,
    buried: true,
  },
  {
    name: "Parcels",
    album: "Parcels",
    tracks: ["Tieduprightnow", "Overnight", "Lightenup", "Somethinggreater", "Gamesofluck"],
    eraPeak: 0.62,
    eraSpread: 0.3,
    baseWeight: 0.82,
    skipBias: 0.11,
  },
  {
    name: "The Strokes",
    album: "The New Abnormal",
    tracks: ["The Adults Are Talking", "Selfless", "Ode To The Mets", "Reptilia", "Someday"],
    eraPeak: 0.18,
    eraSpread: 0.22,
    baseWeight: 0.92,
    skipBias: 0.19,
    buried: true,
  },
  {
    name: "Four Tet",
    album: "Three",
    tracks: ["Baby", "Two Thousand and Seventeen", "Lush", "Loved", "Daydream Repeat"],
    eraPeak: 0.76,
    eraSpread: 0.3,
    baseWeight: 0.78,
    skipBias: 0.09,
  },
  {
    name: "Men I Trust",
    album: "Oncle Jazz",
    tracks: ["Show Me How", "Lauren", "Norton Commander", "Numb", "Sugar"],
    eraPeak: 0.42,
    eraSpread: 0.35,
    baseWeight: 0.75,
    skipBias: 0.12,
  },
  {
    name: "Tyler, The Creator",
    album: "IGOR",
    tracks: ["EARFQUAKE", "GONE, GONE / THANK YOU", "See You Again", "SWEET / I THOUGHT YOU WANTED TO DANCE", "St. Chroma"],
    eraPeak: 0.9,
    eraSpread: 0.28,
    baseWeight: 0.95,
    skipBias: 0.18,
  },
  {
    name: "Bonobo",
    album: "Migration",
    tracks: ["Kerala", "Cirrus", "No Reason", "Rosewood", "Linked"],
    eraPeak: 0.48,
    eraSpread: 0.38,
    baseWeight: 0.68,
    skipBias: 0.08,
  },
  {
    name: "Marfa",
    album: "Daisy",
    tracks: ["Daisy", "Sunset Tape", "Open Window", "Blue Motel"],
    eraPeak: 0.94,
    eraSpread: 0.15,
    baseWeight: 0.62,
    skipBias: 0.1,
  },
  {
    name: "Mk.gee",
    album: "Two Star & The Dream Police",
    tracks: ["Alesis", "Are You Looking Up", "ROCKMAN", "DNM", "Dream Police"],
    eraPeak: 0.91,
    eraSpread: 0.16,
    baseWeight: 0.85,
    skipBias: 0.07,
  },
];

// Deterministic PRNG (Mulberry32) so Demo Mode looks consistent across reloads
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemoDataset(): {
  summary: UserListeningSummaryV1;
  storedFiles: StoredJsonFile[];
} {
  const rand = mulberry32(42_2026);
  const startMs = Date.parse("2022-01-03T08:00:00Z");
  const endMs = Date.parse("2026-10-24T22:00:00Z");
  const totalSpan = endMs - startMs;
  const recentCutoff = endMs - 365 * 86_400_000;

  // Define a clear 19-day silence window in early 2025 for Longest Silence
  const silenceStartMs = Date.parse("2025-02-02T22:00:00Z");
  const silenceEndMs = Date.parse("2025-02-21T19:15:00Z");

  // Define contiguous Travel Era windows away from home country CA
  const travelWindows: Array<{
    code: string;
    startMs: number;
    endMs: number;
    artistName: string;
    album: string;
    tracks: string[];
  }> = [
    {
      code: "US",
      startMs: Date.parse("2023-08-10T00:00:00Z"),
      endMs: Date.parse("2023-08-15T23:59:59Z"),
      artistName: "Khruangbin",
      album: "Con Todo El Mundo",
      tracks: ["Time (You and I)", "Maria También", "White Gloves"],
    },
    {
      code: "GB",
      startMs: Date.parse("2024-05-04T00:00:00Z"),
      endMs: Date.parse("2024-05-12T23:59:59Z"),
      artistName: "Fred again..",
      album: "Actual Life 3",
      tracks: ["Delilah (pull me out of this)", "Marea (we've lost dancing)", "ten"],
    },
    {
      code: "JP",
      startMs: Date.parse("2025-10-03T00:00:00Z"),
      endMs: Date.parse("2025-10-14T23:59:59Z"),
      artistName: "Mk.gee",
      album: "Two Star & The Dream Police",
      tracks: ["Alesis", "Are You Looking Up", "Dream Police"],
    },
  ];
  // A brief 1-day blip (4 plays) to demonstrate the "Hide brief blips" toggle
  const blipStartMs = Date.parse("2024-09-18T11:00:00Z");

  const getCountryAt = (tsMs: number): string => {
    for (const tw of travelWindows) {
      if (tsMs >= tw.startMs && tsMs <= tw.endMs) return tw.code;
    }
    return "CA";
  };

  const platforms = ["iOS", "iOS", "iOS", "Desktop", "Desktop", "Web Player", "Android", "not_applicable"];
  const startReasons = ["clickrow", "clickrow", "trackdone", "trackdone", "trackdone", "trackdone", "playbtn", "fwdbtn", "appload", "backbtn"];

  const nonMusic: NonMusicStats = {
    podcastPlays: 0,
    podcastMs: 0,
    audiobookPlays: 0,
    audiobookMs: 0,
  };
  const events: SanitizedMusicEvent[] = [];
  const rawRecords: SanitizedRawSpotifyRecord[] = [];
  let totalRawRows = 0;

  const pushRec = (rec: SanitizedRawSpotifyRecord) => {
    totalRawRows += 1;
    rawRecords.push(rec);
    const sanitized = sanitizeRawRecord(rec, nonMusic);
    if (sanitized) events.push(sanitized);
  };

  // Duplicate URI variants for clean split showcase
  const dupVariants: Record<string, Array<{ uri: string; album: string }>> = {
    "Tame Impala||Let It Happen": [
      { uri: "spotify:track:demo_tame_letithappen_album", album: "Currents" },
      { uri: "spotify:track:demo_tame_letithappen_single", album: "Let It Happen (Single)" },
      { uri: "spotify:track:demo_tame_letithappen_deluxe", album: "Currents B-Sides & Remixes" },
    ],
    "Frank Ocean||Nights": [
      { uri: "spotify:track:demo_frank_nights_album", album: "Blonde" },
      { uri: "spotify:track:demo_frank_nights_clean", album: "Blonde (Clean Edition)" },
    ],
    "Fred again..||Delilah (pull me out of this)": [
      { uri: "spotify:track:demo_fred_delilah_al3", album: "Actual Life 3" },
      { uri: "spotify:track:demo_fred_delilah_single", album: "Delilah (Single)" },
    ],
    "Radiohead||Weird Fishes / Arpeggi": [
      { uri: "spotify:track:demo_radio_weirdfishes_ir", album: "In Rainbows" },
      { uri: "spotify:track:demo_radio_weirdfishes_disk2", album: "In Rainbows (Collectors)" },
    ],
  };

  const pickArtist = (t: number, tsMs: number): DemoArtistSeed => {
    const weights: number[] = [];
    let sum = 0;
    for (const a of DEMO_ARTISTS) {
      if (a.buried && tsMs >= recentCutoff) {
        weights.push(0);
        continue;
      }
      const dist = (t - a.eraPeak) / a.eraSpread;
      const w = a.baseWeight * (0.2 + Math.exp(-0.5 * dist * dist));
      weights.push(w);
      sum += w;
    }
    let r = rand() * sum;
    for (let i = 0; i < DEMO_ARTISTS.length; i++) {
      r -= weights[i];
      if (r <= 0) return DEMO_ARTISTS[i];
    }
    return DEMO_ARTISTS[0];
  };

  const hourWeights = [
    0.7, 0.35, 0.15, 0.1, 0.1, 0.2, 0.45, 0.9,
    1.5, 1.9, 2.0, 2.1, 2.2, 2.3, 2.5, 2.8,
    3.1, 3.0, 2.7, 2.4, 2.6, 2.8, 2.3, 1.4,
  ];
  const hourSum = hourWeights.reduce((a, b) => a + b, 0);
  const pickHour = (): number => {
    let r = rand() * hourSum;
    for (let h = 0; h < 24; h++) {
      r -= hourWeights[h];
      if (r <= 0) return h;
    }
    return 18;
  };

  const TARGET_MUSIC_ROWS = 13800;
  for (let i = 0; i < TARGET_MUSIC_ROWS; i++) {
    const u = rand();
    const progress = 0.08 * u + 0.92 * Math.pow(u, 0.92);
    const baseTs = startMs + progress * totalSpan;
    const d = new Date(baseTs);
    d.setUTCHours(pickHour(), Math.floor(rand() * 60), Math.floor(rand() * 60), 0);
    const tsMs = d.getTime();
    if (tsMs > endMs) continue;
    // Keep the intentional Longest Silence window completely quiet
    if (tsMs > silenceStartMs && tsMs < silenceEndMs) continue;

    const year = d.getUTCFullYear();
    const artist = pickArtist(progress, tsMs);
    const trackIdx = Math.floor(Math.pow(rand(), 1.35) * artist.tracks.length);
    const trackName = artist.tracks[Math.min(trackIdx, artist.tracks.length - 1)];

    // Varied skip timings (Instant Veto <10s, Mid-Track Bail 10-90s, Outro Skip >=90s)
    const isSkipped = rand() < artist.skipBias;
    let msPlayed: number;
    let reasonEnd: string;
    if (isSkipped) {
      const sr = rand();
      if (sr < 0.42) {
        msPlayed = Math.round(2200 + rand() * 7200); // Instant Veto
      } else if (sr < 0.78) {
        msPlayed = Math.round(14000 + rand() * 68000); // Mid-Track Bail
      } else {
        msPlayed = Math.round(110000 + rand() * 95000); // Outro Skipper
      }
      reasonEnd = rand() < 0.8 ? "fwdbtn" : "endplay";
    } else {
      // Subtle downward trend in average play length from 2022 -> 2026
      const yearAdj = (year - 2022) * 5500;
      msPlayed = Math.max(95000, Math.round(165000 + rand() * 145000 - yearAdj));
      reasonEnd = rand() < 0.92 ? "trackdone" : "clickrow";
    }

    const dupKey = `${artist.name}||${trackName}`;
    const variants = dupVariants[dupKey];
    let uri = `spotify:track:demo_${artist.name.replace(/\W/g, "").slice(0, 8)}_${trackIdx}`;
    let album = artist.album;
    if (variants) {
      const v = variants[Math.floor(Math.pow(rand(), 1.3) * variants.length)];
      uri = v.uri;
      album = v.album;
    }

    const reasonStart =
      startReasons[Math.floor(rand() * startReasons.length)];

    pushRec({
      ts: d.toISOString(),
      platform: platforms[Math.floor(rand() * platforms.length)],
      ms_played: msPlayed,
      conn_country: getCountryAt(tsMs),
      master_metadata_track_name: trackName,
      master_metadata_album_artist_name: artist.name,
      master_metadata_album_album_name: album,
      spotify_track_uri: uri,
      episode_name: null,
      episode_show_name: null,
      spotify_episode_uri: null,
      audiobook_title: null,
      audiobook_uri: null,
      audiobook_chapter_uri: null,
      audiobook_chapter_title: null,
      reason_start: reasonStart,
      reason_end: reasonEnd,
      shuffle: rand() < 0.58,
      // Simulate historical 2022 export logging skipped=false even on fwdbtn
      skipped: year <= 2022 ? false : isSkipped && rand() < 0.85,
    });
  }

  // Inject memorable comeback track right after the 19-day silence window
  pushRec({
    ts: new Date(silenceEndMs).toISOString(),
    platform: "iOS",
    ms_played: 307000,
    conn_country: "CA",
    master_metadata_track_name: "Nights",
    master_metadata_album_artist_name: "Frank Ocean",
    master_metadata_album_album_name: "Blonde",
    spotify_track_uri: "spotify:track:demo_frank_nights_album",
    reason_start: "clickrow",
    reason_end: "trackdone",
    shuffle: false,
    skipped: false,
  });

  // Inject rich Travel Era tracks inside each trip + 1 brief blip
  for (const tw of travelWindows) {
    let cursor = tw.startMs + 6 * 3600 * 1000;
    let idx = 0;
    while (cursor < tw.endMs - 3600 * 1000) {
      const tr = tw.tracks[idx % tw.tracks.length];
      pushRec({
        ts: new Date(cursor).toISOString(),
        platform: "iOS",
        ms_played: 215000,
        conn_country: tw.code,
        master_metadata_track_name: tr,
        master_metadata_album_artist_name: tw.artistName,
        master_metadata_album_album_name: tw.album,
        spotify_track_uri: `spotify:track:demo_${tw.artistName.replace(/\W/g, "").slice(0, 8)}_${idx % tw.tracks.length}`,
        reason_start: idx % 3 === 0 ? "clickrow" : "trackdone",
        reason_end: "trackdone",
        shuffle: false,
        skipped: false,
      });
      cursor += Math.round((4 + rand() * 8) * 3600 * 1000);
      idx += 1;
    }
  }
  // Brief blip in France (4 plays, <2 days)
  for (let b = 0; b < 4; b++) {
    pushRec({
      ts: new Date(blipStartMs + b * 240000).toISOString(),
      platform: "iOS",
      ms_played: 195000,
      conn_country: "FR",
      master_metadata_track_name: "Instant Crush",
      master_metadata_album_artist_name: "Daft Punk",
      master_metadata_album_album_name: "Random Access Memories",
      spotify_track_uri: "spotify:track:demo_DaftPunk_0",
      reason_start: "clickrow",
      reason_end: "trackdone",
      shuffle: false,
      skipped: false,
    });
  }

  // Inject marathon sessions with sequential Album Purist runs & Auto-Flow pairs
  const marathons: Array<{ start: string; artist: string; album: string; tracks: string[]; loops: number }> = [
    {
      start: "2024-06-14T15:00:00Z",
      artist: "Radiohead",
      album: "In Rainbows",
      tracks: ["Weird Fishes / Arpeggi", "Nude", "Jigsaw Falling Into Place", "Reckoner", "Everything In Its Right Place"],
      loops: 7,
    },
    {
      start: "2025-11-08T18:00:00Z",
      artist: "Mk.gee",
      album: "Two Star & The Dream Police",
      tracks: ["Alesis", "Are You Looking Up", "ROCKMAN", "DNM", "Dream Police"],
      loops: 6,
    },
    {
      start: "2023-03-19T14:00:00Z",
      artist: "Frank Ocean",
      album: "Blonde",
      tracks: ["Nights", "Self Control", "Pink + White", "Ivy", "Chanel"],
      loops: 5,
    },
  ];
  for (const m of marathons) {
    let cursor = Date.parse(m.start);
    for (let loop = 0; loop < m.loops; loop++) {
      for (let ti = 0; ti < m.tracks.length; ti++) {
        const ms = 210000 + Math.floor(rand() * 45000);
        cursor += ms + 8000;
        const tName = m.tracks[ti];
        const dupKey = `${m.artist}||${tName}`;
        const v0 = dupVariants[dupKey]?.[0];
        pushRec({
          ts: new Date(cursor).toISOString(),
          platform: "Desktop",
          ms_played: ms,
          conn_country: "CA",
          master_metadata_track_name: tName,
          master_metadata_album_artist_name: m.artist,
          master_metadata_album_album_name: v0?.album ?? m.album,
          spotify_track_uri:
            v0?.uri ?? `spotify:track:demo_${m.artist.replace(/\W/g, "").slice(0, 8)}_${ti}`,
          reason_start: loop === 0 && ti === 0 ? "clickrow" : "trackdone",
          reason_end: "trackdone",
          shuffle: false,
          skipped: false,
        });
      }
    }
  }

  // Inject Run It Back consecutive loops & backbtn rewinds
  const loopCursorBase = Date.parse("2026-04-12T17:00:00Z");
  for (let k = 0; k < 14; k++) {
    pushRec({
      ts: new Date(loopCursorBase + k * 215000).toISOString(),
      platform: "iOS",
      ms_played: 210000,
      conn_country: "CA",
      master_metadata_track_name: "Delilah (pull me out of this)",
      master_metadata_album_artist_name: "Fred again..",
      master_metadata_album_album_name: "Actual Life 3",
      spotify_track_uri: "spotify:track:demo_fred_delilah_al3",
      reason_start: k % 3 === 0 ? "backbtn" : "trackdone",
      reason_end: "trackdone",
      shuffle: false,
      skipped: false,
    });
  }

  // Inject late-Nov / Dec surging tracks for Wrapped Blind Spot (2024 & 2025)
  const lateSurges = [
    { year: "2024", artist: "Charli xcx", album: "BRAT", track: "360", count: 95 },
    { year: "2024", artist: "Tyler, The Creator", album: "IGOR", track: "St. Chroma", count: 80 },
    { year: "2025", artist: "Marfa", album: "Daisy", track: "Daisy", count: 110 },
    { year: "2025", artist: "Jamie xx", album: "In Colour", track: "Baddy On The Floor", count: 88 },
  ];
  for (const s of lateSurges) {
    let cursor = Date.parse(`${s.year}-11-18T12:00:00Z`);
    for (let k = 0; k < s.count; k++) {
      cursor += Math.round((4 + rand() * 8) * 3600 * 1000);
      if (cursor > Date.parse(`${s.year}-12-30T22:00:00Z`)) break;
      pushRec({
        ts: new Date(cursor).toISOString(),
        platform: "iOS",
        ms_played: 205000,
        conn_country: "CA",
        master_metadata_track_name: s.track,
        master_metadata_album_artist_name: s.artist,
        master_metadata_album_album_name: s.album,
        spotify_track_uri: `spotify:track:demo_${s.artist.replace(/\W/g, "").slice(0, 8)}_0`,
        reason_start: k % 2 === 0 ? "clickrow" : "trackdone",
        reason_end: "trackdone",
        shuffle: false,
        skipped: false,
      });
    }
  }

  // Inject memorable single-day binges
  const bingeSpecs = [
    { date: "2024-06-14", artist: "Fred again..", album: "Actual Life 3", track: "Delilah (pull me out of this)", count: 18, ms: 251000 },
    { date: "2023-02-18", artist: "SZA", album: "SOS", track: "Kill Bill", count: 23, ms: 153900 },
    { date: "2025-11-08", artist: "Mk.gee", album: "Two Star & The Dream Police", track: "Alesis", count: 16, ms: 199000 },
    { date: "2022-09-22", artist: "Frank Ocean", album: "Blonde", track: "Nights", count: 16, ms: 307000 },
    { date: "2026-04-12", artist: "Kendrick Lamar", album: "good kid, m.A.A.d city", track: "Money Trees", count: 16, ms: 386000 },
  ];
  for (const b of bingeSpecs) {
    for (let k = 0; k < b.count; k++) {
      const hour = 9 + Math.floor((k / b.count) * 12);
      const min = (k * 7) % 60;
      const dupKey = `${b.artist}||${b.track}`;
      const v0 = dupVariants[dupKey]?.[0];
      pushRec({
        ts: `${b.date}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00Z`,
        platform: "iOS",
        ms_played: b.ms,
        conn_country: "CA",
        master_metadata_track_name: b.track,
        master_metadata_album_artist_name: b.artist,
        master_metadata_album_album_name: v0?.album ?? b.album,
        spotify_track_uri:
          v0?.uri ?? `spotify:track:demo_${b.artist.replace(/\W/g, "").slice(0, 8)}_0`,
        reason_start: "clickrow",
        reason_end: "trackdone",
        shuffle: false,
        skipped: false,
      });
    }
  }

  // Inject podcasts & audiobooks for metadata badges
  for (let i = 0; i < 142; i++) {
    pushRec({
      ts: new Date(startMs + rand() * totalSpan).toISOString(),
      ms_played: Math.round(900000 + rand() * 2700000),
      episode_name: `Episode ${i + 1}`,
      episode_show_name: "Song Exploder",
      master_metadata_track_name: null,
      master_metadata_album_artist_name: null,
    });
  }
  for (let i = 0; i < 24; i++) {
    pushRec({
      ts: new Date(startMs + rand() * totalSpan).toISOString(),
      ms_played: Math.round(1200000 + rand() * 3200000),
      audiobook_title: "Creative Selection",
      master_metadata_track_name: null,
      master_metadata_album_artist_name: null,
    });
  }

  // Guarantee a realistic 47-day streak in summer 2025
  const streakStart = Date.parse("2025-07-01T14:00:00Z");
  for (let d = 0; d < 47; d++) {
    pushRec({
      ts: new Date(streakStart + d * 86_400_000).toISOString(),
      platform: "iOS",
      ms_played: 215000,
      conn_country: "CA",
      master_metadata_track_name: "Delilah (pull me out of this)",
      master_metadata_album_artist_name: "Fred again..",
      master_metadata_album_album_name: "Actual Life 3",
      spotify_track_uri: "spotify:track:demo_fred_delilah_al3",
      reason_start: "playbtn",
      reason_end: "trackdone",
      shuffle: true,
      skipped: false,
    });
  }

  const summary = buildUserListeningSummary({
    events,
    nonMusic,
    totalRawRows,
    sourceName: "Demo Dataset (2022–2026)",
    isDemo: true,
    excludedTracks: [],
  });
  const storedFiles: StoredJsonFile[] = [
    {
      name: "Streaming_History_Audio_Demo_2022-2026.json",
      jsonText: JSON.stringify(rawRecords),
    },
  ];
  return { summary, storedFiles };
}

export function generateDemoSummary(): UserListeningSummaryV1 {
  return generateDemoDataset().summary;
}
