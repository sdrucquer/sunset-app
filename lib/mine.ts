import type { Spot } from "./spots";

/**
 * Private spots. The list lives on the person's own phone (a cookie, with a copy
 * in the browser's storage) and is sent along with each request. The server works
 * out the times and forgets the location: it is never written to the database.
 */
export type MineSpot = { id: string; n: string; v: [number, number]; p?: [number, number]; w?: number; e?: number; /** Good for: s sunset only, r sunrise only. Nothing means both. */ g?: "s" | "r"; k?: [string, number][] };

export const MAX_MINE = 8;
export const MAX_CHECKS = 4;
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

function point(x: unknown): [number, number] | undefined {
  if (!Array.isArray(x) || x.length !== 2) return undefined;
  const [a, b] = x.map(Number);
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [r4(a), r4(b)] : undefined;
}
const minutes = (x: unknown, max: number) => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= max ? Math.round(x) : undefined);

/** Keeps only well-formed spots, whatever was sent. */
export function cleanMine(input: unknown): MineSpot[] {
  if (!Array.isArray(input)) return [];
  const out: MineSpot[] = [];
  for (const s of input.slice(0, MAX_MINE)) {
    const v = point(s?.v);
    const n = typeof s?.n === "string" ? s.n.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40) : "";
    if (!v || !n || typeof s.id !== "string" || !/^mine-[a-z0-9]{6,12}$/.test(s.id)) continue;
    const spot: MineSpot = { id: s.id, n, v };
    const p = point(s.p);
    if (p) spot.p = p;
    const w = minutes(s.w, 180);
    if (w != null) spot.w = w;
    const e = minutes(s.e, 120);
    if (e != null) spot.e = e;
    if (s.g === "s" || s.g === "r") spot.g = s.g;
    if (Array.isArray(s.k)) {
      const k = (s.k as unknown[]).filter((c): c is [string, number] => Array.isArray(c) && /^\d{4}-\d{2}-\d{2}$/.test(String(c[0])) && typeof c[1] === "number" && Math.abs(c[1]) <= 120).slice(-MAX_CHECKS);
      if (k.length) spot.k = k.map(([d, n]) => [d, Math.round(n * 10) / 10]);
    }
    out.push(spot);
  }
  return out;
}

export function parseMine(cookie: string | undefined): MineSpot[] {
  if (!cookie) return [];
  try {
    return cleanMine(JSON.parse(cookie.startsWith("%") ? decodeURIComponent(cookie) : cookie));
  } catch {
    return [];
  }
}

export function mineToSpot(m: MineSpot): Spot {
  const at = ([lat, lon]: [number, number]) => ({ lat, lon });
  const park = m.p ?? m.v;
  return {
    id: m.id,
    name: m.n,
    town: "",
    tag: "Just you",
    blurb: "Your own private spot. It's only on your phone.",
    park: at(park),
    view: at(m.v),
    coordSource: "The pin you placed.",
    parkAt: m.p ? "your parking pin" : "the spot",
    walkWord: "walk",
    fallbackHikeMin: 0,
    fallbackEarlyMin: 0,
    trees: { heightM: 20, clearM: 400 },
    walkMin: m.w,
    knownEarlyMin: m.e,
    checks: m.k?.map(([date, lost]) => ({ date, lost })),
    sunrise: { ok: m.g !== "s", note: "Your own spot" },
    sunset: m.g !== "r",
    access: "Only you can see this spot",
    accessOk: true,
    accessSource: "Your own spot",
    facts: [],
    mapsQuery: `${park[0]},${park[1]}`,
    private: true,
  };
}
