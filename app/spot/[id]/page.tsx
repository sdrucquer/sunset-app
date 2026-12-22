import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import InviteButton from "@/components/InviteButton";
import Skyline from "@/components/Skyline";
import TestNote from "@/components/TestNote";
import { readHomeLabel } from "@/lib/home";
import { loadSpotPlan } from "@/lib/tonight";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function SpotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadSpotPlan(id);
  if (!data) notFound();
  const { plan, spot, sun } = data;
  const homeLabel = await readHomeLabel();

  return (
    <>
      <div className="hero" style={{ height: 220, background: spot.photo ? `#3A2350 url("${spot.photo.src}") center / cover no-repeat` : "#3A2350" }}>
        <BackLink href="/" label="Back to the three picks" />
        <span className="note" style={{ position: "absolute", left: 12, right: 12, bottom: 10, textAlign: spot.photo ? "right" : "center", color: "#E2D2E8" }}>
          {spot.photo ? (
            <span style={{ color: "#FFF4E6", background: "rgba(23,17,31,0.75)", padding: "2px 6px", borderRadius: 6 }}>
              <a href={spot.photo.link} style={{ color: "inherit" }}>{spot.photo.credit}</a>
              {spot.photo.licence && <>{" · "}<a href={spot.photo.licence.url} style={{ color: "inherit" }}>{spot.photo.licence.name}</a></>}
            </span>
          ) : "Photo from this spot coming soon"}
        </span>
      </div>

      <main className="body" style={{ gap: 12 }}>
        <div className="stack" style={{ gap: 6 }}>
          <span className="tag">{spot.tag}</span>
          <h1 className="display h1">{spot.name}</h1>
          <p className="sub">{spot.blurb}</p>
          <p className="note" style={{ color: spot.accessOk ? "#C9B8CF" : "#FFC56B" }}>{spot.access}</p>
        </div>

        <section className="card stack" style={{ gap: 10, borderColor: "transparent" }} aria-label="When the sun disappears here">
          {plan.horizon && <Skyline horizon={plan.horizon} at={spot.view} sunset={plan.sunset} hidden={plan.ridge} trees={spot.treeAllowanceDeg} />}
          <div className="row" style={{ gap: 16, fontSize: 13 }}>
            <span>
              <strong className="gold">{plan.ridgeStr}</strong> here
            </span>
            <span className="note">{plan.sunsetStr} official</span>
          </div>
          <p className="note">
            {plan.earlyMin > 0
              ? `The skyline to the ${plan.sunDirection} hides the sun about ${plan.earlyMin} minutes early. The times below allow for it.`
              : plan.earlyMin < 0
                ? `You're high above the land to the ${plan.sunDirection}, so the sun stays up about ${-plan.earlyMin} min longer here than the official time.`
                : `The view to the ${plan.sunDirection} is open, so the sun sets here at about the official time.`}
          </p>
          {plan.horizon && (
            <p className="note">
              Solid shape: the real hills, from elevation data. Dashed line: our guess for trees.
              {plan.earlyHillsMin != null && ` From the land alone, the sun goes ${Math.abs(plan.earlyHillsMin)} min ${plan.earlyHillsMin < 0 ? "after" : "before"} the official time. The tree guess makes that ${Math.abs(plan.earlyMin)} min ${plan.earlyMin < 0 ? "after" : "before"}.`}
            </p>
          )}
          {plan.earlyReal && plan.earlyMin >= 35 && (
            <p className="note" style={{ color: "#FFC56B" }}>That&rsquo;s unusually early, so we may have the wrong standing point. Treat this time as rough until someone checks it.</p>
          )}
        </section>

        <ol className="timeline">
          <li><span className="t">{plan.leaveStr}</span><span className="dot" /><span className="what">Leave home ({plan.driveMin} min drive from {homeLabel})</span></li>
          <li><span className="t">{plan.parkStr}</span><span className="dot" /><span className="what">Park at {spot.parkAt}</span></li>
          <li><span className="t">{plan.atViewStr}</span><span className="dot" /><span className="what">At the view, 10 minutes early</span></li>
          <li className="key"><span className="t">{plan.ridgeStr}</span><span className="dot" /><span className="what">The sun meets the skyline</span></li>
          <li className="last"><span className="t">{plan.darkStr}</span><span className="dot" /><span className="what">Dark. Bring a light</span></li>
        </ol>

        <div className="row" style={{ gap: 10 }}>
          <Link href={`/leave/${spot.id}`} className="btn" style={{ flex: 1 }}>I&rsquo;m going</Link>
          <InviteButton spotId={spot.id} spotName={spot.name} date={sun.date} />
        </div>

        <section className="card stack" style={{ gap: 8, borderColor: "transparent" }}>
          <span className="label" style={{ fontSize: 11 }}>Good to know</span>
          <ul className="facts">{spot.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        </section>

        <details className="card" style={{ borderColor: "transparent" }}>
          <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600, minHeight: 28 }}>How these times were worked out</summary>
          <div className="stack" style={{ gap: 6, marginTop: 10 }}>
            <div className="kv"><span>Drive</span><span>{plan.driveReal ? `${plan.driveMin} min, ${plan.driveKm} km by road from your home area (typical${plan.rushHour ? ", plus 15% for weekday traffic" : ""}; not live traffic)` : `${plan.driveMin} min (stored estimate; live lookup failed)`}</span></div>
            <div className="kv"><span>{spot.walkWord === "hike" ? "Hike" : "Walk"}</span><span>{plan.hikeMetres != null ? `${plan.hikeMin} min for ${(plan.hikeMetres / 1609).toFixed(1)} mi and ${Math.round((plan.hikeClimb ?? 0) * 3.28)} ft of climb${plan.hikeReal ? "" : " (straight-line estimate)"}` : `${plan.hikeMin} min (stored estimate; view point not pinned yet)`}</span></div>
            <div className="kv"><span>Sun hidden early</span><span>{plan.earlyReal ? `${plan.earlyMin} min: the land sits ${Math.abs(plan.terrainDeg ?? 0)}° ${(plan.terrainDeg ?? 0) < 0 ? "below" : "above"} level to the ${plan.sunDirection}, plus ${spot.treeAllowanceDeg}° allowed for trees` : `${plan.earlyMin} min (stored estimate; terrain lookup failed)`}</span></div>
            <div className="kv"><span>Settle-in time</span><span>10 min before the sun goes</span></div>
            <div className="kv"><span>Hours</span><span>{spot.accessSource}</span></div>
            <p className="note">{spot.coordSource} Terrain is 90 m elevation data, which sees hills but not trees or buildings.</p>
          </div>
        </details>
        <TestNote estimated={!plan.driveReal || !plan.earlyReal} />
      </main>
    </>
  );
}
