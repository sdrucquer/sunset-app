import { distance, type LatLon } from "./geo";
import { DAY, getJson } from "./net";

type OsrmRoute = { code: string; routes?: { duration: number; distance: number }[] };

/** Typical drive time in minutes from open road data. No live traffic yet. */
export async function driveMinutes(from: LatLon, to: LatLon): Promise<{ minutes: number; km: number } | null> {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lon.toFixed(5)},${from.lat.toFixed(5)};${to.lon.toFixed(5)},${to.lat.toFixed(5)}?overview=false`;
  const data = await getJson<OsrmRoute>(url, 7 * DAY);
  const r = data?.code === "Ok" ? data.routes?.[0] : undefined;
  if (!r) return null;
  // Add a little for parking and for roads being slower than the map assumes.
  return { minutes: Math.round((r.duration / 60) * 1.1 + 2), km: Math.round(r.distance / 100) / 10 };
}

export type Walk = { minutes: number; metres: number; climb: number; measured: boolean };

/**
 * Walking time from the car to the view. Distance follows mapped paths; the
 * time uses a steady 4.5 km/h plus one minute for every 10 m climbed, then the
 * person's pace setting.
 */
export async function walkMinutes(park: LatLon, view: LatLon, pace: number): Promise<Walk | null> {
  const straight = distance(park, view);
  if (straight < 40) return null;
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${park.lon.toFixed(5)},${park.lat.toFixed(5)};${view.lon.toFixed(5)},${view.lat.toFixed(5)}?overview=false`;
  const [route, elev] = await Promise.all([
    getJson<OsrmRoute>(url, 30 * DAY),
    getJson<{ elevation: number[] }>(`https://api.open-meteo.com/v1/elevation?latitude=${park.lat.toFixed(5)},${view.lat.toFixed(5)}&longitude=${park.lon.toFixed(5)},${view.lon.toFixed(5)}`, 30 * DAY),
  ]);
  const routed = route?.code === "Ok" ? route.routes?.[0]?.distance : undefined;
  // If the path network is missing here, assume the trail wanders 40% further than a straight line.
  const metres = routed && routed < straight * 4 ? routed : straight * 1.4;
  const climb = elev?.elevation?.length === 2 ? Math.max(0, elev.elevation[1] - elev.elevation[0]) : 0;
  const minutes = ((metres / 1000 / 4.5) * 60 + climb / 10) * pace;
  return { minutes: Math.max(2, Math.round(minutes)), metres: Math.round(metres), climb: Math.round(climb), measured: Boolean(routed) };
}
