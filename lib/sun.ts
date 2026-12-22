import { getTimes } from "suncalc";
import { DEFAULT_HOME, TZ } from "./constants";

export { DEFAULT_HOME, TZ };

export type Home = { lat: number; lon: number };

export type SunDay = {
  /** YYYY-MM-DD in the app time zone. */
  date: string;
  sunset: Date;
  /** End of civil twilight: when it is properly dark. */
  dark: Date;
  /** True when this is tomorrow, because today's sunset has already gone. */
  isTomorrow: boolean;
};

function ymdInTz(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function sunFor(date: string, home: Home): { sunset: Date; dark: Date } {
  const [y, m, d] = date.split("-").map(Number);
  // 17:00 UTC is around midday in the eastern US, so SunCalc returns that calendar day's sunset.
  const noon = new Date(Date.UTC(y, m - 1, d, 17, 0, 0));
  const times = getTimes(noon, home.lat, home.lon);
  if (times.sunset && times.dusk) return { sunset: times.sunset, dark: times.dusk };
  // Far north or south there can be no sunset at all. Fall back to the default home area.
  const fallback = getTimes(noon, DEFAULT_HOME.lat, DEFAULT_HOME.lon);
  return { sunset: fallback.sunset as Date, dark: fallback.dusk as Date };
}

export function isYmd(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** The next sunset worth planning for: today's, or tomorrow's once today's has ended. */
export function nextSunDay(home: Home, now: Date = new Date(), forDate?: string): SunDay {
  if (isYmd(forDate)) {
    return { date: forDate, ...sunFor(forDate, home), isTomorrow: false };
  }
  const today = ymdInTz(now);
  const t = sunFor(today, home);
  if (now.getTime() <= t.dark.getTime()) {
    return { date: today, ...t, isTomorrow: false };
  }
  const tomorrow = ymdInTz(new Date(now.getTime() + 24 * 3600 * 1000));
  return { date: tomorrow, ...sunFor(tomorrow, home), isTomorrow: true };
}

export function clock(d: Date): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d).replace(/\s?[AP]M$/i, "");
}

export function dayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export function parseHome(cookieValue: string | undefined): Home {
  if (cookieValue) {
    const [lat, lon] = cookieValue.split(",").map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      return { lat, lon };
    }
  }
  return { lat: DEFAULT_HOME.lat, lon: DEFAULT_HOME.lon };
}
