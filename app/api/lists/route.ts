import { after, NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { addListSpot, cleanTitle, createList, editListSpot, MAX_LIST_PEOPLE, MAX_LIST_SPOTS, MAX_LISTS, myLists, peekList } from "@/lib/lists";
import { tell } from "@/lib/notify";
import { findSpot } from "@/lib/allSpots";
import { surveyAndKeep } from "@/lib/terrain";
import { linkPhone, meOrNew, newId } from "@/lib/people";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
/** Measures the hills around a new list spot once the reply has gone out. */
const hills = (id: string | null) => after(async () => {
  const spot = id ? await findSpot(id).catch(() => undefined) : undefined;
  if (spot) for (const side of ["west", "east"] as const) await surveyAndKeep(spot.view, side, true).catch(() => null);
});
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!dbConfigured()) return no("Shared lists aren't switched on for this build yet.", 503);
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  try {
    await ensureSchema();
    const q = sql();
    const joining = b.do === "join" ? await peekList(String(b.invite ?? "")) : null;
    if (b.do === "join" && !joining) return no("That link doesn't work any more. Ask for a new one.", 404);
    if (b.do === "create" && !cleanTitle(b.title)) return no("Give the list a name first.");
    const who = await meOrNew(b.name);
    if (!who) return no("Type your first name so people know it's you.");
    await linkPhone(who, b.endpoint);

    if (b.do === "create") {
      const [{ n }] = await q`select count(*)::int as n from list_people where person_id = ${who.id}`;
      if ((n as number) >= MAX_LISTS) return no(`You can be in ${MAX_LISTS} lists.`);
      const id = await createList(who, cleanTitle(b.title));
      const spot = b.spot ? await addListSpot(who, id, b.spot) : null;
      hills(spot);
      return NextResponse.json({ ok: true, id, spot });
    }
    if (joining) {
      if (joining.people.length >= MAX_LIST_PEOPLE) return no("This list is full.");
      const got = await q`insert into list_people (list_id, person_id) values (${joining.id}, ${who.id}) on conflict do nothing returning person_id`;
      if (got.length) after(() => tell(joining.people.map((p) => p.id), { title: joining.name, body: `${who.name} joined your list.`, url: `/l/${joining.id}` }));
      return NextResponse.json({ ok: true, id: joining.id });
    }

    // Everything below needs to already be in the list.
    const list = (await myLists()).find((l) => l.id === b.id);
    if (!list) return no("You're not in that list.", 403);
    const owner = list.owner === who.id;
    const rest = list.people.map((p) => p.id).filter((x) => x !== who.id);
    if (b.do === "add-spot") {
      if (list.spots.length >= MAX_LIST_SPOTS) return no(`A list holds ${MAX_LIST_SPOTS} spots.`);
      const spot = await addListSpot(who, list.id, b.spot);
      const title = cleanTitle((b.spot as { n?: unknown })?.n);
      after(() => tell(rest, { title: list.name, body: `${who.name} added ${title}.`, url: `/spot/${spot}` }));
      hills(spot);
      return NextResponse.json({ ok: true, id: list.id, spot });
    }
    if (b.do === "edit-spot") {
      const s = list.spots.find((x) => x.id === b.spot);
      if (!s || !(s.mine || owner)) return no("Only the person who added it, or the list's owner, can change it.", 403);
      if (!cleanTitle(b.title)) return no("Give the spot a name first.");
      await editListSpot(s.id, b.title, b.walk, b.good);
      return NextResponse.json({ ok: true });
    }
    if (b.do === "remove-spot") {
      const s = list.spots.find((x) => x.id === b.spot);
      if (!s || !(s.mine || owner)) return no("Only the person who added it, or the list's owner, can remove it.", 403);
      await q`delete from spot_posts where spot_id = ${s.id}`;
      await q`delete from list_spots where id = ${s.id}`;
      return NextResponse.json({ ok: true });
    }
    if (b.do === "leave" && !owner) {
      await q`delete from list_people where list_id = ${list.id} and person_id = ${who.id}`;
      return NextResponse.json({ ok: true });
    }
    if (!owner) return no("Only the list's owner can do that.", 403);
    if (b.do === "rename") {
      const t = cleanTitle(b.title);
      if (!t) return no("Give the list a name first.");
      await q`update lists set name = ${t} where id = ${list.id}`;
      return NextResponse.json({ ok: true });
    }
    if (b.do === "remove-person") {
      if (b.person === who.id) return no("You own this list. Delete it instead.");
      await q`delete from list_people where list_id = ${list.id} and person_id = ${String(b.person)}`;
      // The old invite stops working too, so they can't walk back in.
      await q`update lists set invite = ${newId(18)} where id = ${list.id}`;
      return NextResponse.json({ ok: true });
    }
    if (b.do === "delete") {
      await q`delete from spot_posts where spot_id = any(${list.spots.map((x) => x.id)})`;
      await q`delete from list_spots where list_id = ${list.id}`;
      await q`delete from list_people where list_id = ${list.id}`;
      await q`delete from lists where id = ${list.id}`;
      return NextResponse.json({ ok: true });
    }
    return no("Bad request.");
  } catch (e) {
    const m = (e as Error).message;
    return no(m.startsWith("Set where") ? m : "That didn't save. Try again in a minute.", m.startsWith("Set where") ? 400 : 500);
  }
}
