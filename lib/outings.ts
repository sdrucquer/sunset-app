import { isYmd, TZ, type Kind } from "./sun";

// A trip someone said they're making. The phone keeps a short list in a cookie so the home screen can ask how it went.
export type Out = { id: string; date: string; kind: Kind };
export const OUT_COOKIE = "out";
const MAX = 4;
const MIN = 60000;

export function parseOut(value: string | undefined | null): Out[] {
  return (value ?? "").split(".").flatMap((x): Out[] => {
    const [id, date, kind] = x.split("~");
    return /^[a-z0-9-]{1,80}$/.test(id) && isYmd(date) && (kind === "sunset" || kind === "sunrise") ? [{ id, date, kind }] : [];
  }).slice(0, MAX);
}
export const packOut = (list: Out[]) => list.slice(0, MAX).map((o) => `${o.id}~${o.date}~${o.kind}`).join(".");
const same = (a: Out, b: Pick<Out, "date" | "kind">) => a.date === b.date && a.kind === b.kind;
/** One trip for each sunset or sunrise: a later choice replaces an earlier one. */
export const withOut = (list: Out[], o: Out) => [o, ...list.filter((x) => !same(x, o))].slice(0, MAX);
export const withoutOut = (list: Out[], o: Pick<Out, "date" | "kind">) => list.filter((x) => !same(x, o));

/** Ask on the home screen from 20 minutes after, once the best of the color has had its chance, until a day and a half later. */
export const timeToAsk = (event: Date, now: Date) => now.getTime() > event.getTime() + 20 * MIN && now.getTime() < event.getTime() + 36 * 60 * MIN;

/** When to send the message: after the walk and drive home, so nobody gets it on a dark trail or at the wheel. Never later than 9:30 pm there. */
export function askAt(p: { kind: Kind; tz?: string; official: Date; ridge: Date; twilight: Date; hikeMin: number; driveMin: number }): Date {
  const back = (p.hikeMin + p.driveMin) * MIN;
  const at = p.kind === "sunset" ? Math.max(p.official.getTime() + 45 * MIN, p.twilight.getTime() + back + 5 * MIN) : p.ridge.getTime() + 40 * MIN + back;
  const [h, m] = new Intl.DateTimeFormat("en-US", { timeZone: p.tz ?? TZ, hour: "numeric", minute: "numeric", hourCycle: "h23" }).format(new Date(at)).split(":").map(Number);
  const late = h * 60 + m - (21 * 60 + 30);
  // Past midnight counts as late too.
  const over = h < 4 ? late + 1440 : late;
  return new Date(p.kind === "sunset" && over > 0 ? at - over * MIN : at);
}
