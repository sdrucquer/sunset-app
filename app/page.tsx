import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { InTime } from "@/components/Countdown";
import GoneCard from "@/components/GoneCard";
import GlowStrip from "@/components/GlowStrip";
import Lock from "@/components/Lock";
import PlanRow from "@/components/PlanRow";
import KeepFresh from "@/components/KeepFresh";
import Sky from "@/components/Sky";
import SunSwitch from "@/components/SunSwitch";
import TabBar from "@/components/TabBar";
import TestNote from "@/components/TestNote";
import Waiting from "@/components/Waiting";
import { readHomeLabel } from "@/lib/home";
import { loadNext, type When } from "@/lib/next";
import { me } from "@/lib/people";
import type { Plan } from "@/lib/plan";
import { plansOf } from "@/lib/plans";
import { sunDay, todayYmd, ampm, clockAp, dayLabel, dayWord, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const COUNT = ["No spots", "One way", "Two ways", "Three ways"];

export default async function NextPage({ searchParams }: { searchParams: Promise<When> }) {
  // First visit on this phone: walk through setup before showing anything else.
  if (!(await cookies()).get("onboarded")) redirect("/welcome");
  const when = await searchParams;
  // Keyed, so switching day or sunrise/sunset answers the tap at once instead of waiting for the new times.
  return (
    <Suspense key={`${when.k}${when.d}`} fallback={<Waiting />}>
      <NextScreen when={when} />
    </Suspense>
  );
}

async function myPlans() {
  const who = await me().catch(() => null);
  return who ? { who, plans: await plansOf(who).catch(() => []) } : null;
}

async function NextScreen({ when }: { when: When }) {
  const [{ now, kind, home, day, plans, picks, mine, ratings, days, forecast, missed }, homeLabel, crew] = await Promise.all([loadNext(when), readHomeLabel(), myPlans()]);
  const tooFar = picks.length > 0 && picks.every(({ plan: p }) => p.driveReal && p.driveMin > 120);
  const word = dayWord(day.date, "long", now);
  const lastLeave = new Date(Math.max(...plans.map((p) => p.last.getTime())));
  const passed = day.time < now;
  const official = sunDay(home, "sunset", todayYmd(now)).time.getTime();
  const watching = now.getTime() > official - 45 * 60000 && now.getTime() < official + 20 * 60000;

  return (
    <>
      <KeepFresh until={lastLeave > now ? lastLeave.toISOString() : undefined} />
      <div className="hero" style={{ height: "calc(336px + env(safe-area-inset-top))" }}>
        <Sky height={336} mood={kind === "sunset" ? "tonight" : "sunrise"} label={kind === "sunset" ? "Sunset sky with the sun meeting a ridge" : "Sunrise sky with the sun coming over a ridge"} />
        <div className="hero-text stack" style={{ gap: 10, top: "calc(20px + env(safe-area-inset-top))" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <SunSwitch kind={kind} path="/" />
            <Link href="/share" className="round" aria-label="Share the app">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.8 7.5 12 3.3l4.2 4.2M7 11H5.5v9.5h13V11H17" /></svg>
            </Link>
          </div>
          <span className="label" style={{ color: "#E2D2E8", marginTop: 6 }}>
            {word}&rsquo;s {kind} · {dayLabel(day.date).replace(/^\w+, /, "")}
          </span>
          <h1 className="display" style={{ fontSize: 31, lineHeight: "34px", maxWidth: 310 }}>{forecast ? forecast.headline : "Here's when to leave."}</h1>
          <p style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600 }}>
            {clockAp(day.time)} · <InTime iso={day.time.toISOString()} startMin={Math.round((day.time.getTime() - now.getTime()) / 60000)} />
          </p>
          {forecast ? (
            <Link href={`/forecast/${day.date}?k=${kind}`} className="row" style={{ gap: 8, textDecoration: "none", alignSelf: "flex-start", minHeight: 44 }}>
              <span className="tag" style={{ alignSelf: "center", fontSize: 13, padding: "7px 13px", borderRadius: 999 }}>{forecast.word}</span>
              <span className="pill" style={{ color: "#FFF4E6", fontSize: 13 }}>Why?</span>
            </Link>
          ) : (
            <span className="pill" style={{ alignSelf: "flex-start", color: "#E2D2E8" }}>Forecast unavailable right now</span>
          )}
        </div>
      </div>

      <main className="body" style={{ gap: 12, paddingTop: 14 }}>
        {watching && <GoneCard />}
        {crew?.plans.slice(0, 2).map((p) => <PlanRow key={p.id} plan={p} me={crew.who.id} />)}
        <nav className="days" aria-label="Pick a day">
          {days.map((d) => (
            <Link key={d.date} href={`/?k=${kind}&d=${d.date}`} replace scroll={false} aria-current={d.date === day.date ? "true" : undefined}>
              <span className="d">{dayWord(d.date, "short", now)}</span>
              <span className="w">{d.forecast?.word ?? "–"}</span>
              <GlowStrip score={d.forecast?.score ?? 0} faded={d.forecast?.early} />
            </Link>
          ))}
        </nav>
        <Link href={`/forecast?k=${kind}`} className="btn small ghost">See the week</Link>

        {missed && (
          <p className="note">
            It&rsquo;s too late to leave for today&rsquo;s {kind}, so this is tomorrow&rsquo;s. Already on your way? <Link href={`/${whenQuery(missed)}`}>Open today&rsquo;s</Link>
          </p>
        )}
        <div className="stack" style={{ gap: 2, marginTop: 4 }}>
          <h2 className="h2">{COUNT[picks.length] ?? `${picks.length} ways`} to catch it</h2>
          <p className="note">
            Drive times from {homeLabel} · <Link href="/setup">Change</Link>
          </p>
        </div>
        {tooFar && (
          <div className="card stack" style={{ gap: 8, borderColor: "#FFC56B" }} role="alert">
            <strong style={{ fontSize: 15 }}>Your home area looks a long way from our spots.</strong>
            <span className="note">It&rsquo;s set {homeLabel}, more than two hours&rsquo; drive from every spot we cover so far, so the times below won&rsquo;t make sense. The address may have matched the wrong town.</span>
            <Link href="/setup" className="btn small">Fix my home area</Link>
          </div>
        )}
        {[...picks, ...mine.map((plan) => ({ plan, tag: plan.spot.tag }))].map(({ plan, tag }, i) => {
          const gone = plan.last < now;
          const lead = i === 0 && !gone;
          const rating = ratings[plan.spot.id];
          return (
            <Link key={plan.spot.id} href={`/spot/${plan.spot.id}${whenQuery(day)}`} className={`card pick${lead ? " lead" : ""}${gone ? " gone" : ""}`}>
              <span className="pick-main">
                <span className="label" style={{ fontSize: 11, color: lead ? "#FFC56B" : undefined }}>{plan.spot.private && <Lock />}{tag}</span>
                <span className="pick-name">{plan.spot.name}</span>
                {rating && (
                  <span className="row" style={{ gap: 8 }}>
                    <strong style={{ fontSize: 14, minWidth: 46 }}>{rating.word}</strong>
                    <span style={{ width: 86 }}><GlowStrip score={rating.score} faded={rating.early} /></span>
                  </span>
                )}
                <span className="note">
                  {plan.driveMin === 0 ? "Right at home" : `${plan.driveMin} min drive`}{plan.hikeMin > 0 && ` · ${plan.hikeMin} min ${plan.spot.walkWord}`}
                </span>
                {!plan.spot.private && (kind === "sunrise" || !plan.spot.accessOk) && <span className="note" style={{ color: "#FFC56B" }}>{kind === "sunrise" ? "Check hours first" : "Check closing time first"}</span>}
              </span>
              <span className="pick-time">
                <span className="label" style={{ fontSize: 10 }}>{gone ? (plan.ridge > now && !passed ? "Cutting it close" : "Too late") : plan.leave < now ? "Leave now" : plan.driveMin === 0 ? "Head out by" : "Leave by"}</span>
                <strong>{plan.leaveStr} <small>{ampm(plan.leave)}</small></strong>
              </span>
            </Link>
          );
        })}
        {plans.length > picks.length + mine.length && <Link href="/spots" className="btn small ghost">See all {plans.length} spots</Link>}
        {kind === "sunrise" && <p className="note">Leave-by times get you there {plans.length ? "about 25 minutes before the official sunrise, when the first color shows" : "for first color"}.</p>}
        <TestNote estimated={[...picks.map((x) => x.plan), ...mine].some((p) => !p.driveReal || !p.terrainReal)} />
      </main>
      <TabBar active="next" />
    </>
  );
}
