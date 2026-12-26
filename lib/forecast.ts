import { destination, type LatLon } from "./geo";
import { sunAt } from "./horizon";
import { HOUR, getJson } from "./net";
import { clock, daysBetween, todayYmd, type SunDay } from "./sun";

/**
 * Sunset quality, first version.
 *
 * A colorful sunset needs a "canvas" of mid and high cloud overhead, a clear
 * gap low in the west for the light to get under it, and reasonably clean air.
 * This turns those into a 0-100 score and a plain word. The weights are a
 * starting guess and get tuned against the ratings people send in.
 */
export type Level = "dud" | "good" | "great" | "magic";

export type Factor = { key: string; label: string; value: string; points: number; max: number; note: string };

export type SkyIcon = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export type Weather = { icon: SkyIcon; label: string; tempF: number; feelsF: number; windMph: number; rain: number; cloud: number };

/** One half hour around the event, for the timeline. */
export type Moment = { time: Date; altitude: number; cloud: number; rain: number; tempF: number };

export type Forecast = {
  /** True beyond three days out: our own score only, shown as a hint rather than a rating. */
  early: boolean;
  /** One plain sentence about the sky. */
  sentence: string;
  weather: Weather | null;
  moments: Moment[];
  score: number;
  level: Level;
  word: string;
  headline: string;
  factors: Factor[];
  updated: string;
  hourLabel: string;
  /** Our own 0-100 score, before blending with any outside forecast. */
  ours: number;
  /** Sunsethue's 0-100 score, when a key is set and the service answered. */
  sunsethue: number | null;
};

type Hourly = { time: string[]; [k: string]: (number | null)[] | string[] };

function hourIndex(h: Hourly, when: Date, tz: string): number {
  // Open-Meteo returns local times like 2026-12-21T16:00. Find the hour the sunset falls in.
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  return h.time.indexOf(fmt.format(new Date(Math.floor(when.getTime() / 3600000) * 3600000)).replace(" ", "T"));
}

/** The value at the sunset minute, blended between the hours either side. */
function valueAt(h: Hourly | undefined, k: string, when: Date, tz: string): number | null {
  if (!h?.time) return null;
  const i = hourIndex(h, when, tz);
  if (i < 0) return null;
  const list = h[k] as (number | null)[] | undefined;
  const a = list?.[i];
  const b = list?.[i + 1];
  if (typeof a !== "number") return typeof b === "number" ? b : null;
  if (typeof b !== "number") return a;
  return a + (b - a) * ((when.getTime() % 3600000) / 3600000);
}

/** 1 inside [lo, hi], fading to 0 at `zeroLo` and `zeroHi`. */
export function band(x: number, zeroLo: number, lo: number, hi: number, zeroHi: number): number {
  if (x >= lo && x <= hi) return 1;
  if (x < lo) return Math.max(0, (x - zeroLo) / (lo - zeroLo));
  return Math.max(0, (zeroHi - x) / (zeroHi - hi));
}

export function levelFor(score: number): { level: Level; word: string } {
  if (score >= 85) return { level: "magic", word: "Magic" };
  if (score >= 65) return { level: "great", word: "Great" };
  if (score >= 40) return { level: "good", word: "Good" };
  return { level: "dud", word: "Dud" };
}

/**
 * Sunsethue's own quality forecast, as a second opinion. Switched on by setting
 * SUNSETHUE_API_KEY in the project's environment variables.
 */
