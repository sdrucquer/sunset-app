import type { Metadata } from "next";
import Link from "next/link";
import BackLink from "@/components/BackLink";
import { Face } from "@/components/Faces";
import { RemoveFriend } from "@/components/MeParts";
import { friendsOf, me } from "@/lib/people";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Friends" };

export default async function FriendsPage() {
  const who = await me();
  const friends = who ? await friendsOf(who.id) : [];
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 18 }}>
      <BackLink href="/you" label="Back" />
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="display h1">Friends</h1>
        <p className="sub">{friends.length ? "People you've planned with or share a list with. Tap one to plan something together." : "Nobody to add by hand. Anyone who says they're in on your plan, or joins your list, shows up here."}</p>
      </div>
      <div className="stack">
        {friends.map((f) => (
          <div key={f.id} className="row" style={{ gap: 14, minHeight: 68, borderBottom: "1.5px solid #3A2E4A" }}>
            <Link href={`/plan/new?with=${f.id}`} className="row" style={{ gap: 14, flex: 1, minHeight: 60, color: "#FFF4E6", textDecoration: "none" }}>
              <Face who={f} size={46} />
              <span className="stack" style={{ gap: 2 }}>
                <span style={{ fontSize: 17, fontWeight: 600 }}>{f.name}</span>
                <span className="note">{f.together ? `${f.together} ${f.together === 1 ? "plan" : "plans"} together` : "Shares a list with you"}</span>
              </span>
            </Link>
            <RemoveFriend id={f.id} name={f.name} />
          </div>
        ))}
      </div>
      <Link href="/plan/new" className={`btn${friends.length ? " ghost" : ""}`}>Make a plan</Link>
    </main>
  );
}
