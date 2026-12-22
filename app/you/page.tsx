import Link from "next/link";
import { Suspense } from "react";
import { Face, default as Faces, nameList } from "@/components/Faces";
import { MoveCode } from "@/components/MeParts";
import PlanRow from "@/components/PlanRow";
import TabBar from "@/components/TabBar";
import YouPanel from "@/components/YouPanel";
import { myLists } from "@/lib/lists";
import { friendsOf, me } from "@/lib/people";
import { plansOf } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default function YouPage() {
  return (
    <>
      <main className="body" style={{ paddingTop: "calc(40px + env(safe-area-inset-top))", gap: 12 }}>
        <h1 className="display h1">You</h1>
        <Suspense fallback={<div className="stack waiting" style={{ gap: 14 }} aria-busy="true"><span className="sr">Loading</span><i style={{ height: 92 }} /><i style={{ height: 92 }} /></div>}>
          <Crew />
        </Suspense>
        <h2 className="h2" style={{ marginTop: 18 }}>Settings</h2>
        <Suspense><Elsewhere /></Suspense>
        <YouPanel />
      </main>
      <TabBar active="you" />
    </>
  );
}

// Plans, lists and friends. Each stays one line until there's something in it.
async function Crew() {
  const who = await me().catch(() => null);
  const [plans, lists, friends] = who ? await Promise.all([plansOf(who), myLists(), friendsOf(who.id)]).catch(() => [[], [], []] as const) : ([[], [], []] as const);
  return (
    <>
      <section className="section" style={{ marginTop: 0 }}>
        <div className="top"><h2 className="h2">Plans</h2>{plans.length > 0 && <Link href="/plan/new">New</Link>}</div>
        {plans.map((p) => <PlanRow key={p.id} plan={p} me={who!.id} />)}
        {!plans.length && (
          <div className="planrow">
            <span className="main"><span className="note">Pick a spot and a day, then send one link. Everyone gets their own time to leave.</span></span>
            <Link href="/plan/new" className="btn small" style={{ width: "auto", whiteSpace: "nowrap" }}>Make a plan</Link>
          </div>
        )}
      </section>

      <section className="section">
        <div className="top"><h2 className="h2">Shared lists</h2>{lists.length > 0 && <Link href="/lists">New</Link>}</div>
        {lists.map((l) => (
          <Link key={l.id} href={`/l/${l.id}`} className="planrow">
            <span className="main">
              <span className="pick-name">{l.name}</span>
              <span className="note">{l.spots.length === 0 ? "No spots yet" : `${l.spots.length} ${l.spots.length === 1 ? "spot" : "spots"}`} · {l.people.length === 1 ? "just you so far" : nameList(l.people, who!.id)}</span>
            </span>
            <Faces people={l.people} size={36} max={3} />
          </Link>
        ))}
        {!lists.length && (
          <div className="planrow">
            <span className="main"><span className="note">Private spots, like your backyard, shared with only the people you pick.</span></span>
            <Link href="/lists" className="btn small ghost" style={{ width: "auto", whiteSpace: "nowrap" }}>Start a list</Link>
          </div>
        )}
      </section>

      {friends.length > 0 && (
        <section className="section">
          <div className="top"><h2 className="h2">Friends</h2><Link href="/friends">See all</Link></div>
          <div className="friendrow">
            {friends.slice(0, 12).map((f) => (
              <Link key={f.id} href={`/plan/new?with=${f.id}`} className="friend"><Face who={f} size={52} /><span>{f.name}</span></Link>
            ))}
          </div>
        </section>
      )}
      <Link href="/open" className="quiet-link" style={{ color: "#FFC56B" }}>I have a link or a code</Link>
    </>
  );
}

async function Elsewhere() {
  return (await me().catch(() => null)) ? <MoveCode /> : null;
}
