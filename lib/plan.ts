import { correction } from "./checks";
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
  /** The time zone at the spot. */
  tz: string;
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
  /** Leave after this and the sun is gone before you get there. The settling-in time is what makes it later than `leave`. */
  last: Date;
  /** How many times someone has timed the sun here. */
  checked: number;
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

function isRushHour(when: Date, tz: string): boolean {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" }).format(when);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(when));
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
  const worked = (on: string) => known ?? (horizon ? sunEdge(horizon, spot.view, sunDay(spot.view, kind, on).time, kind).minutesLost : spot.fallbackEarlyMin);
  const checks = kind === "sunset" ? (spot.checks ?? []) : [];
  const lostMin = Math.round(worked(date) + (checks.length ? correction(spot.view, kind, date, checks, worked) : 0));
  const hikeMin = spot.walkMin ?? (walk ? walk.minutes : Math.round((spot.private ? Math.min(60, (distance(spot.park, spot.view) * 1.4) / 75) : spot.fallbackHikeMin) * pace));
  const settleMin = spot.settleMin ?? SETTLE_MIN;
  const ridge = new Date(here.time.getTime() + (kind === "sunset" ? -lostMin : lostMin) * MIN);
  const atView = kind === "sunset" ? new Date(ridge.getTime() - settleMin * MIN) : new Date(here.time.getTime() - FIRST_COLOR_MIN * MIN);
  const park = new Date(atView.getTime() - hikeMin * MIN);
  // The drive data has no live traffic, so weekday rush-hour drives get a 15% cushion.
  const rushHour = isRushHour(park, here.tz);
  const driveMin = rushHour ? Math.round(drive.minutes * 1.15) : drive.minutes;
  const leave = new Date(park.getTime() - driveMin * MIN);
  return {
    spot,
    kind,
    tz: here.tz,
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
    terrainReal: Boolean(edge) || known != null || checks.length > 0,
    horizon,
    terrainDeg: edge?.terrainDeg ?? null,
    sunDirection: edge ? compass(edge.azimuth) : kind === "sunset" ? "west" : "east",
    leave,
    last: new Date(ridge.getTime() - (hikeMin + driveMin) * MIN),
    checked: checks.length,
    park,
    atView,
    ridge,
    official: here.time,
    twilight: here.twilight,
    leaveStr: clock(leave, here.tz),
    parkStr: clock(park, here.tz),
    atViewStr: clock(atView, here.tz),
    ridgeStr: clock(ridge, here.tz),
    officialStr: clock(here.time, here.tz),
    twilightStr: clock(here.twilight, here.tz),
  };
}

export type Chance = "time" | "now" | "glow" | "late";
/** What someone would catch if they left this minute: all of it with time in hand, all of it if they go now, just the afterglow, or nothing. */
export function chance(p: Pick<Plan, "leave" | "last" | "kind" | "twilight" | "driveMin" | "hikeMin">, now: Date): Chance {
  if (now <= p.leave) return "time";
  if (now <= p.last) return "now";
  const there = now.getTime() + (p.driveMin + p.hikeMin) * MIN;
  return p.kind === "sunset" && there < p.twilight.getTime() - 5 * MIN ? "glow" : "late";
}
