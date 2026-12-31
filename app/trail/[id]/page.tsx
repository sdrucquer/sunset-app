import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import { TrailCountdown } from "@/components/Countdown";
import GoneCard, { sunsetNow } from "@/components/GoneCard";
import TestNote from "@/components/TestNote";
import TrailMap from "@/components/TrailMap";
import { loadSpotPlan, type When } from "@/lib/next";
import { whenQuery } from "@/lib/sun";
import { TRAIL_MAPS } from "@/lib/trailMaps";

export const dynamic = "force-dynamic";

export default async function TrailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<When> }) {
  const { id } = await params;
  const data = await loadSpotPlan(id, await searchParams);
  if (!data) notFound();
  const { plan, spot, day } = data;
  const trail = Object.hasOwn(TRAIL_MAPS, spot.id) ? TRAIL_MAPS[spot.id] : undefined;
  const back = <BackLink href={`/leave/${spot.id}${whenQuery(day)}`} label="Back to the countdown" />;

  return (
    <>
      {trail ? (
        <div style={{ position: "relative" }}>
          <TrailMap line={trail.line} />
          {back}
        </div>
      ) : (
        <div className="hero" style={{ height: 300, background: "#221A2E" }}>
          <svg viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g fill="none" stroke="#3A2E4A" strokeWidth="1.5">
              <path d="M-10 250 C 80 200, 150 260, 240 220 S 360 170, 400 200" />
              <path d="M-10 190 C 70 150, 160 200, 230 155 S 350 110, 400 140" />
              <path d="M-10 130 C 60 100, 150 135, 220 95 S 340 50, 400 80" />
              <path d="M40 70 C 110 40, 180 70, 240 38 S 330 0, 400 20" />
            </g>
            <path d="M72 262 C 124 244, 92 204, 152 186 S 232 168, 212 128 S 268 96, 298 62" fill="none" stroke="#FFC56B" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
            <circle cx="72" cy="262" r="16" fill="#17111F" stroke="#C9B8CF" strokeWidth="1.5" />
            <text x="72" y="267" textAnchor="middle" fontFamily="Inter Variable, sans-serif" fontSize="14" fontWeight="600" fill="#FFF4E6">P</text>
            <circle cx="298" cy="62" r="15" fill="#FFF0CF" />
          </svg>
          {back}
        </div>
      )}

      <main className="body" style={{ gap: 12 }}>
        <div className="stack" style={{ gap: 6 }}>
          <span className="label">{spot.name} · on foot</span>
          <h1 className="display" style={{ fontSize: 36, lineHeight: "40px" }}>
            {plan.hikeMin} min to the view
          </h1>
          <TrailCountdown ridgeIso={plan.ridge.toISOString()} atViewIso={plan.atView.toISOString()} kind={plan.kind} hikeMin={plan.hikeMin} ridgeStr={plan.ridgeStr} />
        </div>

        {plan.hikeMin > 10 && (
          <div className="card row" style={{ gap: 12, borderColor: "transparent" }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" style={{ flexShrink: 0 }}>
              <path d="M8 3h6l-1 5 2 3v8H7v-8l2-3-1-5zM7 13h8" fill="none" stroke="#FFC56B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 14, lineHeight: "20px" }}>{plan.kind === "sunset" ? `Dark by ${plan.twilightStr}. Take a light for the walk down.` : `Still dark until about ${plan.twilightStr}. Take a light for the walk up.`}</span>
          </div>
        )}

        {plan.kind === "sunset" && sunsetNow(plan.ridge, plan.official, new Date()) && <GoneCard spot={spot.id} />}
        <Link href={plan.kind === "sunset" && new Date() < plan.ridge ? `/gone?spot=${spot.id}` : `/after/${spot.id}${whenQuery(day)}`} className="btn" style={{ marginTop: 6 }}>
          I made it
        </Link>
        {trail && (
          <section className="stack" style={{ gap: 12, margin: "6px 0" }}>
            <h2 className="h2">The way up</h2>
            <ol className="trailsteps">
              {trail.steps.map((s) => <li key={s.at}><b>{s.at}</b><span>{s.text}</span></li>)}
            </ol>
            <p className="note">{trail.walked ? `Walked by ${trail.walked}.` : "From OpenStreetMap. We haven't walked this route to check it yet."} If a sign says something different, go with the sign. The map may not load without signal, so look at it before you leave the car.</p>
          </section>
        )}
        {!trail && <p className="note" style={{ textAlign: "center" }}>The drawing isn&rsquo;t a map. We don&rsquo;t have a trail map yet, so check the park&rsquo;s own map or signs before you set off.</p>}
        <TestNote estimated={!plan.terrainReal} />
      </main>
    </>
  );
}
