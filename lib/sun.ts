import { getTimes } from "suncalc";
import { DEFAULT_HOME, TZ } from "./constants";
import { zoneFor } from "./zone";

export { DEFAULT_HOME, TZ };

export type Home = { lat: number; lon: number };
export type Kind = "sunset" | "sunrise";

export type SunDay = {
  kind: Kind;
  /** The time zone of the place, for showing its times. */
  tz: string;
  /** YYYY-MM-DD in that time zone. */
  date: string;
  /** The official sunset or sunrise. */
  time: Date;
  /** Civil twilight: when it is properly dark after a sunset, or first usable light before a sunrise. */
  twilight: Date;
};

export function parseKind(value: string | undefined | null): Kind | undefined {
  return value === "sunrise" || value === "sunset" ? value : undefined;
}

export function isYmd(value: string | undefined | null): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);
}

export function todayYmd(now: Date = new Date(), tz: string = TZ): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
}

/** Sunset or sunrise at a place on a given date. */
export function sunDay(at: Home, kind: Kind, date: string): SunDay {
  const [y, m, d] = date.split("-").map(Number);
  // Midday at that place, so SunCalc returns that calendar day's times: about 17:00 UTC in the eastern US, 12:00 in Spain.
  const noon = new Date(Date.UTC(y, m - 1, d, 12) - (at.lon / 15) * 3600000);
  const tz = zoneFor(at);
  const pick = (p: Home) => {
    const t = getTimes(noon, p.lat, p.lon);
    return kind === "sunset" ? { time: t.sunset, twilight: t.dusk } : { time: t.sunrise, twilight: t.dawn };
  };
  const t = pick(at);
  if (t.time && t.twilight) return { kind, tz, date, time: t.time, twilight: t.twilight };
  // Far north or south there can be no sunset at all. Fall back to the default home area.
  const f = pick(DEFAULT_HOME);
  return { kind, tz, date, time: f.time as Date, twilight: f.twilight as Date };
}

/** Clock time with AM/PM, for example "4:40 PM". */
export function clockAp(d: Date, tz: string = TZ): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d).replace(/\u202f/g, " ");
}

/** Clock time on its own, for example "4:40". */
export function clock(d: Date, tz?: string): string {
  return clockAp(d, tz).replace(/\s?[AP]M$/i, "");
}

export function ampm(d: Date, tz?: string): string {
  return clockAp(d, tz).slice(-2);
}

export function dayLabel(date: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00Z`));
}

/** "Today", "Tomorrow", or the weekday. */
export function dayWord(date: string, style: "short" | "long" = "long", now: Date = new Date(), tz?: string): string {
  const n = daysBetween(todayYmd(now, tz), date);
  if (n === 0) return "Today";
  if (n === 1 && style === "long") return "Tomorrow";
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: style }).format(new Date(`${date}T12:00:00Z`));
}

/** The query string that keeps a link on the same sunset or sunrise. */
export function whenQuery(sun: { kind: Kind; date: string }): string {
  return `?k=${sun.kind}&d=${sun.date}`;
}

export function parseHome(cookieValue: string | undefined): Home {
  if (cookieValue) {
    const [lat, lon] = cookieValue.split(",").map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  return { lat: DEFAULT_HOME.lat, lon: DEFAULT_HOME.lon };
}
