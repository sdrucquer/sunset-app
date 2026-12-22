import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { dbConfigured, ensureSchema, sql } from "./db";

// The review page's lock. The first person to open it picks the passcode; it is
// stored only as a scrambled check value. To start over, delete the "review" row in app_config.
type Gate = { salt: string; hash: string; secret: string };
const COOKIE = "review";
const DAYS = 180;

async function readGate(): Promise<Gate | null> {
  await ensureSchema();
  const rows = await sql()`select value from app_config where key = 'review'`;
  return rows.length ? (JSON.parse(rows[0].value as string) as Gate) : null;
}
const scramble = (code: string, salt: string) => scryptSync(code.normalize(), salt, 32).toString("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const ticket = (g: Gate) => createHmac("sha256", g.secret).update(`review:${g.hash}`).digest("hex");

export async function gateState(): Promise<"off" | "new" | "locked" | "open"> {
  if (!dbConfigured()) return "off";
  const g = await readGate();
  if (!g) return "new";
  return same((await cookies()).get(COOKIE)?.value ?? "", ticket(g)) ? "open" : "locked";
}
export const isOpen = async () => (await gateState().catch(() => "off")) === "open";

/** Checks the passcode, or sets it the first time. Returns an error to show, or null. */
export async function unlock(code: string): Promise<string | null> {
  if (code.length < 6) return "Use at least 6 characters.";
  await ensureSchema();
  const q = sql();
  // Twenty wrong tries in 15 minutes locks everyone out until it passes.
  const [tries] = await q`select value from app_config where key = 'review-tries'`;
  const t = tries ? (JSON.parse(tries.value as string) as { n: number; since: number }) : { n: 0, since: 0 };
  const fresh = Date.now() - t.since < 15 * 60000;
  if (fresh && t.n >= 20) return "Too many tries. Wait 15 minutes.";
  const salt = randomBytes(16).toString("hex");
  await q`insert into app_config (key, value) select 'review', ${JSON.stringify({ salt, hash: scramble(code, salt), secret: randomBytes(32).toString("hex") })} where not exists (select 1 from app_config where key = 'review') on conflict (key) do nothing`;
  const g = (await readGate())!;
  if (!same(scramble(code, g.salt), g.hash)) {
    await q`insert into app_config (key, value) values ('review-tries', ${JSON.stringify({ n: fresh ? t.n + 1 : 1, since: fresh ? t.since : Date.now() })}) on conflict (key) do update set value = excluded.value`;
    return "That's not the passcode.";
  }
  (await cookies()).set(COOKIE, ticket(g), { path: "/", maxAge: DAYS * 86400, httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
  return null;
}
