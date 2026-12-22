import { after, NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { tell } from "@/lib/notify";
import { friendsOf, linkPhone, meOrNew, newId, type Person } from "@/lib/people";
import { isPlanId, lastPlanDay, MAX_GUESTS, readPlan, spotForPlan, whenWords } from "@/lib/plans";
import { isYmd, parseKind, todayYmd } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });
const cleanNote = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 140) : "");

/** Asks friends along. Only people already in someone's friends can be asked. */
async function ask(who: Person, planId: string, ids: unknown): Promise<string[]> {
  if (!Array.isArray(ids) || !ids.length) return [];
  const friends = new Set((await friendsOf(who.id)).map((f) => f.id));
  const asked: string[] = [];
  for (const id of ids.slice(0, 30)) {
    if (typeof id !== "string" || !friends.has(id)) continue;
    const got = await sql()`insert into plan_people (plan_id, person_id, answer) values (${planId}, ${id}, 'asked') on conflict do nothing returning person_id`;
    if (got.length) asked.push(id);
  }
  return asked;
}

export async function POST(req: Request) {
  if (!dbConfigured()) return no("Plans aren't switched on for this build yet.", 503);
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  try {
    await ensureSchema();
    const q = sql();
    const plan = b.do === "create" ? null : isPlanId(b.id) ? await readPlan(b.id) : null;
    if (b.do !== "create" && !plan) return no("That plan is gone.", 404);
    if (plan && plan.date < todayYmd()) return no("That one's already happened.");
    if (plan?.off && b.do !== "back-on") return no("This plan was called off.");
    const kind = parseKind(b.kind as string) ?? "sunset";
    const date = b.date as string;
    if (b.do === "create" || b.do === "move") if (!isYmd(date) || date < todayYmd() || date > lastPlanDay()) return no("Pick a day in the next week.");
    const who = await meOrNew(b.name);
    if (!who) return no("Type your first name so people know it's you.");
    await linkPhone(who, b.endpoint);

    if (b.do === "create") {
      const [{ n }] = await q`select count(*)::int as n from plans where owner = ${who.id} and status = 'on' and date >= ${todayYmd()}`;
      if ((n as number) >= 20) return no("That's a lot of plans. Call one off first.");
      const found = await spotForPlan(b.spot);
      if (!found) return no("Pick a spot first.");
      const id = newId();
      await q`insert into plans (id, owner, spot_id, spot_name, spot_data, kind, date, note) values (${id}, ${who.id}, ${found.spot.id}, ${found.spot.name}, ${found.data}, ${kind}, ${date}, ${cleanNote(b.note)})`;
      await q`insert into plan_people (plan_id, person_id, answer) values (${id}, ${who.id}, 'in')`;
      const asked = await ask(who, id, b.friends);
      after(() => tell(asked, { title: `${who.name} wants you along`, body: `${kind === "sunset" ? "Sunset" : "Sunrise"} at ${found.spot.name} ${whenWords(date, kind)}. You in?`, url: `/p/${id}` }));
      return NextResponse.json({ ok: true, id });
    }

    const p = plan!;
    const others = (answers: string[]) => p.guests.filter((g) => g.id !== who.id && answers.includes(g.answer)).map((g) => g.id);
    const what = `${p.kind === "sunset" ? "Sunset" : "Sunrise"} at ${p.spotName}`;
    if (b.do === "answer") {
      const answer = b.answer === "in" || b.answer === "maybe" || b.answer === "out" ? b.answer : null;
      if (!answer) return no("Bad request.");
      const was = p.guests.find((g) => g.id === who.id)?.answer;
      if (!was && p.guests.length >= MAX_GUESTS) return no("This plan is full.");
      await q`insert into plan_people (plan_id, person_id, answer) values (${p.id}, ${who.id}, ${answer}) on conflict (plan_id, person_id) do update set answer = excluded.answer, updated_at = now()`;
      if (was !== answer && p.owner !== who.id && (answer !== "out" || was === "in")) {
        const says = answer === "in" ? "is in" : answer === "maybe" ? "might come" : "can't make it";
        after(() => tell([p.owner], { title: `${who.name} ${says}`, body: `${what}, ${whenWords(p.date, p.kind)}.`, url: `/p/${p.id}` }));
      }
      return NextResponse.json({ ok: true });
    }
    if (b.do === "ask") {
      if (p.guests.find((g) => g.id === who.id)?.answer !== "in") return no("Say you're in first.");
      const asked = await ask(who, p.id, b.friends);
      after(() => tell(asked, { title: `${who.name} wants you along`, body: `${what} ${whenWords(p.date, p.kind)}. You in?`, url: `/p/${p.id}` }));
      return NextResponse.json({ ok: true });
    }

    if (p.owner !== who.id) return no("Only the person who made the plan can change it.", 403);
    if (b.do === "move") {
      const found = b.spot === p.spotId ? null : await spotForPlan(b.spot);
      if (b.spot !== p.spotId && !found) return no("Pick a spot first.");
      if (found) await q`update plans set spot_id = ${found.spot.id}, spot_name = ${found.spot.name}, spot_data = ${found.data} where id = ${p.id}`;
      await q`update plans set date = ${date}, kind = ${kind}, note = ${cleanNote(b.note)}, told_level = null, told_on = null where id = ${p.id}`;
      const name = found?.spot.name ?? p.spotName;
      if (found || date !== p.date || kind !== p.kind) after(() => tell(others(["in", "maybe", "asked"]), { title: `${who.name} changed the plan`, body: `Now ${kind} at ${name} ${whenWords(date, kind)}.`, url: `/p/${p.id}` }));
      return NextResponse.json({ ok: true, id: p.id });
    }
    if (b.do === "off") {
      await q`update plans set status = 'off' where id = ${p.id}`;
      after(() => tell(others(["in", "maybe", "asked"]), { title: "Plan called off", body: `${who.name} called off the ${p.kind} at ${p.spotName}.`, url: `/p/${p.id}` }));
      return NextResponse.json({ ok: true });
    }
    if (b.do === "back-on") {
      await q`update plans set status = 'on' where id = ${p.id}`;
      after(() => tell(others(["in", "maybe", "asked"]), { title: "Plan's back on", body: `${what} ${whenWords(p.date, p.kind)}.`, url: `/p/${p.id}` }));
      return NextResponse.json({ ok: true });
    }
    return no("Bad request.");
  } catch {
    return no("That didn't save. Try again in a minute.", 500);
  }
}
