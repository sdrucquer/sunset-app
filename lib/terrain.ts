import type { LatLon } from "./geo";
import { surveyTerrain, type Side, type Terrain } from "./horizon";
import { lookUpOnce } from "./saved";
import stored from "./terrain.json";

const KEPT = stored as Terrain[];
const key = (view: LatLon, side: Side) => `terrain-usgs10m:${view.lat},${view.lon}:${side}`;

/**
 * The ground around a viewpoint. Kept in the repo for the spots we ship, so their
 * times never wait on a lookup. A new or moved pin has to be surveyed first: open
 * /api/terrain?spot=ID&side=west, then side=east.
 */
export async function loadTerrain(view: LatLon, side: Side): Promise<Terrain | null> {
  const kept = KEPT.find((t) => t.side === side && t.lat === view.lat && t.lon === view.lon);
  return kept ?? lookUpOnce<Terrain>(key(view, side), async () => null);
}

export function surveyAndKeep(view: LatLon, side: Side): Promise<Terrain | null> {
  return lookUpOnce(key(view, side), () => surveyTerrain(view, side));
}
