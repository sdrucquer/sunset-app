import { distance, type LatLon } from "./geo";
import { DAY, getJson } from "./net";
import { keep, lookUpOnce, warm } from "./saved";

type OsrmRoute = { code: string; routes?: { duration: number; distance: number }[] };

const homeKey = (from: LatLon) => `${from.lat.toFixed(2)},${from.lon.toFixed(2)}`;
const driveKey = (home: string, to: LatLon) => `drive:${home}:${to.lat},${to.lon}`;

/** Measures the drive to many spots with one request, so a long list costs no more than a short one. */
export async function primeDrives(from: LatLon, to: LatLon[]): Promise<void> {
  const home = homeKey(from);
  const missing = await warm(to.map((t) => driveKey(home, t)), 60);
  const ask = to.filter((t) => missing.has(driveKey(home, t))).slice(0, 90);
  if (ask.length < 2) return;
  const [lat, lon] = home.split(",");
  const list = ask.map((t) => `${t.lon.toFixed(5)},${t.lat.toFixed(5)}`).join(";");
  const data = await getJson<{ code: string; durations?: (number | null)[][]; distances?: (number | null)[][] }>(`https://router.project-osrm.org/table/v1/driving/${lon},${lat};${list}?sources=0&annotations=duration,distance`, 7 * DAY);
  const secs = data?.durations?.[0];
  const metres = data?.distances?.[0];
  if (data?.code !== "Ok" || !secs || !metres) return;
  await keep(ask.flatMap((t, i) => (secs[i + 1] != null && metres[i + 1] != null ? [[driveKey(home, t), { seconds: secs[i + 1], metres: metres[i + 1] }] as [string, unknown]] : [])));
}

export type Drive = { minutes: number; km: number; measured: boolean };

/**
 * Typical drive time in minutes from open road data. No live traffic yet.
 * Kept per home area (already rounded to about a kilometre), so a slow road
 * service can't change someone's leave-by time from one visit to the next.
 */
export async function driveMinutes(from: LatLon, to: LatLon, hidden = false): Promise<Drive> {
  const home = homeKey(from);
  const ask = async () => {
    const [lat, lon] = home.split(",");
    // A private place is only ever asked about roughly.
    const digits = hidden ? 3 : 5;
    const data = await getJson<OsrmRoute>(`https://router.project-osrm.org/route/v1/driving/${lon},${lat};${to.lon.toFixed(digits)},${to.lat.toFixed(digits)}?overview=false`, 7 * DAY);
    const r = data?.code === "Ok" ? data.routes?.[0] : undefined;
    return r ? { seconds: r.duration, metres: r.distance } : null;
  };
  // Home areas are rounded to about a kilometre, so anything this near is home.
  if (hidden && distance(from, to) < 1500) return { minutes: 0, km: 0, measured: true };
  const road = hidden ? await ask() : await lookUpOnce(driveKey(home, to), ask, 60);
  // Never been able to measure this one: assume roads wander 35% further than a straight line, at about 50 km/h.
  const metres = road?.metres ?? distance(from, to) * 1.35;
  const seconds = road?.seconds ?? (metres / 50000) * 3600;
  // Add a little for parking and for roads being slower than the map assumes.
  return { minutes: Math.round((seconds / 60) * 1.1 + 2), km: Math.round(metres / 100) / 10, measured: Boolean(road) };
}

export type Walk = { minutes: number; metres: number; climb: number; measured: boolean };

/**
 * Walking time from the car to the view. Distance follows mapped paths; the
 * time uses a steady 4.5 km/h plus one minute for every 10 m climbed, then the
 * person's pace setting.
 */
export function walkTime(trail: { metres: number; climb: number }, pace: number): number {
  return Math.max(2, Math.round(((trail.metres / 1000 / 4.5) * 60 + trail.climb / 10) * pace));
}

export async function walkMinutes(park: LatLon, view: LatLon, pace: number, trail?: { metres: number; climb: number }): Promise<Walk | null> {
  if (trail) return { ...trail, minutes: walkTime(trail, pace), measured: true };
  const straight = distance(park, view);
  if (straight < 40) return null;
  const found = await lookUpOnce(`walk:${park.lat},${park.lon}:${view.lat},${view.lon}`, async () => {
    const [route, elev] = await Promise.all([
      getJson<OsrmRoute>(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${park.lon.toFixed(5)},${park.lat.toFixed(5)};${view.lon.toFixed(5)},${view.lat.toFixed(5)}?overview=false`, 30 * DAY),
      getJson<{ elevation: number[] }>(`https://api.open-meteo.com/v1/elevation?latitude=${park.lat.toFixed(5)},${view.lat.toFixed(5)}&longitude=${park.lon.toFixed(5)},${view.lon.toFixed(5)}`, 30 * DAY),
    ]);
    const routed = route?.code === "Ok" ? route.routes?.[0]?.distance : undefined;
    if (!routed || routed >= straight * 4 || elev?.elevation?.length !== 2) return null;
    return { metres: Math.round(routed), climb: Math.round(Math.max(0, elev.elevation[1] - elev.elevation[0])) };
  });
  // If the path network is missing here, assume the trail wanders 40% further than a straight line.
  const walk = found ?? { metres: Math.round(straight * 1.4), climb: 0 };
  return { ...walk, minutes: walkTime(walk, pace), measured: Boolean(found) };
}
