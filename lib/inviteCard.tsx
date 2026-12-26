import { ImageResponse } from "next/og";
import { cardFonts } from "./cardFonts";
import type { Plan } from "./plan";
import type { Spot } from "./spots";
import { ampm, dayLabel, type SunDay } from "./sun";

/** The picture that shows when an invite or a plan is sent in a message. */
export async function inviteCard({ plan, spot, day }: { plan: Plan; spot: Spot; day: SunDay }) {
  const sunset = plan.kind === "sunset";
  const bands: [number, number, string][] = [
    [0, 200, "#2A1A47"],
    [200, 110, "#4A2260"],
    [310, 90, "#872C62"],
    [400, 70, "#C4414F"],
    [470, 55, "#EC683B"],
    [525, 45, "#F7953F"],
    [570, 60, "#FFC56B"],
  ];
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: "#17111F", color: "#FFF4E6", fontFamily: "Text" }}>
        {bands.map(([top, height, color]) => (
          <div key={top} style={{ position: "absolute", left: 0, top, width: 1200, height, background: color }} />
        ))}
        <div style={{ position: "absolute", left: 842, top: 396, width: 150, height: 150, borderRadius: 150, background: "#FFF0CF" }} />
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M0 540 L160 488 L345 522 L523 452 L695 506 L862 464 L1034 512 L1200 476 L1200 630 L0 630Z" fill="#3A2350" />
          <path d="M0 600 L215 548 L400 582 L603 524 L770 570 L960 536 L1200 588 L1200 630 L0 630Z" fill="#17111F" />
        </svg>
        <div style={{ position: "absolute", left: 72, top: 60, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 30, letterSpacing: 3, color: "#E2D2E8" }}>{`${plan.kind.toUpperCase()} · ${dayLabel(day.date).toUpperCase()}`}</div>
          <div style={{ display: "flex", fontSize: 84, fontFamily: "Display", fontWeight: 800, marginTop: 14, maxWidth: 1050 }}>{spot.name}</div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 22 }}>
            <div style={{ display: "flex", fontSize: 44, color: "#FFF4E6", marginRight: 22 }}>Be there by</div>
            <div style={{ display: "flex", fontSize: 128, fontFamily: "Display", fontWeight: 800, color: "#FFC56B" }}>{plan.parkStr}</div>
            <div style={{ display: "flex", fontSize: 44, marginLeft: 16 }}>{ampm(plan.park, plan.tz)}</div>
          </div>
          <div style={{ display: "flex", fontSize: 32, marginTop: 6, padding: "10px 20px", borderRadius: 40, background: "#17111F", alignSelf: "flex-start" }}>{`${plan.hikeMin} min ${spot.walkWord} · ${sunset ? `sun goes at ${plan.ridgeStr}` : `first color ${plan.atViewStr}`}`}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await cardFonts() },
  );
}
