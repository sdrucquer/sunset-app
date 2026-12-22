import { getPosition } from "suncalc";
import { EARTH_RADIUS, deg, destination, type LatLon } from "./geo";
import { DAY, getJson } from "./net";

/**
 * Skyline profile for a viewpoint: for each compass bearing, the angle (degrees
 * above level) of the highest ground in that direction.
 *
 * Built from a bare-earth elevation model at about 90 m resolution, so it knows
 * about hills and ridges but NOT trees or buildings. A spot's `treeAllowanceDeg`
 * stands in for those until canopy data is added.
 */
export type Horizon = { fromAz: number; stepAz: number; angles: number[]; eyeElevation: number };

const DISTANCES = [90, 180, 270, 400, 550, 750, 1000, 1300, 1700, 2200, 2800, 3600, 4600, 6000, 8000, 10500, 14000, 18500, 24000, 31000, 40000, 52000, 68000, 90000];
const EYE_HEIGHT = 1.7;
const REFRACTION = 0.13;
const FROM_AZ = 214;
const TO_AZ = 314;
const STEP_AZ = 3;

async function elevations(points: LatLon[]): Promise<number[] | null> {
  const chunks: LatLon[][] = [];
  for (let i = 0; i < points.length; i += 100) chunks.push(points.slice(i, i + 100));
  // A few requests at a time, so three spots loading together don't trip the service's limits.
  const results: ({ elevation: number[] } | null)[] = [];
  for (let i = 0; i < chunks.length; i += 3) {
    const part = await Promise.all(
      chunks.slice(i, i + 3).map((chunk) =>
        getJson<{ elevation: number[] }>(
          `https://api.open-meteo.com/v1/elevation?latitude=${chunk.map((p) => p.lat.toFixed(4)).join(",")}&longitude=${chunk.map((p) => p.lon.toFixed(4)).join(",")}`,
          30 * DAY,
          15000,
        ),
      ),
    );
    results.push(...part);
  }
  const out: number[] = [];
  for (const r of results) {
    if (!r?.elevation) return null;
    out.push(...r.elevation);
  }
  return out.length === points.length ? out : null;
}

/** The western skyline, covering every direction the sun can set in through the year. */
export async function buildHorizon(eye: LatLon): Promise<Horizon | null> {
  const bearings: number[] = [];
  for (let az = FROM_AZ; az <= TO_AZ; az += STEP_AZ) bearings.push(az);
  const points: LatLon[] = [eye];
  for (const az of bearings) for (const d of DISTANCES) points.push(destination(eye, az, d));
  const elev = await elevations(points);
  if (!elev) return null;
  const eyeElevation = elev[0] + EYE_HEIGHT;
  const angles = bearings.map((_, i) => {
    let best = -90;
    DISTANCES.forEach((d, j) => {
      const ground = elev[1 + i * DISTANCES.length + j];
      // Far ground drops away with the curve of the earth, eased slightly by the air bending light.
      const drop = ((1 - REFRACTION) * d * d) / (2 * EARTH_RADIUS);
      const angle = deg(Math.atan2(ground - drop - eyeElevation, d));
      if (angle > best) best = angle;
    });
    return Math.round(best * 100) / 100;
  });
  return { fromAz: FROM_AZ, stepAz: STEP_AZ, angles, eyeElevation: Math.round(eyeElevation) };
}

export function horizonAt(h: Horizon, az: number): number {
  const x = (az - h.fromAz) / h.stepAz;
  if (x <= 0) return h.angles[0];
  if (x >= h.angles.length - 1) return h.angles[h.angles.length - 1];
  const i = Math.floor(x);
  return h.angles[i] + (h.angles[i + 1] - h.angles[i]) * (x - i);
}

/** Sun altitude in degrees as seen (refraction included) and compass direction, straight from the library. */
export function sunAt(when: Date, at: LatLon): { altitude: number; azimuth: number } {
  const p = getPosition(when, at.lat, at.lon);
  return { altitude: p.altitude, azimuth: p.azimuth };
}

export type Hidden = { time: Date; minutesEarly: number; skylineDeg: number; terrainDeg: number; azimuth: number };

/**
 * The moment the last of the sun slips behind the skyline at this exact spot.
 *
 * Works both ways: hills and trees make it earlier than the official time, while
 * standing high above the land to the west puts the skyline below level and makes
 * it later. `extraDeg` raises the skyline, to allow for trees.
 */
export function sunHiddenTime(h: Horizon, at: LatLon, sunset: Date, extraDeg = 0): Hidden {
  const SUN_RADIUS = 0.27;
  const STEP = 15 * 1000;
  const look = (t: number) => {
    const s = sunAt(new Date(t), at);
    const terrain = horizonAt(h, s.azimuth);
    const skyline = terrain + extraDeg;
    return { t, terrain, skyline, az: s.azimuth, visible: s.altitude + SUN_RADIUS > skyline };
  };
  // Start 15 minutes after the official time and walk back to the last moment it can be seen.
  let last = look(sunset.getTime() + 15 * 60000);
  for (let i = 0; i < 13 * 60; i++) {
    const now = look(last.t - STEP);
    if (now.visible) break;
    last = now;
  }
  return {
    time: new Date(last.t),
    minutesEarly: Math.round((sunset.getTime() - last.t) / 60000),
    skylineDeg: Math.round(last.skyline * 10) / 10,
    terrainDeg: Math.round(last.terrain * 10) / 10,
    azimuth: Math.round(last.az),
  };
}

export function compass(az: number): string {
  const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round(az / 45) % 8];
}
