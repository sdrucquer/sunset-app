import { cache } from "react";
import { sql } from "./db";
import { cleanMine, mineToSpot, type MineSpot } from "./mine";
import { me, newId, type Person } from "./people";
import type { Spot } from "./spots";

export type ListSpot = { id: string; spot: Spot; by: string; mine: boolean };
export type SharedList = { id: string; name: string; owner: string; invite: string; people: Person[]; spots: ListSpot[] };

export const MAX_LISTS = 12;
export const MAX_LIST_SPOTS = 40;
export const MAX_LIST_PEOPLE = 40;
export const cleanTitle = (v: unknown, max = 40) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max) : "");

/** A spot from a list, kept in the same shape as a private one so its times work the same way. */
function toSpot(id: string, data: string, listName: string, photo?: { id: string; name: string | null }): Spot | null {
  const m = cleanMine([{ ...(JSON.parse(data) as MineSpot), id: "mine-aaaaaaaa" }])[0];
  if (!m) return null;
  return { ...mineToSpot(m), id, photo: photo && { src: `/api/posts/${photo.id}/photo`, credit: photo.name ? `Photo: ${photo.name}` : "", link: `/spot/${id}` }, tag: listName, blurb: `Shared with everyone in ${listName}.`, coordSource: "The pin someone in the list placed.", access: `Only people in ${listName} can see this spot`, accessSource: "A private spot in a shared list", sunrise: { ok: m.g !== "s", note: `Only people in ${listName} can see this spot` } };
}

/** Every list this phone's person is in. Being in it is the only way to read it. */
export const myLists = cache(async (): Promise<SharedList[]> => {
  const who = await me();
  if (!who) return [];
  const q = sql();
  const lists = await q`select l.id, l.name, l.owner, l.invite from lists l join list_people p on p.list_id = l.id where p.person_id = ${who.id} order by l.created_at`;
  if (!lists.length) return [];
  const ids = lists.map((l) => l.id as string);
  const [people, spots, photos] = await Promise.all([
    q`select lp.list_id, p.id, p.name from list_people lp join people p on p.id = lp.person_id where lp.list_id = any(${ids}) order by lp.joined_at`,
    q`select s.id, s.list_id, s.data, s.added_by, p.name from list_spots s left join people p on p.id = s.added_by where s.list_id = any(${ids}) order by s.created_at`,
    q`select distinct on (sp.spot_id) sp.id, sp.spot_id, sp.name from spot_posts sp join list_spots s on s.id = sp.spot_id where s.list_id = any(${ids}) and sp.photo is not null and not sp.hidden order by sp.spot_id, sp.created_at desc`,
  ]);
  return lists.map((l) => ({
    id: l.id as string,
    name: l.name as string,
    owner: l.owner as string,
    invite: l.invite as string,
    people: people.filter((p) => p.list_id === l.id).map((p) => ({ id: p.id as string, name: p.name as string })),
    spots: spots.filter((s) => s.list_id === l.id).flatMap((s) => {
      const ph = photos.find((x) => x.spot_id === s.id);
      const spot = toSpot(s.id as string, s.data as string, l.name as string, ph && { id: String(ph.id), name: ph.name as string | null });
      return spot ? [{ id: s.id as string, spot, by: (s.name as string) ?? "", mine: s.added_by === who.id }] : [];
    }),
  }));
});

export const listSpots = async (): Promise<Spot[]> => (await myLists().catch(() => [])).flatMap((l) => l.spots.map((s) => s.spot));

export async function createList(who: Person, name: string): Promise<string> {
  const q = sql();
  const id = newId();
  await q`insert into lists (id, name, owner, invite) values (${id}, ${name}, ${who.id}, ${newId(18)})`;
  await q`insert into list_people (list_id, person_id) values (${id}, ${who.id})`;
  return id;
}

export async function addListSpot(who: Person, listId: string, input: unknown): Promise<string> {
  const raw = input && typeof input === "object" ? { ...input, id: "mine-aaaaaaaa" } : null;
  const m = cleanMine([raw])[0];
  if (!m) throw new Error("Set where to stand on the map and give it a name first.");
  const id = `list-${newId(12)}`;
  const { id: _drop, ...data } = m;
  void _drop;
  await sql()`insert into list_spots (id, list_id, data, added_by) values (${id}, ${listId}, ${JSON.stringify(data)}, ${who.id})`;
  return id;
}

/** A new name or walk time. The pins and everything else stay as they were. */
export async function editListSpot(id: string, name: unknown, walk: unknown, good: unknown) {
  const [row] = await sql()`select data from list_spots where id = ${id}`;
  const m = row && cleanMine([{ ...(JSON.parse(row.data as string) as MineSpot), id: "mine-aaaaaaaa", n: name, w: walk, g: good }])[0];
  if (!m) throw new Error("That spot couldn't be changed.");
  const { id: _drop, ...data } = m;
  void _drop;
  await sql()`update list_spots set data = ${JSON.stringify(data)} where id = ${id}`;
}

/** What someone sees before joining: the name, who's in it and how many spots. Never where they are. */
export async function peekList(invite: string) {
  if (!/^[a-z0-9]{18}$/.test(invite)) return null;
  const q = sql();
  const [l] = await q`select l.id, l.name, p.name as owner, (select count(*)::int from list_spots s where s.list_id = l.id) as spots from lists l join people p on p.id = l.owner where l.invite = ${invite}`;
  if (!l) return null;
  const people = await q`select p.id, p.name from list_people lp join people p on p.id = lp.person_id where lp.list_id = ${l.id} order by lp.joined_at`;
  return { id: l.id as string, name: l.name as string, owner: l.owner as string, spots: l.spots as number, people: people.map((p) => ({ id: p.id as string, name: p.name as string })) };
}
