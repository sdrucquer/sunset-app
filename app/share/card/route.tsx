import { ImageResponse } from "next/og";
import { cardFonts } from "@/lib/cardFonts";
import { DEFAULT_HOME } from "@/lib/constants";
import { getForecast } from "@/lib/forecast";
import { nextReachable } from "@/lib/next";
import { choosePicks } from "@/lib/picks";
import { ampm, dayLabel } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BANDS: [number, string][] = [[0, "#2A1A47"], [230, "#4A2260"], [330, "#872C62"], [410, "#C4414F"], [475, "#EC683B"], [525, "#F7953F"], [565, "#FFC56B"]];
const PHONE_BANDS: [number, string][] = [[0, "#2A1A47"], [130, "#4A2260"], [165, "#872C62"], [195, "#C4414F"], [220, "#EC683B"], [240, "#FFC56B"]];

// The picture that goes with a link to the app. The phone shows real times for the
// next sunset from the default home area, with its date, never the sender's own.
export async function GET() {
  const now = new Date();
  const { day, plans } = await nextReachable("sunset", DEFAULT_HOME, 1, now);
  const f = await getForecast(DEFAULT_HOME, day, now);
  const p = choosePicks(plans, {}, now)[0].plan;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: "#17111F", color: "#FFF4E6", fontFamily: "Text", overflow: "hidden" }}>
        {BANDS.map(([top, color], i) => (
          <div key={top} style={{ position: "absolute", left: 0, top, width: 1200, height: (BANDS[i + 1]?.[0] ?? 630) - top + 1, background: color }} />
        ))}
        <div style={{ position: "absolute", left: 606, top: 420, width: 140, height: 140, borderRadius: 140, background: "#FFF0CF" }} />
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M0 540 L160 488 L345 522 L523 480 L695 506 L862 478 L1034 524 L1200 492 L1200 630 L0 630Z" fill="#3A2350" />
          <path d="M0 602 L215 552 L400 588 L603 540 L770 584 L960 550 L1200 594 L1200 630 L0 630Z" fill="#17111F" />
        </svg>
        <div style={{ position: "absolute", left: 72, top: 84, width: 640, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 82, fontFamily: "Display", fontWeight: 800, lineHeight: 1.06, letterSpacing: -2 }}>Know exactly when to leave for the sunset.</div>
          <div style={{ display: "flex", fontSize: 32, marginTop: 24, color: "#E2D2E8", lineHeight: 1.35 }}>Sky, spot, drive and hike, in one time.</div>
        </div>
        <div style={{ position: "absolute", left: 800, top: 54, width: 316, height: 640, display: "flex", flexDirection: "column", borderRadius: 46, border: "9px solid #0F0A15", background: "#17111F", overflow: "hidden" }}>
          <div style={{ display: "flex", position: "relative", width: 298, height: 272 }}>
            {PHONE_BANDS.map(([top, color], i) => (
              <div key={top} style={{ position: "absolute", left: 0, top, width: 298, height: (PHONE_BANDS[i + 1]?.[0] ?? 272) - top, background: color }} />
            ))}
            <div style={{ position: "absolute", left: 196, top: 190, width: 44, height: 44, borderRadius: 44, background: "#FFF0CF" }} />
            <svg width="298" height="272" viewBox="0 0 298 272" style={{ position: "absolute", left: 0, top: 0 }}>
              <path d="M0 234 L52 216 L112 232 L170 206 L236 226 L298 212 L298 272 L0 272Z" fill="#3A2350" />
              <path d="M0 262 L70 242 L140 258 L210 238 L298 260 L298 272 L0 272Z" fill="#17111F" />
            </svg>
            <div style={{ position: "absolute", left: 22, top: 34, display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 16, color: "#E2D2E8" }}>{`Sunset · ${dayLabel(day.date)}`}</div>
              <div style={{ display: "flex", fontSize: 44, fontFamily: "Display", fontWeight: 800, marginTop: 6 }}>{f ? f.word : "Next up"}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", margin: "8px 16px", padding: "16px 18px", borderRadius: 22, border: "2px solid #FFC56B", background: "#2B2038" }}>
            <div style={{ display: "flex", fontSize: 24, fontFamily: "Display", fontWeight: 800 }}>{p.spot.name}</div>
            <div style={{ display: "flex", fontSize: 16, color: "#C9B8CF", marginTop: 4 }}>{`${p.driveMin} min drive · ${p.hikeMin} min ${p.spot.walkWord}`}</div>
            <div style={{ display: "flex", fontSize: 16, color: "#C9B8CF", marginTop: 16 }}>Leave by</div>
            <div style={{ display: "flex", alignItems: "baseline", color: "#FFC56B" }}>
              <div style={{ display: "flex", fontSize: 66, fontFamily: "Display", fontWeight: 800, lineHeight: 1.05 }}>{p.leaveStr}</div>
              <div style={{ display: "flex", fontSize: 24, marginLeft: 8 }}>{ampm(p.leave, p.tz)}</div>
            </div>
          </div>
          <div style={{ display: "flex", margin: "2px 16px", height: 90, borderRadius: 22, background: "#221A2E" }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await cardFonts(), headers: { "Cache-Control": "public, max-age=600, s-maxage=600" } },
  );
}
