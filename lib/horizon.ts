import { getPosition } from "suncalc";
import { EARTH_RADIUS, deg, destination, type LatLon } from "./geo";
import { DAY, getJson } from "./net";

/** Which way you look: west for a sunset, east for a sunrise. */
export type Side = "west" | "east";

/**
 * The ground around a viewpoint: heights in metres along lines running out from
 * it, one line per compass bearing. This never changes, so each spot's is looked
 * up once and kept in the repo (lib/terrain.json).
 */
export type Terrain = { lat: number; lon: number; side: Side; eyeGround: number; ground: number[][] };

/**
 * Skyline for a viewpoint: for each bearing, the angle (degrees above level) of
 * the highest thing in that direction. `angles` is bare ground, `wooded` adds trees.
 */
export type Horizon = { fromAz: number; stepAz: number; angles: number[]; wooded: number[]; eyeElevation: number };

/** Trees `heightM` tall everywhere beyond the open ground that runs `clearM` out from the viewer. */
export type Trees = { heightM: number; clearM: number };

export const DISTANCES = [90, 135, 180, 240, 310, 400, 500, 620, 760, 920, 1100, 1300, 1550, 1850, 2200, 2600, 3100, 3700, 4500, 5500, 6700, 8200, 10000, 12500, 15500, 19500, 25000, 32000, 41000, 53000, 68000, 90000];
const EYE_HEIGHT = 1.7;
const REFRACTION = 0.13;
const STEP_AZ = 2;
const SPAN = 100;
/** Every direction the sun sets or rises in through the year here, with room to spare. */
export const FROM_AZ: Record<Side, number> = { west: 214, east: 46 };

export type ElevationSource = (points: LatLon[]) => Promise<number[] | null>;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Which ground heights to use: the US Geological Survey's at 10 m for the US, Europe's at 25 m
 * for Europe, and the 30 m world set anywhere else.
 */
export const datasetFor = (p: LatLon) => (p.lon < -50 ? "ned10m" : p.lat > 34 && p.lon > -32 && p.lon < 45 ? "eudem25m" : "srtm30m");

/** Elevation through Open Topo Data. Allows one request a second, 100 points each, 1,000 requests a day. A survey takes 17. */
const openTopo: ElevationSource = async (points) => {
  const set = datasetFor(points[0]);
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 100) {
    if (i) await pause(1100);
    const locations = points.slice(i, i + 100).map((p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`).join("|");
    const r = await getJson<{ results: { elevation: number | null }[] }>(`https://api.opentopodata.org/v1/${set}?locations=${encodeURIComponent(locations)}`, 30 * DAY, 15000);
    if (!r?.results) return null;
    // Open water and gaps come back empty; treat them as sea level.
    out.push(...r.results.map((x) => x.elevation ?? 0));
  }
  return out.length === points.length ? out : null;
};

/** Measures the ground on one side of a viewpoint. About 20 seconds, so it is done once per spot and kept. */
export async function surveyTerrain(eye: LatLon, side: Side, source: ElevationSource = openTopo): Promise<Terrain | null> {
  const bearings = Array.from({ length: SPAN / STEP_AZ + 1 }, (_, i) => FROM_AZ[side] + i * STEP_AZ);
  const points: LatLon[] = [eye];
  for (const az of bearings) for (const d of DISTANCES) points.push(destination(eye, az, d));
  const elev = await source(points);
  if (!elev) return null;
  const n = DISTANCES.length;
  return { lat: eye.lat, lon: eye.lon, side, eyeGround: Math.round(elev[0]), ground: bearings.map((_, i) => elev.slice(1 + i * n, 1 + (i + 1) * n).map(Math.round)) };
}

export function horizonFrom(t: Terrain, trees: Trees = { heightM: 0, clearM: 0 }): Horizon {
  const eye = t.eyeGround + EYE_HEIGHT;
  const highest = (row: number[], treeM: number) => {
    let best = -90;
    DISTANCES.forEach((d, j) => {
      // Far ground drops away with the curve of the earth, eased slightly by the air bending light.
      const drop = ((1 - REFRACTION) * d * d) / (2 * EARTH_RADIUS);
      best = Math.max(best, deg(Math.atan2(row[j] + (d > trees.clearM ? treeM : 0) - drop - eye, d)));
    });
    return Math.round(best * 100) / 100;
  };
  return { fromAz: FROM_AZ[t.side], stepAz: STEP_AZ, angles: t.ground.map((r) => highest(r, 0)), wooded: t.ground.map((r) => highest(r, trees.heightM)), eyeElevation: Math.round(eye) };
}

export function horizonAt(h: Horizon, az: number, line: number[] = h.angles): number {
  const x = (az - h.fromAz) / h.stepAz;
  if (x <= 0) return line[0];
  if (x >= line.length - 1) return line[line.length - 1];
  const i = Math.floor(x);
  return line[i] + (line[i + 1] - line[i]) * (x - i);
}

/** Sun altitude in degrees as seen (refraction included) and compass direction, straight from the library. */
export function sunAt(when: Date, at: LatLon): { altitude: number; azimuth: number } {
  const p = getPosition(when, at.lat, at.lon);
  return { altitude: p.altitude, azimuth: p.azimuth };
}

export type Edge = {
  time: Date;
  /** Minutes of sun the skyline takes away. Negative when standing high up adds some. */
  minutesLost: number;
  skylineDeg: number;
  terrainDeg: number;
  azimuth: number;
};

/**
 * The moment the sun really goes (sunset) or first shows (sunrise) at this exact
 * spot. Hills and trees cut the sun short; standing high above the land puts the
 * skyline below level and stretches it. `line` is which skyline to use.
 */
export function sunEdge(h: Horizon, at: LatLon, official: Date, kind: "sunset" | "sunrise", line: number[] = h.wooded): Edge {
  const SUN_RADIUS = 0.27;
  // Start 15 minutes on the dark side of the official time and step toward daylight until the sun shows.
  const step = (kind === "sunset" ? -1 : 1) * 15 * 1000;
  const look = (t: number) => {
    const s = sunAt(new Date(t), at);
    const skyline = horizonAt(h, s.azimuth, line);
    return { t, skyline, terrain: horizonAt(h, s.azimuth), az: s.azimuth, visible: s.altitude + SUN_RADIUS > skyline };
  };
  let last = look(official.getTime() - (step / 1000 / 15) * 15 * 60000);
  for (let i = 0; i < 13 * 60; i++) {
    const now = look(last.t + step);
    if (now.visible) break;
    last = now;
  }
  const lost = kind === "sunset" ? official.getTime() - last.t : last.t - official.getTime();
  return { time: new Date(last.t), minutesLost: Math.round(lost / 60000), skylineDeg: Math.round(last.skyline * 10) / 10, terrainDeg: Math.round(last.terrain * 10) / 10, azimuth: Math.round(last.az) };
}

export function compass(az: number): string {
  const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round(az / 45) % 8];
}
