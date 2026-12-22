import { createHash } from "node:crypto";
import type { LatLon } from "./geo";
import { surveyTerrain, type Side, type Terrain } from "./horizon";
import { lookUpOnce } from "./saved";
import stored from "./terrain.json";

const KEPT = stored as Terrain[];
// For a private spot only the shape of the hills is kept, under a scrambled name with no location in it.
const key = (v: LatLon, side: Side, hidden: boolean) => (hidden ? `terrain-mine:${createHash("sha256").update(`${v.lat.toFixed(4)},${v.lon.toFixed(4)}`).digest("hex")}:${side}` : `terrain-usgs10m:${v.lat},${v.lon}:${side}`);

/**
 * The ground around a viewpoint. Kept in the repo for the spots we ship, so their
 * times never wait on a lookup. A new pin is surveyed once, when it is added or reviewed.
 */
export async function loadTerrain(view: LatLon, side: Side, hidden = false): Promise<Terrain | null> {
  if (!hidden) {
    const kept = KEPT.find((t) => t.side === side && t.lat === view.lat && t.lon === view.lon);
    if (kept) return kept;
  }
  return lookUpOnce<Terrain>(key(view, side, hidden), async () => null);
}

export async function surveyAndKeep(view: LatLon, side: Side, hidden = false): Promise<Terrain | null> {
  if (!hidden) {
    const kept = await loadTerrain(view, side);
    if (kept) return kept;
  }
  return lookUpOnce(key(view, side, hidden), async () => {
    const t = await surveyTerrain(view, side);
    return t && hidden ? { ...t, lat: 0, lon: 0 } : t;
  });
}
