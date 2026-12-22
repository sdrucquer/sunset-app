import { sql } from "./db";
import { sendPush, type PushMessage } from "./push";

/** Sends an alert to every phone these people have alerts on for. Quietly does nothing for the rest. */
export async function tell(people: string[], message: PushMessage): Promise<number> {
  if (!people.length) return 0;
  const subs = await sql()`select endpoint, p256dh, auth from push_subscriptions where person_id = any(${people})`;
  const sent = await Promise.all(subs.map((s) => sendPush({ endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string }, message).catch(() => false)));
  return sent.filter(Boolean).length;
}
