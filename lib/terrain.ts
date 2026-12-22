import { surveyTerrain, type Side, type Terrain } from "./horizon";
import type { LatLon } from "./geo";
import { lookUpOnce } from "./saved";
import stored from "./terrain.json";

const KEPT = stored as Terrain[];

/**
 * The ground around a viewpoint. Kept in the repo for the spots we ship, so their
 * times never wait on a lookup. A new or moved pin is surveyed once and saved.
 */
export async function loadTerrain(view: LatLon, side: Side): Promise<Terrain | null> {
  const kept = KEPT.find((t) => t.side === side && t.lat === view.lat && t.lon === view.lon);
  if (kept) return kept;
  return lookUpOnce(`terrain-v2:${view.lat},${view.lon}:${side}`, () => surveyTerrain(view, side));
}
