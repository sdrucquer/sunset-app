import { NextResponse } from "next/server";
import { cleanMine } from "@/lib/mine";

export const dynamic = "force-dynamic";

// Puts the phone's private spots in a cookie on that phone. Nothing is saved here.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { spots?: unknown } | null;
  const spots = cleanMine(body?.spots);
  const res = NextResponse.json({ ok: true, spots });
  res.cookies.set("mine", JSON.stringify(spots), { path: "/", maxAge: spots.length ? 31536000 : 0, sameSite: "lax", secure: process.env.NODE_ENV === "production", httpOnly: true });
  return res;
}
