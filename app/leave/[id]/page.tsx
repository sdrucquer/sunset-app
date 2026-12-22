import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import { LeaveCountdown } from "@/components/Countdown";
import Sky from "@/components/Sky";
import TestNote from "@/components/TestNote";
import { SETTLE_MIN, mapsLink } from "@/lib/spots";
import { loadSpotPlan } from "@/lib/tonight";

export const dynamic = "force-dynamic";

export default async function LeavePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadSpotPlan(id);
  if (!data) notFound();
  const { plan, spot } = data;
  const total = plan.driveMin + plan.hikeMin + SETTLE_MIN;

  return (
    <>
      <div className="hero" style={{ height: 470 }}>
        <Sky height={470} mood="leave" label="The sun still above the ridge, with its path down to it" />
        <BackLink href={`/spot/${spot.id}`} label={`Back to ${spot.name}`} />
        <div className="hero-text" style={{ top: "calc(74px + env(safe-area-inset-top))" }}>
          <LeaveCountdown leaveIso={plan.leave.toISOString()} ridgeIso={plan.ridge.toISOString()} spotName={spot.name} leaveStr={plan.leaveStr} />
        </div>
      </div>

      <main className="body" style={{ gap: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div className="stack" style={{ gap: 2 }}>
            <span className="label" style={{ fontSize: 11 }}>Leave by</span>
            <span className="sheet-figure gold">{plan.leaveStr}</span>
          </div>
          <div className="stack" style={{ gap: 2, alignItems: "flex-end" }}>
            <span className="label" style={{ fontSize: 11 }}>Sun at the skyline</span>
            <span className="sheet-figure">{plan.ridgeStr}</span>
          </div>
        </div>

        <div>
          <div className="bar" aria-hidden="true">
            <span style={{ flex: plan.driveMin / total, background: "#A894B0" }} />
            <span style={{ flex: plan.hikeMin / total, background: "#FFC56B" }} />
            <span style={{ flex: SETTLE_MIN / total, background: "#FFF0CF" }} />
          </div>
          <div className="bar-labels">
            <span style={{ flex: plan.driveMin / total }}>Drive {plan.driveMin}</span>
            <span style={{ flex: plan.hikeMin / total, whiteSpace: "nowrap" }}>{spot.walkWord === "hike" ? "Hike" : "Walk"} {plan.hikeMin}</span>
            <span style={{ flex: SETTLE_MIN / total, whiteSpace: "nowrap" }}>Settle {SETTLE_MIN}</span>
          </div>
        </div>

        <p className="sub">Worth grabbing on the way out: a blanket, a light, and something warm to drink.</p>

        <a href={mapsLink(spot)} className="btn">
          Open directions
        </a>
        <Link href={`/trail/${spot.id}`} className="btn ghost">
          I&rsquo;m at the trailhead
        </Link>
        <TestNote estimated={!plan.driveReal || !plan.earlyReal} />
      </main>
    </>
  );
}
