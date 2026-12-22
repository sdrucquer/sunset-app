// Spot list for the Pottstown test area.
//
// PLACEHOLDER DATA: driveMin, hikeMin and ridgeEarlyMin are sample numbers, not
// measurements. They get replaced by real drive times, trail times and the
// computed skyline once the pins and terrain data are in (see docs/PLAN.md).

export type Spot = {
  id: string;
  name: string;
  town: string;
  tag: string;
  driveMin: number;
  hikeMin: number;
  walkWord: "hike" | "walk";
  /** Minutes before the official sunset that the sun drops behind the ridge or trees here. */
  ridgeEarlyMin: number;
  access: string;
  accessOk: boolean;
  parkAt: string;
  mapsQuery: string;
};

export const SETTLE_MIN = 10;

export const SPOTS: Spot[] = [
  {
    id: "monocacy-hill",
    name: "Monocacy Hill",
    town: "Douglassville",
    tag: "Best under 30 min",
    driveMin: 16,
    hikeMin: 15,
    walkWord: "hike",
    ridgeEarlyMin: 20,
    access: "Open until dusk",
    accessOk: true,
    parkAt: "the Geiger Road lot",
    mapsQuery: "Monocacy Hill Recreation Area, Douglassville, PA",
  },
  {
    id: "welkinweir",
    name: "Welkinweir",
    town: "Pottstown",
    tag: "Closest",
    driveMin: 12,
    hikeMin: 5,
    walkWord: "walk",
    ridgeEarlyMin: 20,
    access: "Posted hours: closed evenings",
    accessOk: false,
    parkAt: "the Prizer Road lot",
    mapsQuery: "Welkinweir, 1368 Prizer Road, Pottstown, PA",
  },
  {
    id: "neversink",
    name: "Neversink Mountain",
    town: "Reading",
    tag: "Biggest view",
    driveMin: 28,
    hikeMin: 30,
    walkWord: "hike",
    ridgeEarlyMin: 5,
    access: "Check posted hours",
    accessOk: false,
    parkAt: "the trailhead lot",
    mapsQuery: "Neversink Mountain Preserve, Reading, PA",
  },
];

export function getSpot(id: string): Spot | undefined {
  return SPOTS.find((s) => s.id === id);
}

export function mapsLink(spot: Spot): string {
  return "https://maps.apple.com/?daddr=" + encodeURIComponent(spot.mapsQuery);
}
