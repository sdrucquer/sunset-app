import { dbConfigured, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id) || !dbConfigured()) return new Response("Not found", { status: 404 });
  const rows = await sql()`select photo from spot_posts where id = ${id} and not hidden and photo is not null`.catch(() => []);
  if (!rows.length) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(rows[0].photo as string, "base64"), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
}
