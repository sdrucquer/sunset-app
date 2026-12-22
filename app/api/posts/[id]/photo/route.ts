import { dbConfigured, sql } from "@/lib/db";
import { canSeePost } from "@/lib/posts";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id) || !dbConfigured()) return new Response("Not found", { status: 404 });
  const rows = await sql()`select photo, spot_id from spot_posts where id = ${id} and not hidden and photo is not null`.catch(() => []);
  if (!rows.length || !(await canSeePost(rows[0].spot_id as string))) return new Response("Not found", { status: 404 });
  // A list's photos must never sit in a shared cache, where anyone could be handed them.
  const cache = (rows[0].spot_id as string).startsWith("list-") ? "private, max-age=300" : "public, max-age=3600, s-maxage=3600";
  return new Response(Buffer.from(rows[0].photo as string, "base64"), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": cache } });
}
