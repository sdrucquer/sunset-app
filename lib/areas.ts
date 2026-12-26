import { distance, type LatLon } from "./geo";

/** About 100 miles. Past this nobody is going for an evening, so a spot isn't offered. */
export const REACH_M = 160_000;

/**
 * The spots around someone, so one area's never turn up in another's. If we have
 * nothing near them at all they get the whole list, and the home screen says why.
 */
export function around<T extends { view: LatLon }>(home: LatLon, spots: T[]): T[] {
  const near = spots.filter((s) => distance(home, s.view) <= REACH_M);
  return near.length ? near : spots;
}

/** Places we cover outside the US. Pennsylvania has streets called Madrid and Toledo, so these skip the search near home. */
const SPAIN = /\b(spain|espa[nñ]a|madrid|toledo,?\s+spain|segovia|[áa]vila|el escorial)\b/i;
export const namesSpain = (q: string) => SPAIN.test(q) && !namesAnotherState(q);

const STATES = "alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming";
const SHORT = "al|ak|az|ar|ca|co|ct|de|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy";
const ELSEWHERE = new RegExp(`(?:[,\\s](?:${STATES})|,\\s*(?:${SHORT})|\\s(?:${SHORT.toUpperCase()}))\\.?(?:\\s+\\d{5})?(?:,?\\s*usa?)?\\s*$`);

/** Whether a typed address ends in a state other than Pennsylvania, like "Lebanon, NH". There's a Lebanon here too. */
export function namesAnotherState(q: string): boolean {
  // Two-letter states count without a comma only in capitals, so "come on in" isn't Indiana.
  return ELSEWHERE.test(q.toLowerCase()) || new RegExp(`\\s(?:${SHORT.toUpperCase()})(?:\\s+\\d{5})?\\s*$`).test(q);
}
