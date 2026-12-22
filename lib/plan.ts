import { compass, horizonFrom, sunHiddenTime, type Horizon } from "./horizon";
import { loadTerrain } from "./terrain";
import { SETTLE_MIN, type Spot } from "./spots";
import { TZ } from "./constants";
import { clock, nextSunDay, type Home, type SunDay } from "./sun";
import { driveMinutes, walkMinutes } from "./travel";

const MIN = 60 * 1000;

export type Plan = {
  spot: Spot;
  driveMin: number;
  driveKm: number | null;
  driveReal: boolean;
  rushHour: boolean;
  hikeMin: number;
  hikeMetres: number | null;
  hikeClimb: number | null;
  hikeReal: boolean;
  earlyMin: number;
  earlyReal: boolean;
  /** Minutes early from the hills alone, before the guess for trees. */
  earlyHillsMin: number | null;
  horizon: Horizon | null;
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
  const [drive, walk, terrain] = await Promise.all([driveMinutes(home, spot.park), walkMinutes(spot.park, spot.view, pace), loadTerrain(spot.view, "west")]);
  const horizon = terrain ? horizonFrom(terrain) : null;
  // Official sunset where you'll be standing, not at home.
  const sunset = nextSunDay(spot.view, new Date(), sun.date).sunset;
  const hidden = horizon ? sunHiddenTime(horizon, spot.view, sunset, spot.treeAllowanceDeg) : null;
  const hills = horizon ? sunHiddenTime(horizon, spot.view, sunset, 0) : null;
  const earlyMin = hidden ? hidden.minutesEarly : spot.fallbackEarlyMin;
  let driveMin = drive ? drive.minutes : spot.fallbackDriveMin;
  const hikeMin = walk ? walk.minutes : Math.round(spot.fallbackHikeMin * pace);
  const ridge = new Date(sunset.getTime() - earlyMin * MIN);
  const atView = new Date(ridge.getTime() - SETTLE_MIN * MIN);
  const park = new Date(atView.getTime() - hikeMin * MIN);
  // The drive data has no live traffic, so weekday late-afternoon drives get a 15% cushion.
  const weekday = !["Sat", "Sun"].includes(new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(park));
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(park));
  const rushHour = weekday && hour >= 15 && hour < 19;
  if (rushHour) driveMin = Math.round(driveMin * 1.15);
  const leave = new Date(park.getTime() - driveMin * MIN);
  return {
    spot,
    driveMin,
    driveKm: drive?.km ?? null,
    driveReal: Boolean(drive),
    rushHour,
    hikeMin,
    hikeMetres: walk?.metres ?? null,
    hikeClimb: walk?.climb ?? null,
    hikeReal: Boolean(walk?.measured),
    earlyMin,
    earlyReal: Boolean(hidden),
    earlyHillsMin: hills?.minutesEarly ?? null,
    horizon,
    terrainDeg: hidden?.terrainDeg ?? null,
    skylineDeg: hidden?.skylineDeg ?? null,
    sunDirection: hidden ? compass(hidden.azimuth) : "west",
    leave,
    park,
    atView,
    ridge,
    sunset,
    dark: sun.dark,
    leaveStr: clock(leave),
    parkStr: clock(park),
    atViewStr: clock(atView),
    ridgeStr: clock(ridge),
    sunsetStr: clock(sunset),
    darkStr: clock(sun.dark),
    allReal: Boolean(drive) && Boolean(hidden) && (Boolean(walk?.measured) || spot.park.lat === spot.view.lat),
  };
}
