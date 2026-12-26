import { zoneFor } from "@/lib/zone";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import GlowStrip from "@/components/GlowStrip";
import { MineCover } from "@/components/MinePhotos";
import Lock from "@/components/Lock";
import PlanMaker, { type DayChoice } from "@/components/PlanMaker";
import { findSpot } from "@/lib/allSpots";
import { dbConfigured } from "@/lib/db";
import { readHome, readPace } from "@/lib/home";
import { loadNext, rateSpot, readKind } from "@/lib/next";
import { friendsOf, me } from "@/lib/people";
import { planFor } from "@/lib/plan";
import { readPlan } from "@/lib/plans";
import { addDays, clockAp, dayWord, isYmd, sunDay, todayYmd } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "Make a plan" };

type Query = { spot?: string; k?: string; d?: string; with?: string; plan?: string };
const link = (q: Query) => `/plan/new?${new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => Boolean(e[1])))}`;

export default async function NewPlanPage({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const now = new Date();
  const who = dbConfigured() ? await me() : null;
  const plan = q.plan ? await readPlan(q.plan) : null;
  if (q.plan && (!plan || plan.owner !== who?.id)) redirect("/");
  const spotId = q.spot ?? plan?.spotId;
  const top = { paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 20 };

  if (!spotId || spotId === "choose") {
    const { plans, ratings } = await loadNext({ k: q.k }, now);
    const sorted = [...plans].sort((a, b) => a.driveMin - b.driveMin);
    return (
      <main className="body" style={{ ...top, gap: 10 }}>
        <BackLink href={plan ? `/p/${plan.id}` : "/you"} label="Back" />
        <h1 className="display h1" style={{ marginBottom: 6 }}>Where to?</h1>
        {sorted.map((p) => (
          <Link key={p.spot.id} href={link({ ...q, spot: p.spot.id })} className="card row" style={{ gap: 12, padding: 10, color: "#FFF4E6", textDecoration: "none" }}>
            <span className="thumb" style={{ width: 60, height: 60, ...(p.spot.photo ? { backgroundImage: `url("${p.spot.photo.src}")` } : {}) }}>{p.spot.id.startsWith("mine-") && <MineCover id={p.spot.id} />}</span>
            <span className="stack" style={{ gap: 4, flex: 1, minWidth: 0 }}>
              <span className="display" style={{ fontSize: 18, lineHeight: "22px", fontWeight: 600 }}>{p.spot.private && <Lock />}{p.spot.name}</span>
              <span className="note">{p.driveMin === 0 ? "Right at home" : `${p.driveMin} min drive`}{p.hikeMin > 0 ? ` · ${p.hikeMin} min ${p.spot.walkWord}` : ""}</span>
            </span>
            <span style={{ width: 52 }}><GlowStrip score={ratings[p.spot.id]?.score ?? 0} faded={ratings[p.spot.id]?.early} /></span>
          </Link>
        ))}
      </main>
    );
  }

  const [found, home, pace, asked] = await Promise.all([findSpot(spotId), readHome(), readPace(), readKind(q.k ?? plan?.kind)]);
  const spot = found ?? (plan && plan.spotId === spotId ? plan.spot : null);
  if (!spot) notFound();
  const kind = asked === "sunrise" && !spot.sunrise.ok ? "sunset" : asked;
  // Today's counts only while there's still time to get there.
  const today = todayYmd(now, zoneFor(spot.view));
  const todays = await planFor(spot, sunDay(home, kind, today), home, pace);
  const first = todays.park > now ? 0 : 1;
  const [friends, days] = await Promise.all([
    who ? friendsOf(who.id) : [],
    Promise.all(Array.from({ length: 7 }, async (_, i): Promise<DayChoice> => {
      const date = addDays(today, first + i);
      const day = sunDay(home, kind, date);
      const times = await planFor(spot, day, home, pace);
      const r = await rateSpot(times, day, now);
      return { date, word: dayWord(date, i + first < 2 ? "long" : "short", now, day.tz), rating: r?.word ?? null, score: r?.score ?? 0, early: r?.early ?? false, time: clockAp(times.official, times.tz) };
    })),
  ]);
  const want = isYmd(q.d) ? q.d : plan?.date;
  const start = days.some((d) => d.date === want) ? want! : days[0].date;

  return (
    <main className="body" style={top}>
      <BackLink href={plan ? `/p/${plan.id}` : q.spot ? `/spot/${spot.id}` : "/"} label="Back" />
      <h1 className="display h1">{plan ? "Change the plan" : `Plan a ${kind}`}</h1>
      <Link href={link({ ...q, spot: "choose" })} className="row" style={{ gap: 14, color: "#FFF4E6", textDecoration: "none" }}>
        <span className="thumb" style={spot.photo ? { backgroundImage: `url("${spot.photo.src}")` } : undefined}>{spot.id.startsWith("mine-") && <MineCover id={spot.id} />}</span>
        <span className="stack" style={{ gap: 3, flex: 1, minWidth: 0 }}>
          <span className="pick-name">{spot.private && <Lock />}{spot.name}</span>
          <span className="gold" style={{ fontSize: 14, fontWeight: 600 }}>Pick another spot</span>
        </span>
      </Link>
      {!dbConfigured() ? <p className="sub">Plans aren&rsquo;t switched on for this build yet.</p> : (
        <PlanMaker spot={{ id: spot.id, name: spot.name, isPrivate: Boolean(spot.private) }} kind={kind} days={days} start={start} friends={friends.map(({ id, name }) => ({ id, name }))} picked={friends.some((f) => f.id === q.with) ? [q.with!] : []} known={Boolean(who)} planId={plan?.id} note={plan?.note} />
      )}
    </main>
  );
}
