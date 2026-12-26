import tzlookup from "@photostructure/tz-lookup";
import { TZ } from "./constants";
import type { LatLon } from "./geo";

/** The time zone at a place, like "Europe/Madrid". Works offline from a small map of the world. */
export function zoneFor(at: LatLon): string {
  try {
    return tzlookup(at.lat, at.lon);
  } catch {
    return TZ;
  }
}
