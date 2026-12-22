import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Faces, { nameList } from "@/components/Faces";
import { JoinList } from "@/components/ListParts";
import Sky from "@/components/Sky";
import { dbConfigured, ensureSchema } from "@/lib/db";
import { peekList } from "@/lib/lists";
import { me } from "@/lib/people";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ token: string }> };

async function look(token: string) {
  if (!dbConfigured()) return null;
  await ensureSchema();
  return peekList(token);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const list = await look((await params).token);
  const title = list ? `Join ${list.name}` : "A shared list";
  const description = "Private sunset spots, shared with a few people.";
  return { title, description, robots: { index: false }, openGraph: { title, description, images: ["/share/card"] } };
}

// Where a list's invite lands. It shows who's in it, never where the spots are.
export default async function JoinPage({ params }: Params) {
  const { token } = await params;
  const [list, who] = await Promise.all([look(token), me()]);
  if (list && who && list.people.some((p) => p.id === who.id)) redirect(`/l/${list.id}`);
  return (
    <>
      <div className="plan-hero" style={{ height: "calc(260px + env(safe-area-inset-top))" }}>
        <Sky height={260} mood="tonight" />
        <BackLink href="/" label="Back" />
      </div>
      <main className="body" style={{ gap: 20 }}>
        {list ? (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <span className="label" style={{ color: "#FFC56B" }}>{list.owner} shared a list</span>
              <h1 className="display h1">{list.name}</h1>
              <p className="sub">{list.spots === 0 ? "No spots in it yet." : `${list.spots} private sunset ${list.spots === 1 ? "spot" : "spots"} inside.`} Join to see {list.spots === 1 ? "it" : "them"} and add your own.</p>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <Faces people={list.people} size={48} />
              <span className="note">{nameList(list.people, undefined, 4)} {list.people.length === 1 ? "is" : "are"} in it</span>
            </div>
            <JoinList invite={token} known={Boolean(who)} />
          </>
        ) : (
          <>
            <h1 className="display h1">This link doesn&rsquo;t work any more</h1>
            <p className="sub">Ask whoever sent it for a new one.</p>
            <Link href="/" className="btn">See what&rsquo;s next</Link>
          </>
        )}
      </main>
    </>
  );
}
