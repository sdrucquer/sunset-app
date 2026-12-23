import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import { LeaveCountdown } from "@/components/Countdown";
import Sky from "@/components/Sky";
import TestNote from "@/components/TestNote";
import GoingOut from "@/components/GoingOut";
import Directions from "@/components/Directions";
import WhereFrom from "@/components/WhereFrom";
import { isHere, readHomeLabel } from "@/lib/home";
import { loadSpotPlan, type When } from "@/lib/next";
import { whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";

export default async function LeavePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<When> }) {
  const { id } = await params;
  const [data, here, homeLabel] = await Promise.all([loadSpotPlan(id, await searchParams), isHere(), readHomeLabel()]);
  if (!data) notFound();
  const { plan, spot, day } = data;
  const sunset = plan.kind === "sunset";
  const wait = sunset ? plan.settleMin : Math.max(5, Math.round((plan.ridge.getTime() - plan.atView.getTime()) / 60000));
  const total = plan.driveMin + plan.hikeMin + wait;

  return (
    <>
      <GoingOut id={spot.id} date={day.date} kind={day.kind} />
      <div className="hero" style={{ height: 470 }}>
        <Sky height={470} mood={sunset ? "leave" : "sunrise"} label={sunset ? "The sun still above the ridge, with its path down to it" : "The sun coming over the ridge"} />
        <BackLink href={`/spot/${spot.id}${whenQuery(day)}`} label={`Back to ${spot.name}`} />
        <div className="hero-text" style={{ top: "calc(74px + env(safe-area-inset-top))" }}>
          <LeaveCountdown leaveIso={plan.leave.toISOString()} ridgeIso={plan.ridge.toISOString()} spotName={spot.name} kind={plan.kind} leaveStr={plan.leaveStr} there={plan.driveMin === 0} />
        </div>
      </div>

      <main className="body" style={{ gap: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div className="stack" style={{ gap: 2 }}>
            <span className="label" style={{ fontSize: 11 }}>{plan.driveMin === 0 ? "Head out by" : "Leave by"}</span>
            <span className="sheet-figure gold">{plan.leaveStr}</span>
          </div>
          <div className="stack" style={{ gap: 2, alignItems: "flex-end" }}>
            <span className="label" style={{ fontSize: 11 }}>{sunset ? "Sun at the skyline" : "First color"}</span>
            <span className="sheet-figure">{sunset ? plan.ridgeStr : plan.atViewStr}</span>
          </div>
        </div>

        <div>
          <div className="bar" aria-hidden="true">
            <span style={{ flex: plan.driveMin / total, background: "#A894B0" }} />
            <span style={{ flex: plan.hikeMin / total, background: "#FFC56B" }} />
            <span style={{ flex: wait / total, background: "#FFF0CF" }} />
          </div>
          <div className="bar-labels">
            <span style={{ flex: plan.driveMin / total }}>{plan.driveMin > 0 && `Drive ${plan.driveMin}`}</span>
            <span style={{ flex: plan.hikeMin / total, whiteSpace: "nowrap" }}>{spot.walkWord === "hike" ? "Hike" : "Walk"} {plan.hikeMin}</span>
            <span style={{ flex: wait / total, whiteSpace: "nowrap" }}>{sunset ? "Settle" : "Color"} {wait}</span>
          </div>
        </div>

        <WhereFrom from={homeLabel} here={here} />

        <p className="sub">Worth grabbing on the way out: a blanket, a light, and something warm to drink.</p>

        <Directions query={spot.mapsQuery} />
        <Link href={`/trail/${spot.id}${whenQuery(day)}`} className="btn ghost">
          I&rsquo;m at the trailhead
        </Link>
        <TestNote estimated={!plan.driveReal || !plan.terrainReal} />
      </main>
    </>
  );
}
