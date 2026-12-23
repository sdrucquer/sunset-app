import { findPublicSpot } from "./allSpots";
import { sql } from "./db";
import { sendPush } from "./push";

/** "How was it?", once for each trip, after people have had time to get home. */
export async function afterAlerts(now: Date): Promise<number> {
  const q = sql();
  let sent = 0;
  const due = await q`select o.device_id, o.endpoint, o.date, o.kind, o.spot_id, s.p256dh, s.auth from outings o join push_subscriptions s on s.endpoint = o.endpoint
    where not o.asked and o.ask_at <= ${now.toISOString()} and o.ask_at > ${new Date(now.getTime() - 90 * 60000).toISOString()}`;
  for (const o of due) {
    // One phone can be on this twice, from "I'm going" and from a plan. Marking both together sends one message.
    const claimed = await q`update outings set asked = true where endpoint = ${o.endpoint} and date = ${o.date} and kind = ${o.kind} and not asked returning device_id`;
    if (!claimed.length) continue;
    const name = (await findPublicSpot(o.spot_id as string))?.name;
    const ok = await sendPush(
      { endpoint: o.endpoint as string, p256dh: o.p256dh as string, auth: o.auth as string },
      { title: `How was the ${o.kind}?`, body: `${name ? `If you made it to ${name}, tell` : "Tell"} us how the sky was and add a photo. Takes ten seconds.`, url: `/after/${o.spot_id}?k=${o.kind}&d=${o.date}` },
    ).catch(() => false);
    if (ok) sent++;
  }
  // Trips are only kept long enough to ask about them.
  await q`delete from outings where ask_at < ${new Date(now.getTime() - 14 * 86400000).toISOString()}`;
  return sent;
}
