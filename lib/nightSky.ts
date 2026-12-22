import * as SunCalc from "suncalc";
import data from "./stars.json";

// Star positions and constellation lines: d3-celestial, (c) 2015 Olaf Frohn, BSD 3-Clause.
type Point = [number, number];
type Figure = { id: string; name: string; lines: Point[][] };
const STARS = data.stars as [number, number, number][];
const FIGURES = data.figures as unknown as Figure[];
const RAD = Math.PI / 180;

/** Where a star is in the sky from a place at a moment. Degrees; azimuth from north through east. */
export function starAt(ra: number, dec: number, when: Date, lat: number, lon: number): { az: number; alt: number } {
  const days = when.getTime() / 86400000 + 2440587.5 - 2451545;
  const hour = (280.46061837 + 360.98564736629 * days + lon - ra) * RAD;
  const [d, p] = [dec * RAD, lat * RAD];
  const alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(hour));
  const az = Math.atan2(-Math.cos(d) * Math.sin(hour), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(hour) * Math.sin(p));
  return { az: ((az / RAD) % 360 + 360) % 360, alt: alt / RAD };
}

// The picture is 390 wide with the skyline at y = 240, looking halfway up the sky.
export const W = 390;
export const LAND = 240;
const TILT = 35;
const SCALE = 178;
const MID = LAND - 2 * SCALE * Math.tan((TILT / 2) * RAD);

/** Flattens the dome of the sky onto the picture. Null when it's behind you. */
export function project(az: number, alt: number, facing: number): Point | null {
  const [a, d, t] = [alt * RAD, (az - facing) * RAD, TILT * RAD];
  const c = Math.sin(t) * Math.sin(a) + Math.cos(t) * Math.cos(a) * Math.cos(d);
  if (c < -0.2) return null;
  const k = (2 * SCALE) / (1 + c);
  return [W / 2 + k * Math.cos(a) * Math.sin(d), MID - k * (Math.cos(t) * Math.sin(a) - Math.sin(t) * Math.cos(a) * Math.cos(d))];
}

/** The way to look so that something lands at a chosen place across the picture. */
function facingFor(az: number, alt: number, wantX: number): number {
  let best = az;
  let miss = Infinity;
  for (let off = -75; off <= 75; off += 1) {
    const p = project(az, alt, az + off);
    if (p && Math.abs(p[0] - wantX) < miss) [best, miss] = [az + off, Math.abs(p[0] - wantX)];
  }
  return (best + 360) % 360;
}

const middle = (f: Figure): Point => {
  const pts = f.lines.flat();
  const sum = pts.reduce((s, [ra, dec]) => [s[0] + Math.cos(dec * RAD) * Math.cos(ra * RAD), s[1] + Math.cos(dec * RAD) * Math.sin(ra * RAD), s[2] + Math.sin(dec * RAD)], [0, 0, 0]);
  return [Math.atan2(sum[1], sum[0]) / RAD, Math.atan2(sum[2], Math.hypot(sum[0], sum[1])) / RAD];
};
const MIDDLES = new Map(FIGURES.map((f) => [f.id, middle(f)]));
// The ones people know, best first.
const KNOWN = ["Ori", "UMa", "Sco", "Cyg", "Cas", "Leo", "Tau", "Gem", "Lyr", "Peg", "Sgr", "Per", "Boo", "Aql", "Aur", "And", "CMa", "Vir", "Her"];

export type Moon = { x: number; y: number; lit: number; tilt: number; north: number; name: string };
export type SkyNow = {
  /** Height of the sun in degrees, and whether it is on its way up. */
  sun: number;
  rising: boolean;
  /** 0 at the horizon, 1 at today's highest. */
  climb: number;
  moon: Moon | null;
  /** 0 by day, 1 once it is properly dark. */
  dark: number;
  /** Drawing paths: faint, middling and bright stars, then the constellation lines. */
  stars: [string, string, string];
  lines: string;
  caption: string;
};

const PHASES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
export function moonName(phase: number, lit: number): string {
  if (lit > 0.985) return PHASES[4];
  if (lit < 0.015) return PHASES[0];
  if (Math.abs(lit - 0.5) < 0.04) return PHASES[phase < 0.5 ? 2 : 6];
  return PHASES[phase < 0.5 ? (lit < 0.5 ? 1 : 3) : lit < 0.5 ? 7 : 5];
}
const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const n1 = (v: number) => v.toFixed(1);

