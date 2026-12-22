import { getForecast } from "./forecast";
import { readHome, readPace } from "./home";
import { planFor } from "./plan";
import { SPOTS } from "./spots";
import { nextSunDay } from "./sun";

/** Everything the Tonight and Spots tabs need, worked out for the saved home area. */
export async function loadTonight(forDate?: string) {
  const [home, pace] = await Promise.all([readHome(), readPace()]);
  const sun = nextSunDay(home, new Date(), forDate);
  const [forecast, ...plans] = await Promise.all([getForecast(home, sun.sunset), ...SPOTS.map((s) => planFor(s, sun, home, pace))]);
  // Closest first by default; the Tonight tab keeps the editorial order.
  return { home, pace, sun, forecast, plans };
}

export async function loadSpotPlan(id: string, forDate?: string) {
  const spot = SPOTS.find((s) => s.id === id);
  if (!spot) return null;
  const [home, pace] = await Promise.all([readHome(), readPace()]);
  const sun = nextSunDay(home, new Date(), forDate);
  const plan = await planFor(spot, sun, home, pace);
  return { home, sun, plan, spot };
}
