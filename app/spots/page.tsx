import Link from "next/link";
import { Suspense } from "react";
import { MineCover } from "@/components/MinePhotos";
import Lock from "@/components/Lock";
import GlowStrip from "@/components/GlowStrip";
import Sky from "@/components/Sky";
import TabBar from "@/components/TabBar";
import Waiting from "@/components/Waiting";
import TestNote from "@/components/TestNote";
import WhereFrom from "@/components/WhereFrom";
import { isHere, readHomeLabel } from "@/lib/home";
import Stars from "@/components/Stars";
import { readStars } from "@/lib/stars";
import { loadNext, notFor, type SpotRating } from "@/lib/next";
import type { Plan } from "@/lib/plan";
import { clockAp, dayWord, type Kind, type SunDay, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Query = { f?: string; s?: string };

export default async function SpotsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  return (
    <Suspense key={`${query.s}${query.f}`} fallback={<Waiting />}>
      <SpotList query={query} />
    </Suspense>
  );
}

const whyNot = (spot: Plan["spot"]) => (spot.private ? "Marked as a sunset spot" : spot.sunrise.note);

type Row = { plan: Plan; rating: SpotRating | null; day: SunDay };

// Every place we know, whatever the Next tab is set to. Each one says which end of the day it's good for.
async function SpotList({ query: { f = "", s } }: { query: Query }) {
  const only: Kind | null = s === "sunset" || s === "sunrise" ? s : null;
  const [here, homeLabel, stars, ...both] = await Promise.all([isHere(), readHomeLabel(), readStars(), ...(only ? [only] : (["sunset", "sunrise"] as const)).map((k) => loadNext({ k }))]);
  both.sort((a, b) => a.day.time.getTime() - b.day.time.getTime());
  const now = both[0].now;

  const rows = new Map<string, Row[]>();
  for (const { plans, ratings, day } of both) for (const plan of plans) rows.set(plan.spot.id, [...(rows.get(plan.spot.id) ?? []), { plan, rating: ratings[plan.spot.id] ?? null, day }]);
  const best = (r: Row[]) => Math.max(...r.map((x) => x.rating?.score ?? 0));
  const drive = (r: Row[]) => Math.min(...r.map((x) => x.plan.driveMin));

  const rated = (r: Row[]) => stars.get(r[0].plan.spot.id)?.avg ?? 0;

  const filters = [
    { id: "", label: "Nearest" },
    { id: "best", label: "Best sky" },
    { id: "top", label: "Top rated" },
    { id: "near", label: "Under 20 min" },
    { id: "short", label: "Short walk" },
    ...(only === "sunrise" ? [] : [{ id: "open", label: "Open at sunset" }]),
    { id: "mine", label: "Mine" },
  ];
  const shown = [...rows.values()]
    .filter((r) => {
      const { spot, hikeMin } = r[0].plan;
      return f === "near" ? drive(r) < 20 : f === "short" ? hikeMin <= 10 : f === "mine" ? spot.private : f === "open" ? spot.private || (spot.accessOk && r.some((x) => x.plan.kind === "sunset")) : true;
    })
    .sort((a, b) => (f === "top" ? rated(b) - rated(a) : f === "best" ? best(b) - best(a) : 0) || drive(a) - drive(b));

  // Places that don't work for the chosen end of the day stay in the list, at the bottom, with the reason.
  const rest = only && (f === "" || f === "near" || f === "mine") ? (await notFor(only, both[0].home)).filter((x) => (f === "near" ? x.driveMin < 20 : f === "mine" ? x.spot.private : true)) : [];

  const link = (next: Query) => {
    const q = new URLSearchParams(Object.entries({ s, f, ...next }).filter((x): x is [string, string] => Boolean(x[1])));
    return `/spots${q.size ? `?${q}` : ""}`;
  };
  const names = both.map(({ day }) => `${dayWord(day.date, "long", now).replace(/^T/, "t")}\u2019s`);
  const said = names[0] === names[1] ? `${names[0]} ${both.map((x) => x.day.kind).join(" and ")}` : both.map((x, i) => `${names[i]} ${x.day.kind}`).join(" and ");

  return (
    <>
      <main className="body" style={{ paddingTop: "calc(40px + env(safe-area-inset-top))", gap: 12 }}>
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="display h1">Spots</h1>
          <p className="sub">Leave times are for {said}.</p>
        </div>
        <nav className="switch wide" aria-label="Which spots to show">
          {([["", "All"], ["sunset", "Sunset"], ["sunrise", "Sunrise"]] as const).map(([id, label]) => (
            <Link key={id} href={link({ s: id, f: id === "sunrise" && f === "open" ? "" : f })} replace scroll={false} aria-current={(only ?? "") === id ? "true" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="chips" role="group" aria-label="Filter spots">
          {filters.map((x) => <Link key={x.id} href={link({ f: x.id })} replace scroll={false} aria-current={f === x.id ? "true" : undefined}>{x.label}</Link>)}
        </div>
        <WhereFrom from={homeLabel} here={here} />
        {shown.length === 0 && rest.length === 0 && <p className="sub">{f === "mine" ? "No private spots yet. Add one, like your own backyard. Keep it to yourself or share it with a few people." : "No spots match that yet. Try another filter, or add one you know."}</p>}
        {shown.map((r) => {
          const { spot, driveMin, hikeMin } = r[0].plan;
          const hours = spot.private ? null : only === "sunrise" ? "Check hours first" : spot.accessOk ? null : "Check closing time first";
          return (
            <article key={spot.id} className="card place">
              <Link href={`/spot/${spot.id}${whenQuery(r[0].day)}`} className="top">
                <span className="thumb" style={spot.photo ? { backgroundImage: `url("${spot.photo.src}")` } : undefined}>
                  {!spot.photo && <Sky height={390} mood={r[0].plan.kind === "sunset" ? "tonight" : "sunrise"} />}
                  {spot.id.startsWith("mine-") && <MineCover id={spot.id} />}
                </span>
                <span className="stack" style={{ gap: 3, minWidth: 0, flex: 1 }}>
                  <span className="display" style={{ fontSize: 18, lineHeight: "22px", fontWeight: 600 }}>{spot.private && <Lock />}{spot.name}</span>
                  <Stars score={stars.get(spot.id)} />
                  <span className="note">{driveMin === 0 ? "Right here" : `${driveMin} min drive`}{hikeMin > 0 && ` · ${hikeMin} min ${spot.walkWord}`}</span>
                  {spot.private && <span className="note">{spot.tag}</span>}
                  {hours && <span className="note" style={{ color: "#FFC56B" }}>{hours}</span>}
                </span>
              </Link>
              {r.map(({ plan, rating, day }) => (
                <Link key={plan.kind} href={`/spot/${spot.id}${whenQuery(day)}`} className="when">
                  <span>{plan.kind === "sunset" ? "Sunset" : "Sunrise"}</span>
                  <span className="sky">{rating && <><strong>{rating.word}</strong><GlowStrip score={rating.score} faded={rating.early} /></>}</span>
                  <span className="go">{plan.driveMin === 0 ? "Out by" : "Leave"} <strong>{clockAp(plan.leave)}</strong></span>
                </Link>
              ))}
              {!only && !r.some((x) => x.plan.kind === "sunrise") && <p className="when why"><span>Sunrise</span><span>{whyNot(spot)}</span></p>}
            </article>
          );
        })}
        {rest.length > 0 && (
          <section className="stack" style={{ gap: 12, marginTop: 10 }}>
            <div className="stack" style={{ gap: 2 }}>
              <h2 className="h2">{only === "sunrise" ? "Sunset only for now" : "Sunrise only"}</h2>
              <p className="sub">{only === "sunrise" ? "Not places for the morning, and here’s why." : "Not places for the evening."}</p>
            </div>
            {rest.map(({ spot, driveMin }) => (
              <article key={spot.id} className="card place rest">
                <Link href={`/spot/${spot.id}?k=${only === "sunrise" ? "sunset" : "sunrise"}`} className="top">
                  <span className="thumb" style={spot.photo ? { backgroundImage: `url("${spot.photo.src}")` } : undefined}>
                    {!spot.photo && <Sky height={390} mood={only === "sunrise" ? "tonight" : "sunrise"} />}
                    {spot.id.startsWith("mine-") && <MineCover id={spot.id} />}
                  </span>
                  <span className="stack" style={{ gap: 3, minWidth: 0, flex: 1 }}>
                    <span className="display" style={{ fontSize: 16, lineHeight: "20px", fontWeight: 600 }}>{spot.private && <Lock />}{spot.name}</span>
                    <span className="note">{driveMin === 0 ? "Right here" : `${driveMin} min drive`}</span>
                    <span className="note" style={{ color: "var(--soft)" }}>{only === "sunrise" ? whyNot(spot) : "This one faces the morning"}</span>
                  </span>
                </Link>
              </article>
            ))}
          </section>
        )}
        <Link href="/suggest" className="btn ghost" style={{ borderStyle: "dashed" }}>Add a spot</Link>
        <TestNote estimated={shown.some((r) => r.some(({ plan: p }) => !p.driveReal || !p.terrainReal))} />
      </main>
      <TabBar active="spots" />
    </>
  );
}