async function sunsethueScore(at: LatLon, sunset: Date, kind: SunDay["kind"], tz: string): Promise<number | null> {
  const key = process.env.SUNSETHUE_API_KEY;
  if (!key) return null;
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(sunset);
  // The service forecasts on a 0.25 degree grid, so snapping to it gives the same answer
  // while letting everyone in the area share one lookup and stay inside the daily quota.
  const snap = (v: number) => (Math.round(v * 4) / 4).toFixed(2);
  try {
    const res = await fetch(`https://api.sunsethue.com/event?latitude=${snap(at.lat)}&longitude=${snap(at.lon)}&date=${date}&type=${kind}`, {
      headers: { "x-api-key": key, Accept: "application/json" },
      next: { revalidate: 3 * HOUR },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn(`Sunsethue answered ${res.status} for ${date}`);
      return null;
    }
    const data = (await res.json()) as { data?: { quality?: number } };
    const q = data.data?.quality;
    if (typeof q !== "number") return null;
    // The service reports quality from 0 to 1.
    return Math.round(Math.max(0, Math.min(1, q)) * 100);
  } catch {
    return null;
  }
}

/** The words for a score. Far-off days only get a hint. */
export function hintFor(score: number): string {
  return score >= 65 ? "Promising" : score >= 40 ? "Maybe" : "Unlikely";
}

function skyIcon(code: number | null, cloud: number, rain: number): { icon: SkyIcon; label: string } {
  if (code != null && code >= 95) return { icon: "storm", label: "Storms" };
  if (code != null && ((code >= 71 && code <= 77) || code === 85 || code === 86)) return { icon: "snow", label: "Snow" };
  if ((code != null && code >= 51) || rain >= 60) return { icon: "rain", label: "Rain" };
  if (code === 45 || code === 48) return { icon: "fog", label: "Fog" };
  if (cloud < 25) return { icon: "clear", label: "Clear" };
  if (cloud < 70) return { icon: "partly", label: "Partly cloudy" };
  return { icon: "cloudy", label: "Cloudy" };
}

/** Days this far out are beyond what Sunsethue covers and beyond what cloud forecasts can promise. */
const FULL_DAYS = 3;

export async function getForecast(at: LatLon, day: SunDay, now: Date = new Date()): Promise<Forecast | null> {
  const { kind, time: sunset, tz } = day;
  const word = kind;
  const early = daysBetween(todayYmd(now, tz), day.date) > FULL_DAYS;
  const az = sunAt(sunset, at).azimuth;
  // The light arrives low from beyond the horizon, so cloud along the sun's path matters as
  // much as cloud overhead. Three points out toward the sun, not one.
  const path = [60, 130, 250].map((km) => destination(at, az, km * 1000));
  const vars = "cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,relative_humidity_2m,precipitation_probability,cloud_cover,temperature_2m,apparent_temperature,wind_speed_10m,weather_code";
  const base = (ps: LatLon[], v: string) => `https://api.open-meteo.com/v1/forecast?latitude=${ps.map((p) => p.lat.toFixed(1)).join(",")}&longitude=${ps.map((p) => p.lon.toFixed(1)).join(",")}&hourly=${v}&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=${encodeURIComponent(tz)}&forecast_days=9`;
  const [here, away, air, hue] = await Promise.all([
    getJson<{ hourly: Hourly }>(base([at], vars), HOUR),
    getJson<{ hourly: Hourly }[]>(base(path, "cloud_cover_low,cloud_cover_mid"), HOUR),
    getJson<{ hourly: Hourly }>(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${at.lat.toFixed(1)}&longitude=${at.lon.toFixed(1)}&hourly=aerosol_optical_depth&timezone=${encodeURIComponent(tz)}&forecast_days=5`, HOUR),
    early ? null : sunsethueScore(at, sunset, kind, tz),
  ]);
  const h = here?.hourly;
  if (!h?.time || hourIndex(h, sunset, tz) < 0) return null;
  const low = valueAt(h, "cloud_cover_low", sunset, tz);
  const mid = valueAt(h, "cloud_cover_mid", sunset, tz);
  const high = valueAt(h, "cloud_cover_high", sunset, tz);
  // Missing cloud data must not read as a clear sky.
  if (low == null || mid == null || high == null) return null;
  const rain = valueAt(h, "precipitation_probability", sunset, tz) ?? 0;
  const humidity = valueAt(h, "relative_humidity_2m", sunset, tz) ?? 60;
  const visKm = (valueAt(h, "visibility", sunset, tz) ?? 20000) / 1000;
  const mean = (k: string): number | null => {
    const v = (Array.isArray(away) ? away : []).map((p) => valueAt(p.hourly, k, sunset, tz)).filter((n): n is number => n != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const westLow = mean("cloud_cover_low");
  const westMid = mean("cloud_cover_mid");
  const aod = valueAt(air?.hourly, "aerosol_optical_depth", sunset, tz);

  const canvasCover = Math.min(100, high * 0.6 + mid * 0.8);
  // The best skies have cloud at more than one height. One layer alone, or a solid sheet of high cloud, scores lower.
  const layered = high >= 15 && mid >= 10;
  const canvas = band(canvasCover, 0, 30, 65, 100) * (high > 90 && mid < 10 ? 0.45 : layered ? 1 : 0.65);
  const blockLocal = 1 - band(low, -1, 0, 25, 80);
  const westBlockCover = westLow == null ? low : Math.min(100, westLow + (westMid ?? 0) * 0.3);
  const gap = band(westBlockCover, -1, 0, 30, 85);
  const dry = 1 - Math.min(1, rain / 70);
  const clarity = (aod == null ? 0.7 : band(aod, -0.2, 0.05, 0.25, 0.7)) * 0.5 + band(humidity, 0, 20, 60, 95) * 0.3 + Math.min(1, visKm / 20) * 0.2;

  const side = kind === "sunset" ? "west" : "east";
  const factors: Factor[] = [
    {
      key: "canvas",
      label: "Cloud to catch the color",
      value: `${Math.round(high)}% high · ${Math.round(mid)}% mid`,
      points: Math.round(canvas * 45),
      max: 45,
      note: canvasCover < 10 ? `Almost no high cloud. A clean, simple ${kind} with little color overhead.` : canvasCover > 85 ? "A thick deck. Color only if it breaks." : layered ? "Cloud at two heights: the mix that lights up pink and orange." : "Some cloud to catch color, but only at one height.",
    },
    {
      key: "gap",
      label: `Clear gap in the ${side}`,
      value: westLow == null ? "no data" : `${Math.round(westLow)}% low cloud toward the sun`,
      points: Math.round(gap * 25),
      max: 25,
      note: gap > 0.7 ? "The sun's light has a clear path in under the clouds." : gap > 0.35 ? `Some cloud low in the ${side} may cut the light off.` : "Low cloud toward the sun is likely to block the light.",
    },
    {
      key: "low",
      label: "Low cloud over you",
      value: `${Math.round(low)}% low cloud`,
      points: Math.round((1 - blockLocal) * 12),
      max: 12,
      note: low < 25 ? "Little low cloud in the way." : low < 60 ? "Patchy low cloud. It can hide the best part." : "Mostly overcast down low.",
    },
    {
      key: "air",
      label: "Clear air",
      value: `${aod == null ? "haze n/a" : "haze " + aod.toFixed(2)} · ${Math.round(humidity)}% humidity · ${Math.round(visKm)} km visibility`,
      points: Math.round(clarity * 12),
      max: 12,
      note: clarity > 0.7 ? "Clean air keeps the colors sharp." : "Haze or damp air will soften the colors.",
    },
    {
      key: "rain",
      label: "Staying dry",
      value: `${Math.round(rain)}% chance of rain`,
      points: Math.round(dry * 6),
      max: 6,
      note: rain < 20 ? "Dry." : rain < 50 ? "A shower is possible." : `Rain is likely around ${kind}.`,
    },
  ];
  let score = factors.reduce((s, f) => s + f.points, 0);
  // A completely blocked sky caps the score whatever else looks good.
  if (gap < 0.15 || blockLocal > 0.85) score = Math.min(score, 28);
  if (rain >= 70) score = Math.min(score, 25);
  score = Math.max(0, Math.min(100, score));
  const ours = score;
  // With a second opinion available, the rating uses the average of the two.
  if (hue != null) score = Math.round((ours + hue) / 2);
  const rated = levelFor(score);
  const level = rated.level;
  const shown = early ? hintFor(score) : rated.word;
  const headline = early
    ? `Early look: ${shown.toLowerCase()}.`
    : level === "magic" ? "This one looks like magic. Go." : level === "great" ? "Looks like a great one. Go see it." : level === "good" ? `A decent ${word}. Worth it if you're free.` : "Probably a dud. Save your legs.";

  // The light show peaks a little after a sunset, and a little before a sunrise.
  const peak = clock(new Date(sunset.getTime() + (kind === "sunset" ? 10 : -10) * 60000), tz);
  const sentence =
    rain >= 50 ? `Rain is likely around ${kind}. Color only if it breaks.`
    : gap <= 0.35 ? `Low cloud toward the ${side} will probably block the light.`
    : low >= 60 ? "Mostly overcast down low, so it may stay gray."
    : canvasCover < 10 ? `Clear skies. A clean ${kind} without much color overhead.`
    : high > 90 && mid < 10 ? `A sheet of high cloud with a clear ${side}. It could glow, or just look milky.`
    : canvasCover > 85 ? "A thick deck of cloud. Color only if it breaks."
    : layered && gap > 0.7 ? `Cloud at two heights and a clear ${side}. Could light up around ${peak}.`
    : gap > 0.7 ? `Some cloud to catch color and a clear ${side}. Could light up around ${peak}.`
    : `Some cloud to catch color, but the ${side} isn't fully clear.`;

  const cloud = valueAt(h, "cloud_cover", sunset, tz);
  const tempF = valueAt(h, "temperature_2m", sunset, tz);
  const weather: Weather | null =
    tempF == null ? null : { ...skyIcon(((h.weather_code as (number | null)[] | undefined) ?? [])[hourIndex(h, sunset, tz)] ?? null, cloud ?? canvasCover, rain), tempF: Math.round(tempF), feelsF: Math.round(valueAt(h, "apparent_temperature", sunset, tz) ?? tempF), windMph: Math.round(valueAt(h, "wind_speed_10m", sunset, tz) ?? 0), rain: Math.round(rain), cloud: Math.round(cloud ?? canvasCover) };

  // Seven half hours: two hours of daylight side, one hour of the dark side.
  const HALF = 30 * 60000;
  const near = kind === "sunset" ? Math.floor(sunset.getTime() / HALF) * HALF : Math.ceil(sunset.getTime() / HALF) * HALF;
  const moments = Array.from({ length: 7 }, (_, n) => new Date(near + (n - (kind === "sunset" ? 4 : 2)) * HALF)).flatMap((time): Moment[] => {
    const c = valueAt(h, "cloud_cover", time, tz);
    const t = valueAt(h, "temperature_2m", time, tz);
    if (c == null || t == null) return [];
    return [{ time, altitude: sunAt(time, at).altitude, cloud: Math.round(c), rain: Math.round(valueAt(h, "precipitation_probability", time, tz) ?? 0), tempF: Math.round(t) }];
  });
  return { early, sentence, weather, moments, score, level, word: shown, headline, factors, updated: new Date().toISOString(), hourLabel: clock(sunset, tz), ours, sunsethue: hue };
}
