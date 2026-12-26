import type { Side } from "./horizon";
import type { Spot } from "./spots";

/** The sides of a spot whose hills its times depend on: west for a sunset, east for a sunrise. */
export const sidesFor = (s: Pick<Spot, "sunset" | "sunrise">): Side[] => [...(s.sunset === false ? [] : (["west"] as const)), ...(s.sunrise.ok ? (["east"] as const) : [])];

/** The next few surveys to do, spots people can already see first. */
export async function missingHills(spots: Spot[], has: (s: Spot, side: Side) => Promise<boolean>, max: number): Promise<{ spot: Spot; side: Side }[]> {
  const out: { spot: Spot; side: Side }[] = [];
  const seen = new Set<string>();
  for (const spot of spots) {
    if (seen.has(spot.id)) continue;
    seen.add(spot.id);
    for (const side of sidesFor(spot)) {
      if (out.length >= max) return out;
      if (!(await has(spot, side))) out.push({ spot, side });
    }
  }
  return out;
}
