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

const DISTANCES = [90, 180, 270, 400, 550, 750, 1000, 1300, 1700, 2200, 2800, 3600, 4600, 6000, 8000, 10500, 14000, 18500, 24000, 31000, 40000];
const EYE_HEIGHT = 1.7;
const REFRACTION = 0.13;
const FROM_AZ = 226;
const TO_AZ = 314;
const STEP_AZ = 2;

async function elevations(points: LatLon[]): Promise<number[] | null> {
  const chunks: LatLon[][] = [];
  for (let i = 0; i < points.length; i += 100) chunks.push(points.slice(i, i + 100));
  const results = await Promise.all(
    chunks.map((chunk) =>
      getJson<{ elevation: number[] }>(
        `https://api.open-meteo.com/v1/elevation?latitude=${chunk.map((p) => p.lat.toFixed(5)).join(",")}&longitude=${chunk.map((p) => p.lon.toFixed(5)).join(",")}`,
        30 * DAY,
        12000,
      ),
    ),
  );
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

function horizonAt(h: Horizon, az: number): number {
  const x = (az - h.fromAz) / h.stepAz;
  if (x <= 0) return h.angles[0];
  if (x >= h.angles.length - 1) return h.angles[h.angles.length - 1];
  const i = Math.floor(x);
  return h.angles[i] + (h.angles[i + 1] - h.angles[i]) * (x - i);
}

/** Sun altitude in degrees as seen (with standard refraction near the horizon) and compass direction. */
export function sunAt(when: Date, at: LatLon): { altitude: number; azimuth: number } {
  const p = getPosition(when, at.lat, at.lon);
  const alt = deg(p.altitude);
  const refraction = alt > -1 ? 1.02 / Math.tan(((alt + 10.3 / (alt + 5.11)) * Math.PI) / 180) / 60 : 0;
  return { altitude: alt + refraction, azimuth: (deg(p.azimuth) + 180 + 360) % 360 };
}

export type Hidden = { time: Date; minutesEarly: number; skylineDeg: number; terrainDeg: number; azimuth: number };

/**
 * The moment the last of the sun slips behind the skyline, searching back from
 * the official sunset. `extraDeg` raises the skyline, to allow for trees.
 */
export function sunHiddenTime(h: Horizon, at: LatLon, sunset: Date, extraDeg = 0): Hidden {
  const SUN_RADIUS = 0.27;
  const STEP = 30 * 1000;
  let t = sunset.getTime();
  const start = sunAt(sunset, at);
  let last = { time: sunset, skyline: 0, terrain: Math.max(horizonAt(h, start.azimuth), 0), az: start.azimuth };
  for (let i = 0; i < 360; i++) {
    const when = new Date(t);
    const s = sunAt(when, at);
    const terrain = Math.max(horizonAt(h, s.azimuth), 0);
    const skyline = terrain + extraDeg;
    if (s.altitude + SUN_RADIUS > skyline) break;
    last = { time: when, skyline, terrain, az: s.azimuth };
    t -= STEP;
  }
  return {
    time: last.time,
    minutesEarly: Math.round((sunset.getTime() - last.time.getTime()) / 60000),
    skylineDeg: Math.round(last.skyline * 10) / 10,
    terrainDeg: Math.round(last.terrain * 10) / 10,
    azimuth: Math.round(last.az),
  };
}

export function compass(az: number): string {
  const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round(az / 45) % 8];
}
