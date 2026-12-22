import { SETTLE_MIN, type Spot } from "./spots";
import { clock, type SunDay } from "./sun";

const MIN = 60 * 1000;

export type Plan = {
  spot: Spot;
  leave: Date;
  park: Date;
  atView: Date;
  ridge: Date;
  sunset: Date;
  dark: Date;
  leaveStr: string;
  parkStr: string;
  atViewStr: string;
  ridgeStr: string;
  sunsetStr: string;
  darkStr: string;
};

/**
 * Leave-by time = when the sun really disappears here
 *   - time to settle in - the walk - the drive.
 */
export function planFor(spot: Spot, sun: SunDay): Plan {
  const ridge = new Date(sun.sunset.getTime() - spot.ridgeEarlyMin * MIN);
  const atView = new Date(ridge.getTime() - SETTLE_MIN * MIN);
  const park = new Date(atView.getTime() - spot.hikeMin * MIN);
  const leave = new Date(park.getTime() - spot.driveMin * MIN);
  return {
    spot,
    leave,
    park,
    atView,
    ridge,
    sunset: sun.sunset,
    dark: sun.dark,
    leaveStr: clock(leave),
    parkStr: clock(park),
    atViewStr: clock(atView),
    ridgeStr: clock(ridge),
    sunsetStr: clock(sun.sunset),
    darkStr: clock(sun.dark),
  };
}
