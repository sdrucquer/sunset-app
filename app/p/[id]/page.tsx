import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import Directions from "@/components/Directions";
import Faces, { nameList } from "@/components/Faces";
import GoneCard, { sunsetNow } from "@/components/GoneCard";
import GlowStrip from "@/components/GlowStrip";
import KeepFresh from "@/components/KeepFresh";
import { Answers, MyLeaveTime, OwnerTools, ShareLink } from "@/components/PlanParts";
import Sky from "@/components/Sky";
import GoingOut from "@/components/GoingOut";
import { findSpot } from "@/lib/allSpots";
import WhereFrom from "@/components/WhereFrom";
import { readHome, readHomeLabel, readPace } from "@/lib/home";
import { rateSpot } from "@/lib/next";
import { me } from "@/lib/people";
import { chance, planFor } from "@/lib/plan";
import { readPlan, whenWords } from "@/lib/plans";
import { ampm, clockAp, dayLabel, dayWord, sunDay, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const plan = await readPlan((await params).id);
  if (!plan?.spot) return { title: "A plan", robots: { index: false } };
  const title = `${plan.kind === "sunset" ? "Sunset" : "Sunrise"} at ${plan.spotName}, ${dayLabel(plan.date)}`;
  const description = `${plan.ownerName} is going. You in?`;
  // The day is in the picture's address so a moved plan gets a new picture.
  const image = `/p/${plan.id}/card?d=${plan.date}&k=${plan.kind}`;
  return { title, description, robots: { index: false }, openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

// The page people drop in a group chat: what, when, who's in, and when each of them should leave.
export default async function PlanPage({ params, searchParams }: Params) {
  const now = new Date();
  const [plan, who, home, pace, jar, homeLabel] = await Promise.all([params.then((p) => readPlan(p.id)), me(), readHome(), readPace(), cookies(), readHomeLabel()]);
  if (!plan) notFound();
  const { spot, kind } = plan;
  if (!spot) {
    return (
      <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 12 }}>
        <BackLink href="/" label="Back" />
        <h1 className="display h1">This one&rsquo;s over</h1>
        <p className="sub">{plan.spotName}, {dayLabel(plan.date)}. Time to plan the next.</p>
        <Link href="/" className="btn">See what&rsquo;s next</Link>
      </main>
    );
  }
  // A private spot travels with its plan, but only people who have it themselves can add to it.
  const known = Boolean(await findSpot(plan.spotId));
  const fresh = (await searchParams).new === "1";
  const here = Boolean(jar.get("here")?.value);
  const hasHome = here || Boolean(jar.get("home"));
  const day = sunDay(home, kind, plan.date);
  const times = await planFor(spot, day, home, pace);
  const over = (kind === "sunset" ? times.twilight : times.ridge) < now;
  const rating = over ? null : await rateSpot(times, day, now);
  const w = rating?.forecast.weather;

  const said = who ? plan.guests.find((g) => g.id === who.id)?.answer : undefined;
  const answer = said && said !== "asked" ? said : null;
  const owner = who?.id === plan.owner;
  const group = (a: string) => plan.guests.filter((g) => g.answer === a);
  const going = group("in");
  const maybe = group("maybe");
  const asked = group("asked");
  const out = group("out");
  const word = dayWord(plan.date, "long", now, times.tz);
  const when = word === "Today" ? (kind === "sunset" ? "Tonight" : "This morning") : word === "Tomorrow" ? "Tomorrow" : dayLabel(plan.date);
  const left = chance(times, now);
  const message = `${kind === "sunset" ? "Sunset" : "Sunrise"} at ${plan.spotName} ${whenWords(plan.date, kind)}. You in?`;
  const q = whenQuery({ kind, date: plan.date });

  return (
    <>
      <KeepFresh />
      <div className={`plan-hero${spot.photo ? "" : " sky"}`} style={spot.photo ? { backgroundImage: `url("${spot.photo.src}")` } : undefined}>
        {!spot.photo && <Sky height={300} mood={kind === "sunset" ? "tonight" : "sunrise"} />}
        <BackLink href="/" label="Back" />
        <div className="words">
          <span className="label" style={{ color: "#FFC56B" }}>{plan.off ? "Called off" : `${when} · ${kind}`}</span>
          <h1 className="display h1">{plan.spotName}</h1>
        </div>
      </div>

      <main className="body" style={{ gap: 22, paddingTop: 8 }}>
        {plan.note && <p className="quote">{plan.note}<span className="note" style={{ display: "block" }}>{owner ? "You" : plan.ownerName}</span></p>}

        {plan.off ? (
          <p className="sub">{owner ? "You" : plan.ownerName} called this one off. There&rsquo;s always another {kind}.</p>
        ) : over ? (
          <p className="sub">That one&rsquo;s over. How was it?</p>
        ) : null}

        {!plan.off && <section className="stack" style={{ gap: 10 }} aria-label="Who's coming">
          {going.length > 0 && <Faces people={going} size={54} />}
          <div className="stack" style={{ gap: 2 }}>
            <strong style={{ fontSize: 17, lineHeight: "23px" }}>
              {going.length === 0 ? "Nobody's in yet" : going.length === 1 && going[0].id === who?.id ? "Just you so far" : `${nameList(going, who?.id, 4)} ${over ? "went" : going.length === 1 ? "is going" : "are going"}`}
            </strong>
            {maybe.length > 0 && <span className="note">{nameList(maybe, who?.id, 4)} might come</span>}
            {asked.length > 0 && !over && <span className="note">Waiting to hear from {nameList(asked, who?.id, 4).replace(/^You/, "you")}</span>}
            {out.length > 0 && <span className="note">{nameList(out, who?.id, 4)} can&rsquo;t make it</span>}
          </div>
        </section>}

        {!plan.off && !over && fresh && owner && (
          <section className="card lead stack" style={{ gap: 10 }}>
            <strong style={{ fontSize: 17 }}>It&rsquo;s on. Now tell people.</strong>
            <span className="note">Drop the link in your group chat. They tap I&rsquo;m in, no app needed.</span>
            <ShareLink path={`/p/${plan.id}`} text={message} label="Send the link" />
          </section>
        )}
        {!plan.off && known && answer === "in" && <GoingOut id={plan.spotId} date={plan.date} kind={kind} quiet />}
        {!plan.off && !over && !owner && <Answers planId={plan.id} answer={answer} known={Boolean(who)} />}

        {!plan.off && kind === "sunset" && sunsetNow(times.ridge, times.official, now) && <GoneCard spot={spot.id.startsWith("mine-") && !owner ? undefined : spot.id} />}
        {!plan.off && !over && (
          <section className="stack" style={{ gap: 14 }}>
            <div className="leaveby">
              <span className="label">{!hasHome ? "Be there by" : left === "now" ? "Leave now, planned for" : left !== "time" ? "You needed to leave by" : times.driveMin === 0 ? "Head out by" : "You leave by"}</span>
              <span className="figure">{hasHome ? times.leaveStr : times.parkStr}<small>{ampm(hasHome ? times.leave : times.park, times.tz)}</small></span>
            </div>
            <p className="sub" style={{ marginTop: -6 }}>
              {hasHome && times.driveMin > 0 ? `${times.driveMin} min drive, then ` : ""}{times.hikeMin > 0 ? `${times.hikeMin} min ${spot.walkWord === "hike" ? "hike" : "walk"}. ` : ""}{kind === "sunset" ? `The sun's gone at ${clockAp(times.ridge)}.` : `First color at ${clockAp(times.atView)}.`}
            </p>
            {hasHome ? <WhereFrom from={homeLabel} here={here} /> : <MyLeaveTime />}
            {rating && (
              <div className="row" style={{ gap: 10, minHeight: 30 }}>
                <strong className={rating.score >= 65 ? "gold" : undefined}>{rating.word}</strong>
                <span style={{ width: 96 }}><GlowStrip score={rating.score} faded={rating.early} /></span>
                <span className="note" style={{ fontSize: 14 }}>{rating.early ? "Early look" : w ? `${w.tempF}° ${w.label.toLowerCase()}` : ""}</span>
              </div>
            )}
          </section>
        )}

        {!plan.off && !over && (
          <section className="stack" style={{ gap: 10 }}>
            {word === "Today" && (answer === "in" || answer === "maybe") && <Directions query={spot.mapsQuery} />}
            {!(fresh && owner) && answer && <ShareLink quiet path={`/p/${plan.id}`} text={message} label={owner ? "Invite more people" : "Pass it on"} />}
            {!spot.private && <Link href={`/spot/${spot.id}${q}`} className="quiet-link">More about {plan.spotName}</Link>}
            <p className="note" style={{ textAlign: "center" }}>{who ? "With alerts on, we'll tell you when to leave and if the sky changes." : "No account and no app needed."} <Link href={who ? "/setup" : "/welcome"}>{who ? "Alert settings" : "See the app"}</Link></p>
          </section>
        )}
        {over && !plan.off && (
          <div className="stack" style={{ gap: 10 }}>
            {known && <Link href={`/after/${plan.spotId}${q}`} className="btn">How was it?</Link>}
            <Link href="/" className="btn ghost">See what&rsquo;s next</Link>
          </div>
        )}
        {owner && !over && <OwnerTools planId={plan.id} off={plan.off} />}
        {spot.photo && <p className="note" style={{ textAlign: "center", fontSize: 11 }}>{spot.photo.link ? <a href={spot.photo.link} style={{ color: "inherit" }}>{spot.photo.credit}</a> : spot.photo.credit}{spot.photo.licence && <>{" · "}<a href={spot.photo.licence.url} style={{ color: "inherit" }}>{spot.photo.licence.name}</a></>}</p>}
      </main>
    </>
  );
}
