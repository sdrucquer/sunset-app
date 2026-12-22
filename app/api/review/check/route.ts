import { NextResponse } from "next/server";
import { isOpen } from "@/lib/gate";
import { readReview } from "@/lib/review";
import { surveyAndKeep } from "@/lib/terrain";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Measures the hills around a suggested spot, one side at a time.
export async function POST(req: Request) {
  if (!(await isOpen())) return NextResponse.json({ error: "Enter the passcode first." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { id?: string; side?: string };
  const { suggestions, waiting } = await readReview();
  const view = suggestions.find((s) => s.id === b.id)?.view ?? waiting.find((c) => c.spot.id === b.id)?.spot.view;
  if (!view) return NextResponse.json({ error: "It has no pin." }, { status: 404 });
  const t = await surveyAndKeep(view, b.side === "east" ? "east" : "west");
  return t ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "The elevation service didn't answer. Try again in a few minutes." }, { status: 503 });
}
