import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { dbConfigured, ensureSchema, sql } from "./db";
import { cleanName } from "./share";

export type Person = { id: string; name: string };

const COOKIE = "me";
const ABC = "abcdefghjkmnpqrstuvwxyz23456789";
const CODE_MIN = 10;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
/** A random id that can't be guessed, so knowing one is what opens a plan. */
export const newId = (n = 14) => Array.from({ length: n }, () => ABC[randomInt(ABC.length)]).join("");

/** Gives this phone its own key for a person. Only a scrambled copy is stored. */
async function giveKey(id: string) {
  const key = randomBytes(24).toString("base64url");
  await sql()`insert into person_keys (key_hash, person_id) values (${hash(key)}, ${id})`;
  (await cookies()).set(COOKIE, key, { path: "/", maxAge: 400 * 86400, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
}

/** Who this phone belongs to, or null if it hasn't been asked for a name yet. */
export const me = cache(async (): Promise<Person | null> => {
  const key = (await cookies()).get(COOKIE)?.value;
  if (!key || !dbConfigured()) return null;
  await ensureSchema();
  const [row] = await sql()`select p.id, p.name from person_keys k join people p on p.id = k.person_id where k.key_hash = ${hash(key)}`;
  return row ? { id: row.id as string, name: row.name as string } : null;
});

/** The person on this phone, made from the name they typed if this is their first time. */
export async function meOrNew(name: unknown): Promise<Person | null> {
  const known = await me();
  if (known) return known;
  const n = cleanName(typeof name === "string" ? name : "");
  if (!n) return null;
  await ensureSchema();
  const id = newId();
  await sql()`insert into people (id, name) values (${id}, ${n})`;
  await giveKey(id);
  return { id, name: n };
}

export async function rename(who: Person, name: unknown): Promise<boolean> {
  const n = cleanName(typeof name === "string" ? name : "");
  if (!n) return false;
  await sql()`update people set name = ${n} where id = ${who.id}`;
  return true;
}

/** Alerts for a person's plans go to every phone they've turned alerts on for. */
export async function linkPhone(who: Person, endpoint: unknown) {
  if (typeof endpoint === "string" && endpoint.startsWith("https://")) await sql()`update push_subscriptions set person_id = ${who.id} where endpoint = ${endpoint}`;
}

/** A code that lets another phone, or the Home Screen app, be the same person. Works once, for ten minutes. */
export async function makeCode(who: Person): Promise<string> {
  const q = sql();
  const code = newId(8);
  await q`delete from move_codes where expires_at < now() or person_id = ${who.id}`;
  await q`insert into move_codes (code_hash, person_id, expires_at) values (${hash(code)}, ${who.id}, now() + make_interval(mins => ${CODE_MIN}))`;
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Uses a code. Anything this phone had already joined comes along. */
export async function takeCode(typed: unknown): Promise<Person | null> {
  const code = typeof typed === "string" ? typed.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  if (code.length !== 8) return null;
  await ensureSchema();
  const q = sql();
  const [hit] = await q`delete from move_codes where code_hash = ${hash(code)} and expires_at > now() returning person_id`;
  if (!hit) return null;
  const [row] = await q`select id, name from people where id = ${hit.person_id}`;
  if (!row) return null;
  const to = row.id as string;
  const before = await me();
  await giveKey(to);
  if (before && before.id !== to) await merge(before.id, to);
  return { id: to, name: row.name as string };
}

async function merge(from: string, to: string) {
  const q = sql();
  await q`insert into plan_people (plan_id, person_id, answer) select plan_id, ${to}, answer from plan_people where person_id = ${from} on conflict do nothing`;
  await q`insert into list_people (list_id, person_id) select list_id, ${to} from list_people where person_id = ${from} on conflict do nothing`;
  await q`delete from plan_people where person_id = ${from}`;
  await q`delete from list_people where person_id = ${from}`;
  await q`update plans set owner = ${to} where owner = ${from}`;
  await q`update lists set owner = ${to} where owner = ${from}`;
  await q`update list_spots set added_by = ${to} where added_by = ${from}`;
  await q`update push_subscriptions set person_id = ${to} where person_id = ${from}`;
  await q`delete from person_keys where person_id = ${from}`;
  await q`delete from people where id = ${from}`;
}

export type Friend = Person & { together: number };

/**
 * Friends are the people you've been in on a plan with, or share a list with.
 * Taking someone off hides you from each other.
 */
export async function friendsOf(id: string): Promise<Friend[]> {
  const rows = await sql()`
    select p.id, p.name, count(distinct x.plan_id)::int as together from (
      select b.person_id, b.plan_id from plan_people a join plan_people b on a.plan_id = b.plan_id and b.person_id <> a.person_id
        join plans on plans.id = a.plan_id and plans.status = 'on'
        where a.person_id = ${id} and a.answer = 'in' and b.answer = 'in'
      union all
      select b.person_id, null from list_people a join list_people b on a.list_id = b.list_id and b.person_id <> a.person_id where a.person_id = ${id}
    ) x join people p on p.id = x.person_id
    where not exists (select 1 from hidden_friends h where (h.person_id = ${id} and h.friend_id = p.id) or (h.person_id = p.id and h.friend_id = ${id}))
    group by p.id, p.name order by together desc, p.name`;
  return rows.map((r) => ({ id: r.id as string, name: r.name as string, together: r.together as number }));
}

export async function hideFriend(who: Person, friend: unknown) {
  if (typeof friend === "string" && friend !== who.id) await sql()`insert into hidden_friends (person_id, friend_id) values (${who.id}, ${friend.slice(0, 40)}) on conflict do nothing`;
}
