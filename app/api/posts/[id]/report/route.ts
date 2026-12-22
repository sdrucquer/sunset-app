import { NextResponse } from "next/server";
import { dbConfigured, sql } from "@/lib/db";
import { canSeePost } from "@/lib/posts";

export const dynamic = "force-dynamic";

// During the beta one report takes a post down. It stays in the database so it can be looked at and put back.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id) || !dbConfigured()) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const [row] = await sql()`select spot_id from spot_posts where id = ${id}`;
    if (!row || !(await canSeePost(row.spot_id as string))) return NextResponse.json({ error: "Not found." }, { status: 404 });
    await sql()`update spot_posts set hidden = true where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't send that. Try again in a minute." }, { status: 500 });
  }
}
