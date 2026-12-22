import { sunAt } from "./horizon";
import type { LatLon } from "./geo";
import type { SunCheck } from "./spots";
import { sunDay, type Kind } from "./sun";

/** How far off our sum can be before we assume the tap was a mistake, or clouds. */
export const MAX_OFF = 30;

/**
 * Minutes to add to the worked-out figure, from what people really saw.
 * The sun sets in a different place through the year, behind different hills, so
 * a sighting counts fully near its own date and fades as the sun moves along the skyline.
 */
export function correction(view: LatLon, kind: Kind, date: string, checks: SunCheck[], base: (date: string) => number): number {
  const bearing = (d: string) => sunAt(sunDay(view, kind, d).time, view).azimuth;
  const here = bearing(date);
  let sum = 0;
  let weight = 0;
  for (const c of checks) {
    const off = c.lost - base(c.date);
    if (Math.abs(off) > MAX_OFF) continue;
    const w = Math.exp(-(((bearing(c.date) - here) / 6) ** 2));
    sum += w * off;
    weight += w;
  }
  // The small constant keeps one sighting from being taken as the whole truth.
  return sum / (weight + 0.25);
}
