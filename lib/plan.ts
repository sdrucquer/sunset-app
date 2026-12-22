import { buildHorizon, compass, sunHiddenTime } from "./horizon";
import { SETTLE_MIN, type Spot } from "./spots";
import { clock, type Home, type SunDay } from "./sun";
import { driveMinutes, walkMinutes } from "./travel";

const MIN = 60 * 1000;

export type Plan = {
  spot: Spot;
  driveMin: number;
  driveKm: number | null;
  driveReal: boolean;
  hikeMin: number;
  hikeMetres: number | null;
  hikeClimb: number | null;
  hikeReal: boolean;
  earlyMin: number;
  earlyReal: boolean;
  terrainDeg: number | null;
  skylineDeg: number | null;
  sunDirection: string;
  leave: Date;
  park: Date;
  atView: Date;
  ridge: Date;
  sunset: Date;
  dark: Date;
  leaveStr: string;
  parkStr: string;
  atViewStr: string;
  ridgeStr: string;
  sunsetStr: string;
  darkStr: string;
  allReal: boolean;
};

export const PACES: Record<string, number> = { easy: 1.25, average: 1, quick: 0.8 };

/**
 * Leave-by time = when the sun really disappears at this spot
 *   - time to settle in - the walk - the drive.
 * Each part comes from a live lookup, with a stored fallback if that fails.
 */
export async function planFor(spot: Spot, sun: SunDay, home: Home, pace = 1): Promise<Plan> {
  const [drive, walk, horizon] = await Promise.all([driveMinutes(home, spot.park), walkMinutes(spot.park, spot.view, pace), buildHorizon(spot.view)]);
  const hidden = horizon ? sunHiddenTime(horizon, spot.view, sun.sunset, spot.treeAllowanceDeg) : null;
  const earlyMin = hidden ? hidden.minutesEarly : spot.fallbackEarlyMin;
  const driveMin = drive ? drive.minutes : spot.fallbackDriveMin;
  const hikeMin = walk ? walk.minutes : Math.round(spot.fallbackHikeMin * pace);
  const ridge = new Date(sun.sunset.getTime() - earlyMin * MIN);
  const atView = new Date(ridge.getTime() - SETTLE_MIN * MIN);
  const park = new Date(atView.getTime() - hikeMin * MIN);
  const leave = new Date(park.getTime() - driveMin * MIN);
  return {
    spot,
    driveMin,
    driveKm: drive?.km ?? null,
    driveReal: Boolean(drive),
    hikeMin,
    hikeMetres: walk?.metres ?? null,
    hikeClimb: walk?.climb ?? null,
    hikeReal: Boolean(walk?.measured),
    earlyMin,
    earlyReal: Boolean(hidden),
    terrainDeg: hidden?.terrainDeg ?? null,
    skylineDeg: hidden?.skylineDeg ?? null,
    sunDirection: hidden ? compass(hidden.azimuth) : "west",
    leave,
    park,
    atView,
    ridge,
    sunset: sun.sunset,
    dark: sun.dark,
    leaveStr: clock(leave),
    parkStr: clock(park),
    atViewStr: clock(atView),
    ridgeStr: clock(ridge),
    sunsetStr: clock(sun.sunset),
    darkStr: clock(sun.dark),
    allReal: Boolean(drive) && Boolean(hidden) && (Boolean(walk?.measured) || spot.park.lat === spot.view.lat),
  };
}
