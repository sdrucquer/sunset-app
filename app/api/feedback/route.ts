import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Body = { message?: string; name?: string; screen?: string; deviceId?: string };

export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Feedback can't be saved on this build yet." }, { status: 503 });
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const message = (body.message ?? "").trim().slice(0, 4000);
  if (!message) return NextResponse.json({ error: "Write a few words first." }, { status: 400 });
  try {
    await ensureSchema();
    await sql()`insert into feedback (message, name, screen, device_id)
      values (${message}, ${(body.name ?? "").trim().slice(0, 80) || null}, ${(body.screen ?? "").slice(0, 200) || null}, ${(body.deviceId ?? "").slice(0, 64) || null})`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save your feedback. Try again in a minute." }, { status: 500 });
  }
}
