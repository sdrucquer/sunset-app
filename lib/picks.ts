import type { SpotRating } from "./next";
import type { Plan } from "./plan";

export type Pick = { plan: Plan; tag: string };

/** How open the view toward the sun is: lower skyline is better, and height above it helps. */
function openness(p: Plan): number {
  if (!p.horizon) return -99;
  const line = p.horizon.wooded;
  return -line.reduce((a, b) => a + b, 0) / line.length;
}

/**
 * Up to three to offer: the best sky close by, the closest, and the biggest view.
 * Ones that can still be reached come first; long hikes only when nothing else is left.
 */
export function choosePicks(plans: Plan[], ratings: Record<string, SpotRating | null>, now: Date): Pick[] {
  const score = (p: Plan) => ratings[p.spot.id]?.score ?? 0;
  const inTime = plans.filter((p) => p.leave >= now);
  const pool = inTime.length ? inTime : plans;
  const easy = pool.filter((p) => p.hikeMin <= 50 && p.driveMin <= 75);
  const from = easy.length >= 3 ? easy : pool;
  const out: Pick[] = [];
  const add = (p: Plan | undefined, tag: string) => {
    if (p && !out.some((x) => x.plan === p)) out.push({ plan: p, tag });
  };
  const left = () => from.filter((p) => !out.some((x) => x.plan === p));
  const closest = [...from].sort((a, b) => a.driveMin - b.driveMin)[0];
  // Officially open ones rank ahead when the skies are about as good.
  const worth = (p: Plan) => score(p) + (p.spot.accessOk ? 6 : 0) - p.driveMin / 10;
  const near = from.filter((p) => p !== closest && p.driveMin <= 30).sort((a, b) => worth(b) - worth(a))[0];
  add(near, "Best under 30 min");
  add(closest, "Closest");
  add(left().sort((a, b) => openness(b) - openness(a) || score(b) - score(a))[0], "Biggest view");
  while (out.length < Math.min(3, from.length)) add(left().sort((a, b) => worth(b) - worth(a))[0], "Worth the drive");
  return out;
}
