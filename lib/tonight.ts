import { getForecast } from "./forecast";
import { readHome, readPace } from "./home";
import { planFor } from "./plan";
import { SPOTS } from "./spots";
import { nextSunDay } from "./sun";

/** Everything the Tonight and Spots tabs need, worked out for the saved home area. */
export async function loadTonight(forDate?: string) {
  const [home, pace] = await Promise.all([readHome(), readPace()]);
  const sun = nextSunDay(home, new Date(), forDate);
  // The two evenings after this one, for the "coming up" strip.
  const later = [1, 2].map((n) => nextSunDay(home, new Date(), new Date(Date.parse(`${sun.date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)));
  const outlookWork = Promise.all(later.map(async (day) => ({ date: day.date, forecast: await getForecast(home, day.sunset) })));
  const [forecast, ...plans] = await Promise.all([getForecast(home, sun.sunset), ...SPOTS.map((s) => planFor(s, sun, home, pace))]);
  // Closest first by default; the Tonight tab keeps the editorial order.
  const outlook = (await outlookWork).filter((o) => o.forecast);
  return { home, pace, sun, forecast, plans, outlook };
}

export async function loadSpotPlan(id: string, forDate?: string) {
  const spot = SPOTS.find((s) => s.id === id);
  if (!spot) return null;
  const [home, pace] = await Promise.all([readHome(), readPace()]);
  const sun = nextSunDay(home, new Date(), forDate);
  const plan = await planFor(spot, sun, home, pace);
  return { home, sun, plan, spot };
}
