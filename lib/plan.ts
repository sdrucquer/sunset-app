import { TZ } from "./constants";
import { distance } from "./geo";
import { compass, horizonFrom, sunEdge, type Horizon } from "./horizon";
import { FIRST_COLOR_MIN, SETTLE_MIN, type Spot } from "./spots";
import { clock, sunDay, type Home, type Kind, type SunDay } from "./sun";
import { loadTerrain } from "./terrain";
import { driveMinutes, walkMinutes } from "./travel";

const MIN = 60 * 1000;

export type Plan = {
  spot: Spot;
  kind: Kind;
  date: string;
  driveMin: number;
  driveKm: number;
  driveReal: boolean;
  rushHour: boolean;
  hikeMin: number;
  settleMin: number;
  hikeMetres: number | null;
  hikeClimb: number | null;
  hikeReal: boolean;
  /** Minutes of sun the skyline takes away here. Negative when height adds some. */
  lostMin: number;
  /** The same from the bare land, before our guess for trees. */
  lostToLandMin: number | null;
  terrainReal: boolean;
  horizon: Horizon | null;
  terrainDeg: number | null;
  sunDirection: string;
  leave: Date;
  park: Date;
  /** When to be standing at the view. */
  atView: Date;
  /** When the sun really goes, or first shows, over this skyline. */
  ridge: Date;
  /** The official time at the spot. */
  official: Date;
  twilight: Date;
  leaveStr: string;
  parkStr: string;
  atViewStr: string;
  ridgeStr: string;
  officialStr: string;
  twilightStr: string;
};

export const PACES: Record<string, number> = { easy: 1.25, average: 1, quick: 0.8 };

function isRushHour(when: Date): boolean {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(when);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(when));
  return day !== "Sat" && day !== "Sun" && ((hour >= 15 && hour < 19) || (hour >= 7 && hour < 9));
}

/**
 * Leave-by time, worked backwards.
 *   Sunset: when the sun really goes at this spot - settling in - the walk - the drive.
 *   Sunrise: first color (before the official time) - the walk - the drive.
 */
export async function planFor(spot: Spot, day: SunDay, home: Home, pace = 1): Promise<Plan> {
  const { kind, date } = day;
  const [drive, walk, terrain] = await Promise.all([driveMinutes(home, spot.park, spot.private), spot.walkMin != null || spot.private ? null : walkMinutes(spot.park, spot.view, pace, spot.trail), loadTerrain(spot.view, kind === "sunset" ? "west" : "east", spot.private)]);
  // The official time where you'll be standing, not at home.
  const here = sunDay(spot.view, kind, date);
  const horizon = terrain ? horizonFrom(terrain, spot.trees) : null;
  const edge = horizon ? sunEdge(horizon, spot.view, here.time, kind) : null;
  const land = horizon ? sunEdge(horizon, spot.view, here.time, kind, horizon.angles) : null;
  const known = kind === "sunset" ? spot.knownEarlyMin : undefined;
  const lostMin = known ?? (edge ? edge.minutesLost : spot.fallbackEarlyMin);
  const hikeMin = spot.walkMin ?? (walk ? walk.minutes : Math.round((spot.private ? Math.min(60, (distance(spot.park, spot.view) * 1.4) / 75) : spot.fallbackHikeMin) * pace));
  const settleMin = spot.settleMin ?? SETTLE_MIN;
  const ridge = new Date(here.time.getTime() + (kind === "sunset" ? -lostMin : lostMin) * MIN);
  const atView = kind === "sunset" ? new Date(ridge.getTime() - settleMin * MIN) : new Date(here.time.getTime() - FIRST_COLOR_MIN * MIN);
  const park = new Date(atView.getTime() - hikeMin * MIN);
  // The drive data has no live traffic, so weekday rush-hour drives get a 15% cushion.
  const rushHour = isRushHour(park);
  const driveMin = rushHour ? Math.round(drive.minutes * 1.15) : drive.minutes;
  const leave = new Date(park.getTime() - driveMin * MIN);
  return {
    spot,
    kind,
    date,
    driveMin,
    driveKm: drive.km,
    driveReal: drive.measured,
    rushHour,
    hikeMin,
    settleMin,
    hikeMetres: walk?.metres ?? null,
    hikeClimb: walk?.climb ?? null,
    hikeReal: Boolean(walk?.measured),
    lostMin,
    lostToLandMin: land?.minutesLost ?? null,
    terrainReal: Boolean(edge) || known != null,
    horizon,
    terrainDeg: edge?.terrainDeg ?? null,
    sunDirection: edge ? compass(edge.azimuth) : kind === "sunset" ? "west" : "east",
    leave,
    park,
    atView,
    ridge,
    official: here.time,
    twilight: here.twilight,
    leaveStr: clock(leave),
    parkStr: clock(park),
    atViewStr: clock(atView),
    ridgeStr: clock(ridge),
    officialStr: clock(here.time),
    twilightStr: clock(here.twilight),
  };
}
