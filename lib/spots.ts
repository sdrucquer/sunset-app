import type { LatLon } from "./geo";

// Spot list for the Pottstown test area.
//
// Coordinates come from public sources (noted per spot) and are approximate
// until checked on the ground. `fallback*` values are used only when a live
// lookup fails; screens say so when that happens.

export type Spot = {
  id: string;
  name: string;
  town: string;
  tag: string;
  blurb: string;
  park: LatLon;
  view: LatLon;
  coordSource: string;
  parkAt: string;
  walkWord: "hike" | "walk";
  fallbackDriveMin: number;
  fallbackHikeMin: number;
  fallbackEarlyMin: number;
  /** Extra skyline height in degrees for trees, which the terrain data cannot see. */
  treeAllowanceDeg: number;
  access: string;
  accessOk: boolean;
  accessSource: string;
  facts: string[];
  mapsQuery: string;
  photo?: { src: string; credit: string; link: string };
};

export const SETTLE_MIN = 10;

export const SPOTS: Spot[] = [
  {
    id: "monocacy-hill",
    name: "Monocacy Hill",
    town: "Douglassville",
    tag: "Best under 30 min",
    blurb: "A steep, rocky climb to an opening just below the top, looking out over the Schuylkill valley.",
    park: { lat: 40.280882, lon: -75.753465 },
    view: { lat: 40.276204, lon: -75.763248 },
    coordSource: "Parking from a published hike report (approximate). View point is the USGS summit location; the real viewing spot is just below it and needs a pin.",
    parkAt: "the Geiger Road lot",
    walkWord: "hike",
    fallbackDriveMin: 16,
    fallbackHikeMin: 25,
    fallbackEarlyMin: 10,
    treeAllowanceDeg: 1.5,
    access: "Township park: open dawn to dusk",
    accessOk: true,
    accessSource: "Amity Township park rules",
    facts: ["428 acres with about 6 miles of trails", "Small lot of 8 or 9 cars; roadside parking on Geiger Road when full", "Stone steps and a rocky scramble near the top", "The best view is an opening just below the true summit"],
    mapsQuery: "Monocacy Hill Recreation Area, Geiger Road, Douglassville, PA",
  },
  {
    id: "welkinweir",
    name: "Welkinweir",
    town: "Pottstown",
    tag: "Closest",
    blurb: "An arboretum and nature preserve around a chain of ponds. Flat, easy, and good for a blanket.",
    park: { lat: 40.1553, lon: -75.6836 },
    view: { lat: 40.15361, lon: -75.68194 },
    coordSource: "Visitor parking from the location code Green Valleys publishes for events. View point is the estate's listed map location near the pond, to be replaced by a pin.",
    parkAt: "the visitor lot west of the main entrance",
    walkWord: "walk",
    fallbackDriveMin: 15,
    fallbackHikeMin: 5,
    fallbackEarlyMin: 15,
    treeAllowanceDeg: 3,
    access: "Grounds open weekdays from 9. Closing time varies, so call ahead for sunset",
    accessOk: false,
    accessSource: "Schuylkill River Greenways listing for Welkinweir",
    facts: ["Home of Green Valleys Watershed Association", "Trail around the pond, with about 2 miles of trails in all", "Connects to the Horse-Shoe Trail", "Runs after-hours evening walks some Fridays"],
    mapsQuery: "Welkinweir, 1368 Prizer Road, Pottstown, PA 19465",
  },
  {
    id: "neversink",
    name: "Neversink Mountain",
    town: "Reading",
    tag: "Biggest view",
    blurb: "The stone Witch's Hat pavilion and a cliff-line overlook above Reading and the Schuylkill.",
    park: { lat: 40.3136, lon: -75.8892 },
    view: { lat: 40.322224, lon: -75.896294 },
    coordSource: "Pavilion from a published listing. Parking estimated at the end of Klapperthal Road, to be replaced by a pin.",
    parkAt: "the lot at the end of Klapperthal Road",
    walkWord: "hike",
    fallbackDriveMin: 30,
    fallbackHikeMin: 30,
    fallbackEarlyMin: 5,
    treeAllowanceDeg: 1,
    access: "Preserve hours not confirmed yet",
    accessOk: false,
    accessSource: "Berks Nature lists the parking areas; hours still to check",
    facts: ["Klapperthal lot fits about 8 cars", "About 1.1 miles to the Witch's Hat on the usual loop", "Rocky in places, so wear proper shoes", "Other lots: South 15th Street, South 27th Street, 10th and South"],
    mapsQuery: "Klapperthal Road trailhead, Neversink Mountain Preserve, Reading, PA",
  },
];

export function getSpot(id: string): Spot | undefined {
  return SPOTS.find((s) => s.id === id);
}

export function mapsLink(spot: Spot): string {
  return "https://maps.apple.com/?daddr=" + encodeURIComponent(spot.mapsQuery);
}