export function skyNow(when: Date, lat: number, lon: number): SkyNow {
  const sunPos = SunCalc.getPosition(when, lat, lon);
  const rising = SunCalc.getPosition(new Date(when.getTime() + 60000), lat, lon).altitude > sunPos.altitude;
  const top = SunCalc.getPosition(SunCalc.getTimes(when, lat, lon).solarNoon, lat, lon).altitude;
  const sun = sunPos.altitude;
  const dark = Math.min(1, Math.max(0, (-sun - 5) / 9));
  const out: SkyNow = { sun, rising, climb: Math.min(1, Math.max(0, sun / Math.max(5, top))), moon: null, dark, stars: ["", "", ""], lines: "", caption: "" };
  if (sun > -3) return out;

  const m = SunCalc.getMoonPosition(when, lat, lon);
  const phase = SunCalc.getMoonIllumination(when);
  const up = m.altitude > 1 && phase.fraction > 0.015;
  const seen = (id: string) => {
    const [ra, dec] = MIDDLES.get(id)!;
    return starAt(ra, dec, when, lat, lon);
  };
  // Look toward the moon if it's up. Otherwise toward the best-known constellation that is well clear of the ground.
  let facing = 180;
  if (up) facing = facingFor(m.azimuth, m.altitude, 346);
  else {
    const id = KNOWN.find((k) => seen(k).alt > 22 && seen(k).alt < 66);
    if (id) facing = facingFor(seen(id).az, seen(id).alt, 270);
  }
  if (up) {
    const [x, y] = project(m.azimuth, m.altitude, facing)!;
    // Nudged clear of the headline and the share button when it's nearly overhead.
    out.moon = { x: Math.max(342, x), y: Math.max(90, y), lit: phase.fraction, tilt: -(phase.angle - m.parallacticAngle), north: m.parallacticAngle, name: moonName(phase.phase, phase.fraction) };
  }
  if (dark > 0) {
    const inView = (p: Point | null): p is Point => p !== null && p[0] > -70 && p[0] < W + 8 && p[1] > -90 && p[1] < LAND + 30;
    for (const [ra, dec, mag] of STARS) {
      const at = starAt(ra, dec, when, lat, lon);
      if (at.alt < 0) continue;
      const p = project(at.az, at.alt, facing);
      // A zero-length line with round ends draws as a dot, so hundreds of stars cost three shapes.
      if (inView(p)) out.stars[mag < 1.6 ? 2 : mag < 3 ? 1 : 0] += `M${n1(p[0])} ${n1(p[1])}h0`;
    }
    for (const f of FIGURES)
      for (const l of f.lines) {
        const pts = l.map(([ra, dec]) => {
          const at = starAt(ra, dec, when, lat, lon);
          return project(at.az, at.alt, facing);
        });
        if (pts.every((p) => p !== null) && pts.some(inView)) out.lines += `M${pts.map((p) => `${n1(p![0])} ${n1(p![1])}`).join("L")}`;
      }
  }
  const names = dark > 0.6 ? KNOWN.filter((id) => {
    const at = seen(id);
    const p = project(at.az, at.alt, facing);
    return at.alt > 14 && p && p[0] > 20 && p[0] < W - 20 && p[1] > 10;
  }).slice(0, 2).map((id) => FIGURES.find((f) => f.id === id)!.name) : [];
  const parts = [out.moon?.name, names.length ? `${names.join(" and ")} to the ${WAYS[Math.round(facing / 45) % 8]}` : null].filter(Boolean);
  out.caption = parts.join(" · ").replace(/^the/, "The");
  return out;
}

type Bands = string[];
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
const NIGHT: Bands = ["#0d0b1d", "#100d23", "#141029", "#18132f", "#1d1736", "#231b3f", "#2a2049"];
const DEEP: Bands = ["#120e28", "#181233", "#20173f", "#2b1c4b", "#3b2257", "#512a60", "#6e3563"];
const SUNSET: Bands = ["#2a1a47", "#4a2260", "#872c62", "#c4414f", "#ec683b", "#f7953f", "#ffc56b"];
const DAWN: Bands = ["#1e2350", "#3a2f6b", "#6e3f7e", "#b5536f", "#e87b5a", "#f9a857", "#ffd98a"];
const GOLDEN: Bands = ["#2b3a72", "#41508a", "#6a6396", "#a87a8f", "#dd9a78", "#f3b970", "#ffdc95"];
const DAY: Bands = ["#24457f", "#2f5b96", "#4274aa", "#5e90b9", "#83abc4", "#aec6ca", "#dcdcc2"];
/** The seven colour bands for how high the sun is, top first. */
export function bands(sun: number, rising: boolean): Bands {
  const low = rising ? DAWN : SUNSET;
  const dusk = low.map((c, i) => mix(c, DEEP[i], 0.55));
  const steps: [number, Bands][] = [[-18, NIGHT], [-12, DEEP], [-6, dusk], [-1, low], [2, low], [9, GOLDEN], [20, DAY]];
  if (sun <= -18) return NIGHT;
  const i = steps.findIndex(([at]) => sun < at);
  if (i < 0) return DAY;
  const [[a, from], [b, to]] = [steps[i - 1], steps[i]];
  return from.map((c, j) => mix(c, to[j], (sun - a) / (b - a)));
}
