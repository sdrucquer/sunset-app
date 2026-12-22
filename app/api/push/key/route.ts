import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { getVapid } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!dbConfigured()) {
    return NextResponse.json({ error: "Alerts aren't switched on for this build yet." }, { status: 503 });
  }
  try {
    const { publicKey } = await getVapid();
    return NextResponse.json({ publicKey });
  } catch {
    return NextResponse.json({ error: "Couldn't reach the alert service. Try again in a minute." }, { status: 500 });
  }
}
