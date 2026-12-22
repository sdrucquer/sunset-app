import { NextResponse } from "next/server";
import { cleanMine } from "@/lib/mine";

export const dynamic = "force-dynamic";

const NAMES = ["home", "homeLabel", "pace", "kind", "onboarded"];

// Safari forgets settings a page saves by itself after a week. Setting them again from here makes them last.
export async function POST(req: Request) {
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const res = NextResponse.json({ ok: true });
  const base = { path: "/", maxAge: 31536000, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
  for (const n of NAMES) {
    const v = body[n];
    if (typeof v === "string" && v && v.length < 120) res.cookies.set(n, v, base);
  }
  const mine = cleanMine(body.mine);
  if (mine.length) res.cookies.set("mine", JSON.stringify(mine), { ...base, httpOnly: true });
  return res;
}
