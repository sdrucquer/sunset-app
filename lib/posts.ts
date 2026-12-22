import { findSpot } from "./allSpots";
import { dbConfigured, ensureSchema, sql } from "./db";

export type Post = { id: string; rating: string | null; words: string | null; name: string | null; hasPhoto: boolean; when: string };

export const POST_WORDS: Record<string, string> = { dud: "Dud", good: "Good", great: "Great", magic: "Magic" };

/** Photos and reviews people have left for a spot, newest first. Empty if they can't be read. */
export async function readPosts(spotId: string): Promise<Post[]> {
  if (!dbConfigured()) return [];
  try {
    const rows = await sql()`select id, rating, words, name, photo is not null as has_photo, created_at from spot_posts where spot_id = ${spotId} and not hidden order by created_at desc limit 30`;
    return rows.map((r) => ({ id: String(r.id), rating: r.rating as string | null, words: r.words as string | null, name: r.name as string | null, hasPhoto: Boolean(r.has_photo), when: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" }).format(new Date(r.created_at as string)) }));
  } catch {
    // The table is made on first use.
    await ensureSchema().catch(() => {});
    return [];
  }
}

/** Anyone can see a public spot's posts. A shared list's are only for the people in it. */
export const canSeePost = async (spotId: string): Promise<boolean> => !spotId.startsWith("list-") || Boolean(await findSpot(spotId));
