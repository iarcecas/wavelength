import type { HighlightReelCompositionProps } from "@/lib/reelSchemas";

export interface PosterTheme {
  id: string;
  label: string;
  bg: string;
  mistBottom: string;
  rippleStops: [string, string, string, string, string];
  text: string;
  muted: string;
}

export const POSTER_THEMES: PosterTheme[] = [
  {
    id: "violet-thermal",
    label: "Violet Thermal",
    bg: "#131218",
    mistBottom: "rgba(108, 78, 198, 0.44)",
    rippleStops: ["#4C2A85", "#3B82F6", "#F0F9FF", "#A3E635", "#FACC15"],
    text: "#C8C6FF",
    muted: "#9E9CD6",
  },
  {
    id: "solar-thermal",
    label: "Solar Thermal",
    bg: "#151114",
    mistBottom: "rgba(217, 119, 6, 0.34)",
    rippleStops: ["#7C2D12", "#EA580C", "#FEF08A", "#FACC15", "#F59E0B"],
    text: "#FDE68A",
    muted: "#D6C596",
  },
  {
    id: "ice-thermal",
    label: "Ice Thermal",
    bg: "#0E1318",
    mistBottom: "rgba(56, 189, 248, 0.34)",
    rippleStops: ["#1E3A8A", "#2563EB", "#E0F2FE", "#38BDF8", "#67E8F9"],
    text: "#BAE6FD",
    muted: "#8EB8D1",
  },
  {
    id: "mint-thermal",
    label: "Mint Thermal",
    bg: "#0F1512",
    mistBottom: "rgba(34, 229, 139, 0.28)",
    rippleStops: ["#064E3B", "#10B981", "#ECFDF5", "#A3E635", "#22E58B"],
    text: "#A7F3D0",
    muted: "#86BCA4",
  },
];

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

export function downloadPosterPng(
  props: HighlightReelCompositionProps,
  theme: PosterTheme
) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Matte charcoal canvas
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // Top liquid iridescent chrome ripples
  ctx.save();
  const rGrad = ctx.createLinearGradient(0, 0, W, 560);
  theme.rippleStops.forEach((color, idx) => {
    rGrad.addColorStop(idx / (theme.rippleStops.length - 1), color);
  });
  ctx.lineCap = "round";
  ctx.filter = "blur(18px)";
  ctx.strokeStyle = rGrad;
  ctx.lineWidth = 95;
  ctx.beginPath();
  ctx.moveTo(-120, 210);
  ctx.bezierCurveTo(180, -30, 380, 380, 620, 120);
  ctx.bezierCurveTo(840, -90, 990, 260, 1200, 70);
  ctx.stroke();

  ctx.lineWidth = 70;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-120, 420);
  ctx.bezierCurveTo(220, 210, 400, 560, 660, 310);
  ctx.bezierCurveTo(870, 110, 1020, 440, 1200, 270);
  ctx.stroke();
  ctx.restore();

  // Dark fade under ripples into matte charcoal
  const fade = ctx.createLinearGradient(0, 380, 0, 820);
  fade.addColorStop(0, "rgba(19, 18, 24, 0)");
  fade.addColorStop(1, theme.bg);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 380, W, 460);

  // Soft bottom violet/thermal mist
  const mist = ctx.createRadialGradient(W / 2, H, 40, W / 2, H, 980);
  mist.addColorStop(0, theme.mistBottom);
  mist.addColorStop(1, "transparent");
  ctx.fillStyle = mist;
  ctx.fillRect(0, H - 1050, W, 1050);

  const fontSans =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif';

  // Top outlined rectangular badge
  const topLabel = `WAVELENGTH`;
  ctx.font = `800 26px ${fontSans}`;
  const badgeW = ctx.measureText(topLabel).width + 52;
  ctx.strokeStyle = `${theme.text}66`;
  ctx.lineWidth = 2;
  ctx.strokeRect((W - badgeW) / 2, 110, badgeW, 54);
  ctx.fillStyle = theme.text;
  ctx.textAlign = "center";
  ctx.fillText(topLabel, W / 2, 146);

  // Hero artist name & archetype
  const topArtist = props.topArtists[0];
  ctx.fillStyle = "#FAFAFA";
  ctx.font = `900 78px ${fontSans}`;
  ctx.fillText(
    truncateText(ctx, (topArtist?.name ?? "—").toUpperCase(), W - 160),
    W / 2,
    800
  );

  ctx.fillStyle = theme.muted;
  ctx.font = `600 32px ${fontSans}`;
  ctx.fillText(props.aiStory.archetype.title, W / 2, 858);

  // Open 2x2 stat grid (Card 2 style, zero boxes)
  const items = [
    { value: props.totalMinutes.toLocaleString(), label: "Minutes" },
    { value: props.totalPlays.toLocaleString(), label: "Plays" },
    { value: props.uniqueArtists.toLocaleString(), label: "Artists" },
    { value: `${props.longestStreakDays}`, label: "Day Streak" },
  ];
  items.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = col === 0 ? W * 0.29 : W * 0.71;
    const cy = 1090 + row * 240;

    ctx.fillStyle = theme.text;
    ctx.font = `900 104px ${fontSans}`;
    ctx.fillText(item.value, cx, cy);

    ctx.fillStyle = theme.muted;
    ctx.font = `600 32px ${fontSans}`;
    ctx.fillText(item.label, cx, cy + 48);
  });

  // Dotted divider + #1 Song line
  const topTrack = props.topTracks[0];
  ctx.save();
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = `${theme.text}44`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(140, 1465);
  ctx.lineTo(W - 140, 1465);
  ctx.stroke();
  ctx.restore();

  if (topTrack) {
    ctx.fillStyle = theme.muted;
    ctx.font = `600 28px ${fontSans}`;
    ctx.fillText("Top song", W / 2, 1540);
    ctx.fillStyle = theme.text;
    ctx.font = `800 44px ${fontSans}`;
    ctx.fillText(
      truncateText(ctx, topTrack.name.toUpperCase(), W - 200),
      W / 2,
      1598
    );
    ctx.fillStyle = theme.muted;
    ctx.font = `600 26px ${fontSans}`;
    ctx.fillText(`${topTrack.plays.toLocaleString()} plays`, W / 2, 1644);
  }

  // Closing tagline & understated footer
  ctx.fillStyle = theme.text;
  ctx.font = `700 28px ${fontSans}`;
  ctx.fillText(
    truncateText(ctx, props.aiStory.closingTagline, W - 200),
    W / 2,
    1748
  );

  ctx.textAlign = "left";
  ctx.fillStyle = theme.muted;
  ctx.font = `700 24px ${fontSans}`;
  ctx.fillText("Wavelength", 84, H - 72);

  ctx.textAlign = "right";
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText(`WRAPPED · ${props.periodLabel.toUpperCase()}`, W - 84, H - 72);

  const link = document.createElement("a");
  const safePeriod = (props.periodLabel || "all-time")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  link.download = `wavelength-wrapped-${safePeriod}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
