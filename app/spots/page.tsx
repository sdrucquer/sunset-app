import Link from "next/link";
import TabBar from "@/components/TabBar";
import TestNote from "@/components/TestNote";
import { loadTonight } from "@/lib/tonight";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function SpotsPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const { plans } = await loadTonight();
  const filters = [
    { id: "", label: "All" },
    { id: "near", label: "Under 20 min" },
    { id: "short", label: "Short walk" },
    { id: "open", label: "Open at sunset" },
  ];
  const shown = plans
    .filter((p) => (f === "near" ? p.driveMin < 20 : f === "short" ? p.hikeMin <= 10 : f === "open" ? p.spot.accessOk : true))
    .sort((a, b) => a.driveMin - b.driveMin);

  return (
    <>
      <main className="body" style={{ paddingTop: "calc(40px + env(safe-area-inset-top))", gap: 12 }}>
        <h1 className="display h1">Spots</h1>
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
        {shown.length === 0 && <p className="sub">No spots match that yet. Try another filter, or add one you know.</p>}
        {shown.map((p) => (
          <Link key={p.spot.id} href={`/spot/${p.spot.id}`} className="card row" style={{ gap: 12, padding: 10, color: "#FFF4E6", textDecoration: "none" }}>
            <span className="thumb" style={p.spot.photo ? { backgroundImage: `url("${p.spot.photo.src}")` } : undefined} />
            <span className="stack" style={{ gap: 3, minWidth: 0, flex: 1 }}>
              <span className="display" style={{ fontSize: 18, lineHeight: "22px", fontWeight: 600 }}>{p.spot.name}</span>
              <span className="note">
                {p.driveMin} min drive · {p.hikeMin} min {p.spot.walkWord}
              </span>
              <span className="note" style={{ color: p.spot.accessOk ? "#C9B8CF" : "#FFC56B" }}>Leave by {p.leaveStr} · {p.spot.accessOk ? "open at sunset" : "check hours"}</span>
            </span>
          </Link>
        ))}
        <Link href="/suggest" className="btn ghost" style={{ borderStyle: "dashed" }}>Add a spot</Link>
        <p className="note" style={{ textAlign: "center" }}>A map view comes once the pins are in.</p>
        <TestNote estimated={plans.some((p) => !p.driveReal || !p.earlyReal)} />
      </main>
      <TabBar active="spots" />
    </>
  );
}
