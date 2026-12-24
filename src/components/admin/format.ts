import { site } from "@/content/site";

const time = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: site.timeZone, ...options });
const clock = time({ hour: "2-digit", minute: "2-digit" });
const day = time({ day: "numeric", month: "short" });
const full = time({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const formatClock = (at: number) => clock.format(at);
export const formatDay = (at: number) => day.format(at);
export const formatTime = (at: number) => full.format(at);

/** "45 s", "12 min", "3 h 5 min", "6 d 2 h" */
export function formatDuration(ms: number) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  return hours % 24 ? `${Math.floor(hours / 24)} d ${hours % 24} h` : `${hours / 24} d`;
}

export function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (bytes >= 1000 && i < units.length - 1) {
    bytes /= 1000;
    i++;
  }
  return `${bytes >= 100 || i === 0 ? Math.round(bytes) : bytes.toFixed(1)} ${units[i]}`;
}

/** Never rounds up to 100%: that would hide an outage. */
export const formatUptime = (share: number | null) =>
  share === null ? "No data" : share === 1 ? "100%" : `${(Math.floor(share * 10_000) / 100).toFixed(2)}%`;

const units = {
  ms: (v: number) => `${Math.round(v).toLocaleString("en")} ms`,
  percent: (v: number) => `${v < 10 && v % 1 ? v.toFixed(1) : Math.round(v)}%`,
  rate: (v: number) => `${formatBytes(v)}/s`,
};
export type Unit = keyof typeof units;
export const formatValue = (value: number, unit: Unit) => units[unit](value);
