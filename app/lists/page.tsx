import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import { ListPicker } from "@/components/ListParts";
import { dbConfigured } from "@/lib/db";
import { myLists } from "@/lib/lists";
import { me } from "@/lib/people";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shared lists" };

export default async function ListsPage({ searchParams }: { searchParams: Promise<{ put?: string }> }) {
  const { put } = await searchParams;
  const spot = put && /^mine-[a-z0-9]{6,12}$/.test(put) ? put : undefined;
  const [who, lists] = await Promise.all([me(), myLists()]);
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href={spot ? `/spot/${spot}` : "/you"} label="Back" />
      {dbConfigured() ? <ListPicker put={spot} known={Boolean(who)} lists={lists.map((l) => ({ id: l.id, name: l.name, people: l.people.length }))} /> : <p className="sub">Shared lists aren&rsquo;t switched on for this build yet.</p>}
    </main>
  );
}
