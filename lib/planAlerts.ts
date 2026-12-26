import { sql } from "./db";
import { levelFor, type Level } from "./forecast";
import { rateSpot } from "./next";
import { tell } from "./notify";
import { askAt } from "./outings";
import { planFor } from "./plan";
import { spotOf } from "./plans";
import { sendPush } from "./push";
import { addDays, clockAp, parseHome, sunDay, todayYmd, type Kind } from "./sun";

const RANK: Record<Level, number> = { dud: 0, good: 1, great: 2, magic: 3 };
const LEAD_MIN = 30;
const WINDOW_MIN = 6;

/** Whether a new rating is worth telling people about: a different word, and not just by a point or two. */
export function skyChanged(before: Level | null, score: number): "better" | "worse" | null {
  if (!before) return null;
  const now = levelFor(score).level;
  if (now === before) return null;
  // Three points past the line, so a rating sitting on the edge doesn't flip back and forth.
  const up = RANK[now] > RANK[before];
  return levelFor(score + (up ? -3 : 3)).level === before ? null : up ? "better" : "worse";
}

/**
 * Looks after plans: tells people when the sky gets better or worse, and when it's
 * time to leave from their own home. Returns the phones that have a plan for
 * today's sunset, so they don't get the everyday alert on top.
 */
export async function planAlerts(now: Date): Promise<{ sent: number; busy: Set<string> }> {
  const q = sql();
  const today = todayYmd(now);
  let sent = 0;
  const busy = new Set<string>();
  const rows = await q`select * from plans where status = 'on' and date >= ${today} and date <= ${addDays(today, 2)}`;
  for (const r of rows) {
    const spot = await spotOf(r);
    if (!spot) continue;
    const kind = r.kind as Kind;
    const day = sunDay(spot.view, kind, r.date as string);
    if (now > day.time) continue;
    const there = todayYmd(now, day.tz);
    const id = r.id as string;
    const url = `/p/${id}`;
    const going = (await q`select person_id from plan_people where plan_id = ${id} and answer in ('in', 'maybe')`).map((g) => g.person_id as string);
    if (!going.length) continue;

    const rating = await rateSpot(await planFor(spot, day, spot.park), day, now);
    if (rating && !rating.early) {
      const level = levelFor(rating.score).level;
      const change = skyChanged(r.told_level as Level | null, rating.score);
      // The first look only sets what to compare with. After that, one message a day at most.
      if (!r.told_level) await q`update plans set told_level = ${level} where id = ${id}`;
      else if (change && r.told_on !== today && day.time.getTime() - now.getTime() > 90 * 60000) {
        const claimed = await q`update plans set told_level = ${level}, told_on = ${today} where id = ${id} and told_on is distinct from ${today} returning id`;
        if (claimed.length) sent += await tell(going, { title: change === "better" ? "The sky's looking better" : "The sky's looking worse", body: `${kind === "sunset" ? "Sunset" : "Sunrise"} at ${spot.name} is now rated ${rating.word}. ${rating.forecast.sentence}`, url });
      }
    }

    if (r.date !== there) continue;
    const subs = await q`select endpoint, p256dh, auth, home_lat, home_lon from push_subscriptions where person_id = any(${going})`;
    for (const s of subs) {
      const endpoint = s.endpoint as string;
      if (kind === "sunset") busy.add(endpoint);
      const home = parseHome(s.home_lat != null && s.home_lon != null ? `${s.home_lat},${s.home_lon}` : "");
      const plan = await planFor(spot, day, home);
      const left = (plan.leave.getTime() - now.getTime()) / 60000;
      if (left > LEAD_MIN || left <= LEAD_MIN - WINDOW_MIN) continue;
      const claimed = await q`insert into plan_alerts_sent (plan_id, endpoint, date) values (${id}, ${endpoint}, ${there}) on conflict do nothing returning endpoint`;
      if (!claimed.length) continue;
      // Ask how it was afterwards, but only people who said they're in and can open the spot themselves.
      await q`insert into outings (device_id, date, kind, spot_id, endpoint, ask_at, said)
        select ${`plan:${id}:${endpoint}`}, ${there}, ${kind}, ${r.spot_id}, ${endpoint}, ${askAt(plan).toISOString()}, ${rating ? levelFor(rating.score).level : null}
        where exists (select 1 from plan_people g join push_subscriptions s on s.person_id = g.person_id where g.plan_id = ${id} and g.answer = 'in' and s.endpoint = ${endpoint}
          and (${!r.spot_data} or g.person_id = ${r.owner} or exists (select 1 from list_spots ls join list_people lp on lp.list_id = ls.list_id where ls.id = ${r.spot_id} and lp.person_id = g.person_id)))
        on conflict do nothing`;
      const ok = await sendPush({ endpoint, p256dh: s.p256dh as string, auth: s.auth as string }, { title: `Leave by ${clockAp(plan.leave, plan.tz)}`, body: `${spot.name}. ${plan.driveMin} min drive, then ${plan.hikeMin} min on foot.${going.length > 1 ? ` ${going.length} of you are going.` : ""}`, url }).catch(() => false);
      if (ok) sent++;
    }
  }
  // Once a plan is over, forget where its private spot was.
  await q`update plans set spot_data = null where spot_data is not null and date < ${addDays(today, -1)}`;
  return { sent, busy };
}
