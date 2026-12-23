export function formatDurationCompact(ms: number): string {
  const totalMinutes = Math.round(ms / 60000);
  return `${totalMinutes.toLocaleString()} min`;
}

export function formatHours(ms: number): number {
  return ms / 3600000;
}

export function formatMinutes(ms: number): number {
  return Math.round(ms / 60000);
}

export function formatDays(ms: number): string {
  const days = ms / 86400000;
  if (days >= 10) return `${days.toFixed(1)} days`;
  return `${days.toFixed(2)} days`;
}

export function formatSeconds(ms: number): string {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

export function formatDateShort(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate.length === 10 ? `${isoOrDate}T12:00:00Z` : isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTimeShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
}

export function formatLocalDateTimeShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatLocalTimeShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatIsoWeekLabel(
  isoWeek: string | null | undefined,
  style: "short" | "shortNoYear" | "long" = "long"
): string {
  if (!isoWeek) return "—";
  const match = /^(\d{4})-W(\d{2})$/.exec(isoWeek);
  if (!match) return isoWeek;
  const year = Number(match[1]);
  const week = Number(match[2]);
  // ISO week 1 always contains Jan 4; find Monday of week 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7; // Mon=1..Sun=7
  const week1Monday = new Date(jan4.getTime() - (jan4Day - 1) * 86_400_000);
  const monday = new Date(week1Monday.getTime() + (week - 1) * 7 * 86_400_000);

  if (style === "shortNoYear") {
    return monday.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  if (style === "short") {
    const mon = monday.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return `${mon} '${String(monday.getUTCFullYear()).slice(2)}`;
  }
  return `Week of ${monday.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })}`;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatMonthLabel(monthStr: string | null | undefined): string {
  if (!monthStr || monthStr.length < 7) return "—";
  const [y, m] = monthStr.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] ?? m} ${y}`;
}

export function formatMonthShort(monthStr: string): string {
  if (!monthStr || monthStr.length < 7) return monthStr;
  const [y, m] = monthStr.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] ?? m} '${y.slice(2)}`;
}

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return "12 AM";
  if (h === 12) return "12 PM";
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function formatReasonLabel(reason: string): string {
  const map: Record<string, string> = {
    trackdone: "Track Finished",
    fwdbtn: "Next Button",
    backbtn: "Back Button",
    clickrow: "Clicked Track",
    playbtn: "Play Button",
    endplay: "Ended Early",
    logout: "Logged Out",
    unexpected_exit_while_paused: "Closed (Paused)",
    unexpected_exit: "App Closed",
    appload: "App Launch",
    trackerror: "Track Error",
    remote: "Remote Control",
    persisted: "Resumed Session",
    unknown: "Unknown",
    not_applicable: "Unknown",
  };
  const key = reason.toLowerCase().trim();
  if (map[key]) return map[key];
  return reason
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function hashColor(input: string): string {
  const palette = [
    "#22E58B",
    "#38BDF8",
    "#A78BFA",
    "#F5A623",
    "#FF6B6B",
    "#34D399",
    "#60A5FA",
    "#F472B6",
    "#FBBF24",
    "#2DD4BF",
    "#818CF8",
    "#FB923C",
  ];
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}
