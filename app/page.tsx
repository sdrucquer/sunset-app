import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AfterCard from "@/components/AfterCard";
import GoneCard from "@/components/GoneCard";
import GlowStrip from "@/components/GlowStrip";
import Lock from "@/components/Lock";
import PlanRow from "@/components/PlanRow";
import LeaveIn from "@/components/LeaveIn";
import { MineCover } from "@/components/MinePhotos";
import KeepFresh from "@/components/KeepFresh";
import LivingSky from "@/components/LivingSky";
import Sky from "@/components/Sky";
import SunSwitch from "@/components/SunSwitch";
import TabBar from "@/components/TabBar";
import TestNote from "@/components/TestNote";
import Waiting from "@/components/Waiting";
import Stars from "@/components/Stars";
import { findSpot } from "@/lib/allSpots";
import { OUT_COOKIE, parseOut, timeToAsk } from "@/lib/outings";
import { readStars } from "@/lib/stars";
import WhereFrom from "@/components/WhereFrom";
import { isHere, readHomeLabel } from "@/lib/home";
import { loadNext, type When } from "@/lib/next";
import { me } from "@/lib/people";
import type { Plan } from "@/lib/plan";
import { plansOf } from "@/lib/plans";
import { type Home, sunDay, todayYmd, ampm, clockAp, dayWord, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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

/** The latest trip this phone said it was making, once it's over. */
async function lastTrip(home: Home, now: Date) {
  const out = parseOut((await cookies()).get(OUT_COOKIE)?.value).filter((o) => timeToAsk(sunDay(home, o.kind, o.date).time, now)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const spot = out && (await findSpot(out.id));
  return spot ? { out, name: spot.name } : null;
}

async function NextScreen({ when }: { when: When }) {
  const [{ now, kind, home, day, plans, picks, mine, ratings, days, forecast, missed }, homeLabel, crew, here, stars] = await Promise.all([loadNext(when), readHomeLabel(), myPlans(), isHere(), readStars()]);
  const tooFar = picks.length > 0 && picks.every(({ plan: p }) => p.driveReal && p.driveMin > 120);
  const word = dayWord(day.date, "long", now, day.tz);
  const shown = [...picks, ...mine.map((plan) => ({ plan, tag: plan.spot.tag }))];
  // The one to go for, and the rest below it. Nothing leads once every one of them is out of reach.
  const top = shown.find(({ plan }) => plan.last >= now);
  const rest = shown.filter((x) => x !== top);
  // Look again when the next of these slips out of reach, so the top one is always one you can make.
  const slips = shown.map(({ plan }) => plan.last.getTime()).filter((t) => t > now.getTime());
  const minsTo = (t: Date) => Math.round((t.getTime() - now.getTime()) / 60000);
  const away = (p: Plan) => `${p.driveMin === 0 ? "Right at home" : `${p.driveMin} min drive`}${p.hikeMin > 0 ? ` · ${p.hikeMin} min ${p.spot.walkWord}` : ""}`;
  const hours = (p: Plan) => p.spot.private ? null : kind === "sunrise" ? "Check hours first" : p.spot.accessOk ? null : "Check closing time first";
  const official = sunDay(home, "sunset", todayYmd(now, day.tz)).time.getTime();
  const trip = await lastTrip(home, now);
  const watching = now.getTime() > official - 45 * 60000 && now.getTime() < official + 20 * 60000;

  return (
    <>
      <KeepFresh until={slips.length ? new Date(Math.min(...slips)).toISOString() : undefined} />
      <div className="hero" style={{ height: "calc(300px + env(safe-area-inset-top))" }}>
        <LivingSky height={300} now={now.toISOString()} lat={home.lat} lon={home.lon} />
        <div className="hero-text stack" style={{ gap: 10, top: "calc(20px + env(safe-area-inset-top))" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <SunSwitch kind={kind} path="/" />
            <Link href="/share" className="round" aria-label="Share the app">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.8 7.5 12 3.3l4.2 4.2M7 11H5.5v9.5h13V11H17" /></svg>
            </Link>
          </div>
          <span className="label" style={{ color: "#E2D2E8", marginTop: 6 }}>
            {word}&rsquo;s {kind} · {clockAp(day.time, day.tz)}
          </span>
          <h1 className="display" style={{ fontSize: 31, lineHeight: "34px", maxWidth: 282 }}>{forecast ? forecast.headline : "Here's when to leave."}</h1>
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
        {trip && <AfterCard out={trip.out} name={trip.name} now={now} />}
        {crew?.plans.slice(0, 2).map((p) => <PlanRow key={p.id} plan={p} me={crew.who.id} />)}
        <nav className="days" aria-label="Pick a day">
          {days.map((d) => (
            <Link key={d.date} href={`/?k=${kind}&d=${d.date}`} replace scroll={false} aria-current={d.date === day.date ? "true" : undefined}>
              <span className="d">{dayWord(d.date, "short", now, day.tz)}</span>
              <span className="w">{d.forecast?.word ?? "–"}</span>
              <GlowStrip score={d.forecast?.score ?? 0} faded={d.forecast?.early} />
            </Link>
          ))}
        </nav>
        {missed && (
          <p className="note">
            It&rsquo;s too late to leave for today&rsquo;s {kind}, so this is tomorrow&rsquo;s. Already on your way? <Link href={`/${whenQuery(missed)}`}>Open today&rsquo;s</Link>
          </p>
        )}
        {tooFar && !here && (
          <div className="card stack" style={{ gap: 8, borderColor: "#FFC56B" }} role="alert">
            <strong style={{ fontSize: 15 }}>Your home area looks a long way from our spots.</strong>
            <span className="note">It&rsquo;s set {homeLabel}, more than two hours&rsquo; drive from every spot we cover so far, so the times below won&rsquo;t make sense. The address may have matched the wrong town.</span>
            <Link href="/setup" className="btn small">Fix my home area</Link>
          </div>
        )}
        {picks.length === 0 && (
          <div className="card stack" style={{ gap: 8 }}>
            <strong style={{ fontSize: 15 }}>No {kind} spots near you yet.</strong>
            <span className="note">Know a good one? Add it, and once it&rsquo;s checked everyone nearby gets it.</span>
            <Link href="/suggest" className="btn small ghost">Add a spot</Link>
          </div>
        )}
        {top && (() => {
          const { plan, tag } = top;
          const { spot } = plan;
          const rating = ratings[spot.id];
          return (
            <Link href={`/spot/${spot.id}${whenQuery(day)}`} className="toppick">
              <span className="pic" style={spot.photo ? { backgroundImage: `url("${spot.photo.src}")` } : undefined}>
                {!spot.photo && <Sky height={190} mood={kind === "sunset" ? "leave" : "sunrise"} />}
                {spot.id.startsWith("mine-") && <MineCover id={spot.id} />}
                <svg className="edge" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26 L58 10 L118 24 L186 4 L250 22 L318 8 L390 24 L390 41 L0 41Z" fill="#33244A" /></svg>
                <span className="tag">{tag}</span>
                {spot.photo?.credit && <span className="credit">{spot.photo.credit}</span>}
              </span>
              <span className="in">
                <span className="display" style={{ fontSize: 25, lineHeight: "29px" }}>{spot.private && <Lock />}{spot.name}</span>
                <Stars score={stars.get(spot.id)} size={15} />
                {rating && (
                  <span className="row" style={{ gap: 9 }}>
                    <strong style={{ fontSize: 15 }}>{rating.word}</strong>
                    <span style={{ width: 96 }}><GlowStrip score={rating.score} faded={rating.early} /></span>
                  </span>
                )}
                <LeaveIn leaveIso={plan.leave.toISOString()} lastIso={plan.last.toISOString()} time={clockAp(plan.leave, plan.tz)} startMin={minsTo(plan.leave)} lastMin={minsTo(plan.last)} home={plan.driveMin === 0} />
                <span className="sub" style={{ fontSize: 15 }}>{away(plan)}</span>
                {hours(plan) && <span className="note" style={{ color: "#FFC56B" }}>{hours(plan)}</span>}
              </span>
            </Link>
          );
        })()}
        {top && rest.length > 0 && <h2 className="h2" style={{ marginTop: 6 }}>Or try</h2>}
        {rest.map(({ plan, tag }) => {
          const gone = plan.last < now;
          const rating = ratings[plan.spot.id];
          return (
            <Link key={plan.spot.id} href={`/spot/${plan.spot.id}${whenQuery(day)}`} className={`card pick small${gone ? " gone" : ""}`}>
              <span className="thumb" style={plan.spot.photo ? { backgroundImage: `url("${plan.spot.photo.src}")` } : undefined}>
                {!plan.spot.photo && <Sky height={390} mood={kind === "sunset" ? "tonight" : "sunrise"} />}
                {plan.spot.id.startsWith("mine-") && <MineCover id={plan.spot.id} />}
              </span>
              <span className="pick-main">
                <span className="note">{plan.spot.private && <Lock />}{tag}{rating && <> · <strong style={{ color: "#FFF4E6" }}>{rating.word}</strong></>}</span>
                <span className="pick-name" style={{ fontSize: 18, lineHeight: "21px" }}>{plan.spot.name}</span>
                <Stars score={stars.get(plan.spot.id)} />
                <span className="note" style={{ fontSize: 12.5 }}>{plan.driveMin === 0 ? "Right at home" : `${plan.driveMin} min drive`}{plan.hikeMin > 0 && <><br />{plan.hikeMin} min {plan.spot.walkWord}</>}</span>
                {hours(plan) && <span className="note" style={{ color: "#FFC56B" }}>Check hours</span>}
              </span>
              <span className="pick-time">
                <span className="note" style={{ fontSize: 12 }}>{gone ? "Too late" : plan.leave < now ? "Leave now" : plan.driveMin === 0 ? "Head out by" : "Leave by"}</span>
                <strong style={{ fontSize: 24, lineHeight: "28px" }}>{plan.leaveStr} <small>{ampm(plan.leave, plan.tz)}</small></strong>
              </span>
            </Link>
          );
        })}
        <WhereFrom from={homeLabel} here={here} />
        <Link href={`/forecast?k=${kind}`} className="btn small ghost">See the week</Link>
        {plans.length > picks.length + mine.length && <Link href={`/spots?s=${kind}`} className="btn small ghost">See all {plans.length} spots</Link>}
        {kind === "sunrise" && <p className="note">Leave-by times get you there {plans.length ? "about 25 minutes before the official sunrise, when the first color shows" : "for first color"}.</p>}
        <TestNote estimated={[...picks.map((x) => x.plan), ...mine].some((p) => !p.driveReal || !p.terrainReal)} />
      </main>
      <TabBar active="next" />
    </>
  );
}
