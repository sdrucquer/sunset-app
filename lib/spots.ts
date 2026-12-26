import type { LatLon } from "./geo";

// Spot list for the Pottstown test area.
//
// Coordinates come from public sources (noted per spot) and are approximate
// until checked on the ground. `fallback*` values are used only when a live
// lookup fails; screens say so when that happens.

export type SunCheck = { date: string; lost: number };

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
  fallbackHikeMin: number;
  fallbackEarlyMin: number;
  /** Our guess at the trees: how tall, and how far the open ground runs before they start. Terrain data can't see them. */
  trees: { heightM: number; clearM: number };
  /** Minutes to be there before the sun goes, when the usual 10 isn't safe yet. */
  settleMin?: number;
  /** Walk from the car to the view, measured along mapped paths. */
  trail?: { metres: number; climb: number };
  /** Whether it can be reached for sunrise, and what to say about it. */
  sunrise: { ok: boolean; note: string };
  /** False for the odd private spot that only faces the morning. */
  sunset?: boolean;
  access: string;
  accessOk: boolean;
  accessSource: string;
  facts: string[];
  mapsQuery: string;
  /** Only on this person's phone. Never saved, shared or listed. */
  private?: boolean;
  /** Their own figures, when they know better than the map. */
  walkMin?: number;
  knownEarlyMin?: number;
  /** Free-licence photo. `link` is its source page; `licence` is shown and linked when the licence asks for it. */
  /** When people on the ground saw the sun go: the date, and minutes before the official time. */
  checks?: SunCheck[];
  photo?: { src: string; credit: string; link?: string; licence?: { name: string; url: string } };
};

/** What to plan at a spot: what was asked for, unless the place only works for the other end of the day. */
export function kindFor(spot: Pick<Spot, "sunset" | "sunrise">, asked: "sunset" | "sunrise"): "sunset" | "sunrise" {
  if (asked === "sunrise" && !spot.sunrise.ok && spot.sunset !== false) return "sunset";
  if (asked === "sunset" && spot.sunset === false && spot.sunrise.ok) return "sunrise";
  return asked;
}

export const SETTLE_MIN = 10;
/** The best sunrise color comes before the sun does, so aim to be at the view this long before the official time. */
export const FIRST_COLOR_MIN = 25;

export const SPOTS: Spot[] = [
  {
    id: "monocacy-hill",
    name: "Monocacy Hill",
    town: "Douglassville",
    tag: "Best under 30 min",
    blurb: "A steep, rocky climb to an overlook just past the top, looking out over the Schuylkill valley.",
    park: { lat: 40.280882, lon: -75.753465 },
    view: { lat: 40.276204, lon: -75.763248 },
    coordSource: "Parking from a published hike report (approximate). View point is the USGS summit location; the real viewing spot is just below it and needs a pin. We allow 10 extra minutes because the trees there haven't been checked.",
    parkAt: "the Geiger Road lot",
    walkWord: "hike",
    fallbackHikeMin: 25,
    fallbackEarlyMin: 10,
    trees: { heightM: 20, clearM: 750 },
    // Nobody has checked the trees around this opening yet, and they could take the sun early.
    settleMin: 20,
    // 1,094 m to the summit, plus the 4 to 5 minutes past it to the overlook that a hiker reported on Dec 22.
    trail: { metres: 1469, climb: 55 },
    // Shanin, Dec 22: good for sunsets, not sunrises.
    sunrise: { ok: false, note: "This one is for sunsets. The overlook doesn't face the sunrise" },
    access: "Township park: open dawn to dusk",
    accessOk: true,
    accessSource: "Amity Township park rules",
    facts: ["428 acres with about 6 miles of trails", "Small lot of 8 or 9 cars; roadside parking on Geiger Road when full", "Stone steps and a rocky scramble near the top", "Keep going past the summit: the overlook is 4 or 5 minutes further"],
    mapsQuery: "Monocacy Hill Recreation Area, Geiger Road, Douglassville, PA",
  },
  {
    id: "welkinweir",
    name: "Welkinweir",
    town: "Pottstown",
    tag: "Closest",
    blurb: "An arboretum and nature preserve around a chain of ponds. Flat, easy, and good for a blanket.",
    park: { lat: 40.1553, lon: -75.6836 },
    view: { lat: 40.15439, lon: -75.68089 },
    coordSource: "Visitor parking from the location code Green Valleys publishes for events. View point is the meadow above the pond, taken from the location stored in a public photo looking toward the winter sunset.",
    parkAt: "the visitor lot west of the main entrance",
    walkWord: "walk",
    fallbackHikeMin: 5,
    fallbackEarlyMin: 15,
    trees: { heightM: 20, clearM: 350 },
    trail: { metres: 820, climb: 15 },
    sunrise: { ok: false, note: "Opens at 9 on weekdays, after sunrise" },
    access: "Grounds open weekdays from 9. Closing time varies, so call ahead for sunset",
    accessOk: false,
    accessSource: "Schuylkill River Greenways listing for Welkinweir",
    facts: ["Home of Green Valleys Watershed Association", "Trail around the pond, with about 2 miles of trails in all", "Connects to the Horse-Shoe Trail", "Runs after-hours evening walks some Fridays"],
    photo: {
      src: "https://commons.wikimedia.org/wiki/Special:FilePath/Panoramic_View_of_the_Pond_at_Welkinweir.jpg?width=960",
      credit: "Photo: Nolabob, cropped",
      link: "https://commons.wikimedia.org/wiki/File:Panoramic_View_of_the_Pond_at_Welkinweir.jpg",
      licence: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    },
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
    fallbackHikeMin: 30,
    fallbackEarlyMin: 5,
    trees: { heightM: 20, clearM: 1000 },
    trail: { metres: 2309, climb: 145 },
    sunrise: { ok: true, note: "Preserve hours not confirmed yet, and it's a dark walk in" },
    access: "Preserve hours not confirmed yet",
    accessOk: false,
    accessSource: "Berks Nature lists the parking areas; hours still to check",
    facts: ["Klapperthal lot fits about 8 cars", "About 1.1 miles to the Witch's Hat on the usual loop", "Rocky in places, so wear proper shoes", "Other lots: South 15th Street, South 27th Street, 10th and South"],
    photo: {
      src: "https://commons.wikimedia.org/wiki/Special:FilePath/A_view_from_point_lookout%2C_on_Neversink_Mountain._The_Reading_Co._R._R._tracks_can_be_seen_as_well_as_Klapperthal_Dam_in_the_Schuylkill_River%2C_near_Reading%2C_Pa_%2870218%29.jpg?width=960",
      credit: "Vintage postcard, 1930s-40s, Boston Public Library",
      link: "https://commons.wikimedia.org/wiki/File:A_view_from_point_lookout%2C_on_Neversink_Mountain._The_Reading_Co._R._R._tracks_can_be_seen_as_well_as_Klapperthal_Dam_in_the_Schuylkill_River%2C_near_Reading%2C_Pa_%2870218%29.jpg",
    },
    mapsQuery: "Klapperthal Road trailhead, Neversink Mountain Preserve, Reading, PA",
  },
];

export function getSpot(id: string): Spot | undefined {
  return SPOTS.find((s) => s.id === id);
}

export function mapsLink(spot: Spot): string {
  return "https://maps.apple.com/?daddr=" + encodeURIComponent(spot.mapsQuery);
}
