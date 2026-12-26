import { zoneFor } from "@/lib/zone";
import type { Metadata } from "next";
import Link from "next/link";
import BackLink from "@/components/BackLink";
import Faces, { nameList } from "@/components/Faces";
import { ListPeople } from "@/components/ListParts";
import { ShareLink } from "@/components/PlanParts";
import { readHome, readPace } from "@/lib/home";
import { myLists } from "@/lib/lists";
import { me } from "@/lib/people";
import { planFor } from "@/lib/plan";
import { addDays, ampm, dayWord, sunDay, todayYmd, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "Shared list", robots: { index: false } };

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const now = new Date();
  const [who, lists, home, pace] = await Promise.all([me(), myLists(), readHome(), readPace()]);
  const list = lists.find((l) => l.id === id);
  const top = { paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 20 };
  if (!who || !list) {
    return (
      <main className="body" style={top}>
        <BackLink href="/you" label="Back" />
        <h1 className="display h1">You&rsquo;re not in this list</h1>
        <p className="sub">Ask someone in it to send you an invite. If you joined in Safari or on another phone, get a code there under You and use it here.</p>
        <Link href="/open" className="btn">I have a link or a code</Link>
      </main>
    );
  }
  const today = sunDay(home, "sunset", todayYmd(now, zoneFor(home)));
  const todays = await Promise.all(list.spots.map((s) => planFor(s.spot, today, home, pace)));
  const day = !todays.length || todays.some((p) => p.last > now) ? today : sunDay(home, "sunset", addDays(today.date, 1));
  const plans = day === today ? todays : await Promise.all(list.spots.map((s) => planFor(s.spot, day, home, pace)));
  const alone = list.people.length === 1;

  return (
    <main className="body" style={top}>
      <BackLink href="/you" label="Back" />
      <div className="stack" style={{ gap: 14 }}>
        <div className="stack" style={{ gap: 6 }}>
          <span className="label">Shared list</span>
          <h1 className="display h1">{list.name}</h1>
        </div>
        <div className="row" style={{ gap: 12 }}>
          <Faces people={list.people} size={44} />
          <span className="note" style={{ flex: 1 }}>{alone ? "Just you so far" : nameList(list.people, who.id)}</span>
        </div>
        <ShareLink quiet={!alone} path={`/join/${list.invite}`} text={`Join ${list.name}, our private sunset spots:`} label={alone ? "Invite your people" : "Invite someone"} />
      </div>

      <section className="stack" style={{ gap: 10 }}>
        <h2 className="h2">{list.spots.length ? `${dayWord(day.date, "long", now, day.tz)}'s sunset` : "No spots yet"}</h2>
        {!list.spots.length && <p className="sub">Add the first one. A backyard, a field, a rooftop. Only people in this list will see it.</p>}
        {plans.map((p, i) => (
          <Link key={p.spot.id} href={`/spot/${p.spot.id}${whenQuery(day)}`} className="card pick" style={{ padding: 12 }}>
            {p.spot.photo && <span className="thumb" style={{ alignSelf: "center", backgroundImage: `url("${p.spot.photo.src}")` }} />}
            <span className="pick-main" style={{ justifyContent: "center" }}>
              <span className="pick-name">{p.spot.name}</span>
              <span className="note">{p.driveMin === 0 ? "Right at home" : `${p.driveMin} min drive`}{p.hikeMin > 0 ? ` · ${p.hikeMin} min walk` : ""}</span>
              {list.spots[i].by && <span className="note">Added by {list.spots[i].mine ? "you" : list.spots[i].by}</span>}
            </span>
            <span className="pick-time">
              <span className="label" style={{ fontSize: 10 }}>{p.last < now ? "Too late" : p.leave < now ? "Leave now" : p.driveMin === 0 ? "Head out by" : "Leave by"}</span>
              <strong>{p.leaveStr} <small>{ampm(p.leave, p.tz)}</small></strong>
            </span>
          </Link>
        ))}
        <Link href={`/suggest?list=${list.id}`} className="btn ghost" style={{ borderStyle: "dashed" }}>Add a spot</Link>
      </section>

      <div className="stack more">
        <details>
          <summary>People and settings</summary>
          <ListPeople list={{ id: list.id, name: list.name }} people={list.people} me={who.id} owner={list.owner} />
        </details>
      </div>
    </main>
  );
}
