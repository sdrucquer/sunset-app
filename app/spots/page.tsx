import Link from "next/link";
import { Suspense } from "react";
import { MineCover } from "@/components/MinePhotos";
import Lock from "@/components/Lock";
import GlowStrip from "@/components/GlowStrip";
import Sky from "@/components/Sky";
import TabBar from "@/components/TabBar";
import Waiting from "@/components/Waiting";
import TestNote from "@/components/TestNote";
import { loadNext, type When } from "@/lib/next";
import { clockAp, dayWord, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function SpotsPage({ searchParams }: { searchParams: Promise<When & { f?: string }> }) {
  const query = await searchParams;
  return (
    <Suspense key={query.f} fallback={<Waiting />}>
      <SpotList query={query} />
    </Suspense>
  );
}

async function SpotList({ query }: { query: When & { f?: string } }) {
  const { f, ...when } = query;
  const { plans, ratings, day, kind, now } = await loadNext(when);
  const open = (p: (typeof plans)[number]) => kind === "sunset" && p.spot.accessOk;
  const filters = [
    { id: "", label: "Nearest" },
    { id: "best", label: "Best sky" },
    { id: "near", label: "Under 20 min" },
    { id: "short", label: "Short walk" },
    { id: "open", label: `Open at ${kind}` },
    { id: "mine", label: "Mine" },
  ];
  const shown = plans
    .filter((p) => (f === "near" ? p.driveMin < 20 : f === "short" ? p.hikeMin <= 10 : f === "mine" ? p.spot.private : f === "open" ? open(p) || p.spot.private : true))
    .sort((a, b) => (f === "best" ? (ratings[b.spot.id]?.score ?? 0) - (ratings[a.spot.id]?.score ?? 0) : 0) || a.driveMin - b.driveMin);

  return (
    <>
      <main className="body" style={{ paddingTop: "calc(40px + env(safe-area-inset-top))", gap: 12 }}>
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="display h1">Spots</h1>
          <p className="sub">Times are for {dayWord(day.date, "long", now).replace(/^T/, "t")}&rsquo;s {kind}.</p>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }} role="group" aria-label="Filter spots">
          {filters.map((x) => {
            const on = (f ?? "") === x.id;
            return (
              <Link key={x.id} href={x.id ? `/spots?f=${x.id}` : "/spots"} aria-current={on ? "true" : undefined} style={{ display: "flex", alignItems: "center", minHeight: 44, padding: "0 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, textDecoration: "none", border: `1.5px solid ${on ? "#FFC56B" : "#6B5A7C"}`, background: on ? "#FFC56B" : "transparent", color: on ? "#17111F" : "#E2D2E8" }}>
                {x.label}
              </Link>
            );
          })}
        </div>
        {shown.length === 0 && <p className="sub">{f === "mine" ? "No private spots yet. Add one, like your own backyard. Keep it to yourself or share it with a few people." : "No spots match that yet. Try another filter, or add one you know."}</p>}
        {shown.map((p) => (
          <Link key={p.spot.id} href={`/spot/${p.spot.id}${whenQuery(day)}`} className="card row" style={{ gap: 12, padding: 10, color: "#FFF4E6", textDecoration: "none" }}>
            <span className="thumb" style={p.spot.photo ? { backgroundImage: `url("${p.spot.photo.src}")` } : undefined}>{!p.spot.photo && <Sky height={390} mood={kind === "sunset" ? "tonight" : "sunrise"} />}{p.spot.id.startsWith("mine-") && <MineCover id={p.spot.id} />}</span>
            <span className="stack" style={{ gap: 3, minWidth: 0, flex: 1 }}>
              <span className="display" style={{ fontSize: 18, lineHeight: "22px", fontWeight: 600 }}>{p.spot.private && <Lock />}{p.spot.name}</span>
              {ratings[p.spot.id] && <span className="row" style={{ gap: 8 }}><strong style={{ fontSize: 13, minWidth: 42 }}>{ratings[p.spot.id]!.word}</strong><span style={{ width: 80 }}><GlowStrip score={ratings[p.spot.id]!.score} faded={ratings[p.spot.id]!.early} /></span></span>}
              <span className="note">
                {p.driveMin} min drive · {p.hikeMin} min {p.spot.walkWord}
              </span>
              <span className="note" style={{ color: open(p) || p.spot.private ? "#C9B8CF" : "#FFC56B" }}>Leave by {clockAp(p.leave)} · {p.spot.private ? (p.spot.tag === "Just you" ? "just you" : p.spot.tag) : open(p) ? `open at ${kind}` : "check hours"}</span>
            </span>
          </Link>
        ))}
        <Link href="/suggest" className="btn ghost" style={{ borderStyle: "dashed" }}>Add a spot</Link>
        <TestNote estimated={shown.some((p) => !p.driveReal || !p.terrainReal)} />
      </main>
      <TabBar active="spots" />
    </>
  );
}
