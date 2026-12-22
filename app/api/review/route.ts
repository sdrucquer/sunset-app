import { NextResponse } from "next/server";
import { forgetApproved } from "@/lib/allSpots";
import { CANDIDATES } from "@/lib/candidates";
import { sql } from "@/lib/db";
import { isOpen, unlock } from "@/lib/gate";
import { readReview, suggestionToSpot } from "@/lib/review";
import type { Spot } from "@/lib/spots";

export const dynamic = "force-dynamic";

type Body = { do?: string; code?: string; id?: string; name?: string; blurb?: string; open?: boolean; hike?: boolean };
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const b = ((await req.json().catch(() => null)) ?? {}) as Body;
  try {
    if (b.do === "unlock") {
      const err = await unlock(String(b.code ?? ""));
      return err ? no(err, 401) : NextResponse.json({ ok: true });
    }
    if (!(await isOpen())) return no("Enter the passcode first.", 401);
    const q = sql();
    const id = String(b.id ?? "");
    const publish = (s: Spot) => q`insert into approved_spots (id, data) values (${s.id}, ${JSON.stringify(s)}) on conflict (id) do update set data = excluded.data`;
    const mark = (status: string) => q`insert into candidate_status (id, status) values (${id}, ${status}) on conflict (id) do update set status = excluded.status, updated_at = now()`;

    if (b.do === "approve" || b.do === "pass") {
      const c = CANDIDATES.find((x) => x.spot.id === id);
      if (!c) return no("That one isn't on the list any more.", 404);
      if (b.do === "approve") await publish(c.spot);
      await mark(b.do === "approve" ? "approved" : "passed");
    } else if (b.do === "approve-suggestion" || b.do === "pass-suggestion") {
      const s = (await readReview()).suggestions.find((x) => x.id === id);
      if (!s) return no("That one isn't on the list any more.", 404);
      if (b.do === "approve-suggestion") {
        if (!s.view) return no("It needs a pin first. Add it again with a pin on the map.");
        const name = String(b.name ?? "").trim().slice(0, 60);
        const blurb = String(b.blurb ?? "").trim().slice(0, 240);
        if (!name || !blurb) return no("Give it a name and one line about it.");
        await publish(suggestionToSpot(s, { name, blurb, open: b.open === true, hike: b.hike === true }));
      }
      await q`update spot_suggestions set status = ${b.do === "approve-suggestion" ? "approved" : "passed"} where id = ${id}`;
    } else if (b.do === "remove") {
      await q`delete from approved_spots where id = ${id}`;
      await q`delete from candidate_status where id = ${id}`;
    } else return no("Nothing to do.");
    forgetApproved();
    return NextResponse.json({ ok: true });
  } catch {
    return no("That didn't save. Try again in a minute.", 500);
  }
}
