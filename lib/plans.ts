import { findPublicSpot, findSpot } from "./allSpots";
import { sql } from "./db";
import type { Person } from "./people";
import type { Spot } from "./spots";
import { addDays, dayWord, todayYmd, type Kind } from "./sun";

export type Answer = "in" | "maybe" | "out" | "asked";
export type Guest = Person & { answer: Answer };
export type SunPlan = { id: string; owner: string; ownerName: string; spotId: string; spotName: string; spot: Spot | null; kind: Kind; date: string; note: string; off: boolean; guests: Guest[] };

export const MAX_GUESTS = 60;
export const isPlanId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{14}$/.test(v);

function shape(r: Record<string, unknown>, guests: Guest[], spot: Spot | null): SunPlan {
  return { id: r.id as string, owner: r.owner as string, ownerName: (r.owner_name as string) ?? "Someone", spotId: r.spot_id as string, spotName: r.spot_name as string, spot, kind: r.kind === "sunrise" ? "sunrise" : "sunset", date: r.date as string, note: (r.note as string) ?? "", off: r.status !== "on", guests };
}
const toGuest = (r: Record<string, unknown>): Guest => ({ id: r.person_id as string, name: r.name as string, answer: r.answer as Answer });

/** A public spot is looked up fresh. A private one travels with its plan, so guests can find it. */
export const spotOf = async (r: Record<string, unknown>): Promise<Spot | null> => (r.spot_data ? (JSON.parse(r.spot_data as string) as Spot) : ((await findPublicSpot(r.spot_id as string)) ?? null));

/** Anyone with the link can open a plan. */
export async function readPlan(id: string): Promise<SunPlan | null> {
  if (!isPlanId(id)) return null;
  const q = sql();
  const [r] = await q`select pl.*, p.name as owner_name from plans pl left join people p on p.id = pl.owner where pl.id = ${id}`;
  if (!r) return null;
  const guests = await q`select g.person_id, g.answer, p.name from plan_people g join people p on p.id = g.person_id where g.plan_id = ${id} order by g.updated_at`;
  return shape(r, guests.map(toGuest), await spotOf(r));
}

/** What's coming up for someone, soonest first. */
export async function plansOf(who: Person): Promise<SunPlan[]> {
  const q = sql();
  const rows = await q`select pl.*, p.name as owner_name from plan_people g join plans pl on pl.id = g.plan_id left join people p on p.id = pl.owner
    where g.person_id = ${who.id} and g.answer <> 'out' and pl.status = 'on' and pl.date >= ${todayYmd()} order by pl.date, pl.created_at limit 12`;
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as string);
  const guests = await q`select g.plan_id, g.person_id, g.answer, p.name from plan_people g join people p on p.id = g.person_id where g.plan_id = any(${ids}) order by g.updated_at`;
  return rows.map((r) => shape(r, guests.filter((g) => g.plan_id === r.id).map(toGuest), null));
}

/** The spot to keep with a plan. Private ones are copied in, because guests can't look them up. */
export async function spotForPlan(id: unknown): Promise<{ spot: Spot; data: string | null } | null> {
  const spot = typeof id === "string" ? await findSpot(id) : undefined;
  if (!spot) return null;
  if (!spot.private) return { spot, data: null };
  // Its photos stay with the list; guests only get what they need to find it.
  const open: Spot = { ...spot, photo: undefined, tag: "", blurb: "A private spot, shared for this plan.", access: "A private spot, shared for this plan", sunrise: { ok: true, note: "A private spot, shared for this plan" } };
  return { spot, data: JSON.stringify(open) };
}

export const lastPlanDay = () => addDays(todayYmd(), 7);
/** "tonight", "tomorrow", "on Saturday" - for the middle of a sentence. */
export function whenWords(date: string, kind: Kind): string {
  const w = dayWord(date);
  return w === "Today" ? (kind === "sunset" ? "tonight" : "this morning") : w === "Tomorrow" ? "tomorrow" : `on ${w}`;
}
