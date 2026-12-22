import { destination, type LatLon } from "./geo";
import { sunAt } from "./horizon";
import { HOUR, getJson } from "./net";
import { TZ } from "./constants";

/**
 * Sunset quality, first version.
 *
 * A colourful sunset needs a "canvas" of mid and high cloud overhead, a clear
 * gap low in the west for the light to get under it, and reasonably clean air.
 * This turns those into a 0-100 score and a plain word. The weights are a
 * starting guess and get tuned against the ratings people send in.
 */
export type Level = "dud" | "good" | "great" | "magic";

export type Factor = { key: string; label: string; value: string; points: number; max: number; note: string };

export type Forecast = {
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

function hourIndex(h: Hourly, when: Date): number {
  // Open-Meteo returns local times like 2026-12-21T16:00. Find the hour the sunset falls in.
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  return h.time.indexOf(fmt.format(new Date(Math.floor(when.getTime() / 3600000) * 3600000)).replace(" ", "T"));
}

/** The value at the sunset minute, blended between the hours either side. */
function valueAt(h: Hourly | undefined, k: string, when: Date): number | null {
  if (!h?.time) return null;
  const i = hourIndex(h, when);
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
async function sunsethueScore(at: LatLon, sunset: Date): Promise<number | null> {
  const key = process.env.SUNSETHUE_API_KEY;
  if (!key) return null;
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(sunset);
  // The service forecasts on a 0.25 degree grid, so snapping to it gives the same answer
  // while letting everyone in the area share one lookup and stay inside the daily quota.
  const snap = (v: number) => (Math.round(v * 4) / 4).toFixed(2);
  try {
    const res = await fetch(`https://api.sunsethue.com/event?latitude=${snap(at.lat)}&longitude=${snap(at.lon)}&date=${date}&type=sunset`, {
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

export async function getForecast(at: LatLon, sunset: Date): Promise<Forecast | null> {
  const az = sunAt(sunset, at).azimuth;
  // The light arrives low from beyond the horizon, so cloud along the sun's path matters as
  // much as cloud overhead. Three points out toward the sun, not one.
  const path = [60, 130, 250].map((km) => destination(at, az, km * 1000));
  const vars = "cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,relative_humidity_2m,precipitation_probability";
  const base = (ps: LatLon[], v: string) => `https://api.open-meteo.com/v1/forecast?latitude=${ps.map((p) => p.lat.toFixed(1)).join(",")}&longitude=${ps.map((p) => p.lon.toFixed(1)).join(",")}&hourly=${v}&timezone=${encodeURIComponent(TZ)}&forecast_days=5`;
  const [here, away, air, hue] = await Promise.all([
    getJson<{ hourly: Hourly }>(base([at], vars), HOUR),
    getJson<{ hourly: Hourly }[]>(base(path, "cloud_cover_low,cloud_cover_mid"), HOUR),
    getJson<{ hourly: Hourly }>(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${at.lat.toFixed(1)}&longitude=${at.lon.toFixed(1)}&hourly=aerosol_optical_depth&timezone=${encodeURIComponent(TZ)}&forecast_days=5`, HOUR),
    sunsethueScore(at, sunset),
  ]);
  const h = here?.hourly;
  if (!h?.time || hourIndex(h, sunset) < 0) return null;
  const low = valueAt(h, "cloud_cover_low", sunset);
  const mid = valueAt(h, "cloud_cover_mid", sunset);
  const high = valueAt(h, "cloud_cover_high", sunset);
  // Missing cloud data must not read as a clear sky.
  if (low == null || mid == null || high == null) return null;
  const rain = valueAt(h, "precipitation_probability", sunset) ?? 0;
  const humidity = valueAt(h, "relative_humidity_2m", sunset) ?? 60;
  const visKm = (valueAt(h, "visibility", sunset) ?? 20000) / 1000;
  const mean = (k: string): number | null => {
    const v = (Array.isArray(away) ? away : []).map((p) => valueAt(p.hourly, k, sunset)).filter((n): n is number => n != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const westLow = mean("cloud_cover_low");
  const westMid = mean("cloud_cover_mid");
  const aod = valueAt(air?.hourly, "aerosol_optical_depth", sunset);

  const canvasCover = Math.min(100, high * 0.6 + mid * 0.8);
  // The best skies have cloud at more than one height. One layer alone, or a solid sheet of high cloud, scores lower.
  const layered = high >= 15 && mid >= 10;
  const canvas = band(canvasCover, 0, 30, 65, 100) * (high > 90 && mid < 10 ? 0.45 : layered ? 1 : 0.65);
  const blockLocal = 1 - band(low, -1, 0, 25, 80);
  const westBlockCover = westLow == null ? low : Math.min(100, westLow + (westMid ?? 0) * 0.3);
  const gap = band(westBlockCover, -1, 0, 30, 85);
  const dry = 1 - Math.min(1, rain / 70);
  const clarity = (aod == null ? 0.7 : band(aod, -0.2, 0.05, 0.25, 0.7)) * 0.5 + band(humidity, 0, 20, 60, 95) * 0.3 + Math.min(1, visKm / 20) * 0.2;

  const factors: Factor[] = [
    {
      key: "canvas",
      label: "Cloud to catch the colour",
      value: `${Math.round(high)}% high · ${Math.round(mid)}% mid`,
      points: Math.round(canvas * 45),
      max: 45,
      note: canvasCover < 10 ? "Almost no high cloud. A clean, simple sunset with little colour overhead." : canvasCover > 85 ? "A thick deck. Colour only if it breaks." : layered ? "Cloud at two heights: the mix that lights up pink and orange." : "Some cloud to catch colour, but only at one height.",
    },
    {
      key: "gap",
      label: "Clear gap in the west",
      value: westLow == null ? "no data" : `${Math.round(westLow)}% low cloud toward the sun`,
      points: Math.round(gap * 25),
      max: 25,
      note: gap > 0.7 ? "The sun's light has a clear path in under the clouds." : gap > 0.35 ? "Some cloud low in the west may cut the light off early." : "Low cloud toward the sun is likely to block the light.",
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
      note: clarity > 0.7 ? "Clean air keeps the colours sharp." : "Haze or damp air will soften the colours.",
    },
    {
      key: "rain",
      label: "Staying dry",
      value: `${Math.round(rain)}% chance of rain`,
      points: Math.round(dry * 6),
      max: 6,
      note: rain < 20 ? "Dry." : rain < 50 ? "A shower is possible." : "Rain is likely around sunset.",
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
  const { level, word } = levelFor(score);
  const headline =
    level === "magic" ? "This one looks like magic. Go." : level === "great" ? "Looks like a great one. Go see it." : level === "good" ? "A decent sunset. Worth it if you're free." : "Probably a dud. Save your legs.";
  const hourLabel = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(sunset);
  return { score, level, word, headline, factors, updated: new Date().toISOString(), hourLabel, ours, sunsethue: hue };
}
