import Link from "next/link";
import Sky from "@/components/Sky";
import TestNote from "@/components/TestNote";
import { readHome } from "@/lib/home";
import { planFor } from "@/lib/plan";
import { SPOTS } from "@/lib/spots";
import { clock, dayLabel, nextSunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

export default async function TonightPage() {
  const home = await readHome();
  const sun = nextSunDay(home);
  const plans = SPOTS.map((spot) => planFor(spot, sun));
  const when = sun.isTomorrow ? "Tomorrow" : "Tonight";

  return (
    <>
      <div className="hero" style={{ height: 296 }}>
        <Sky height={296} mood="tonight" label="Sunset sky with the sun meeting a ridge" />
        <div className="hero-text stack" style={{ gap: 8 }}>
          <span className="label" style={{ color: "#E2D2E8" }}>
            {when} · {dayLabel(sun.date)}
          </span>
          <h1 className="display" style={{ fontSize: 40, lineHeight: "42px" }}>Sunset at {clock(sun.sunset)}.</h1>
          <p className="display" style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600 }}>Here&rsquo;s when to leave.</p>
        </div>
      </div>

      <main className="body" style={{ gap: 10 }}>
        {sun.isTomorrow && <p className="note">Today&rsquo;s sunset has passed. These are tomorrow&rsquo;s times.</p>}
        <h2 className="h2">Three ways to catch it</h2>
        {plans.map((plan, i) => (
          <Link key={plan.spot.id} href={`/spot/${plan.spot.id}`} className={`card pick${i === 0 ? " lead" : ""}`}>
            <span className="pick-main">
              <span className={`tag${i === 0 ? "" : " quiet"}`}>{plan.spot.tag}</span>
              <span className="pick-name">{plan.spot.name}</span>
              <span className="note">
                {plan.spot.driveMin} min drive · {plan.spot.hikeMin} min {plan.spot.walkWord}
              </span>
              <span className="note" style={{ color: plan.spot.accessOk ? "#C9B8CF" : "#FFC56B" }}>{plan.spot.access}</span>
            </span>
            <span className="pick-time">
              <span className="label" style={{ fontSize: 10 }}>Leave by</span>
              <strong>{plan.leaveStr}</strong>
            </span>
          </Link>
        ))}
        <Link href="/setup" className="quiet-link">
          Alerts and setup
        </Link>
        <TestNote />
      </main>
    </>
  );
}
