import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { hideFriend, linkPhone, makeCode, me, rename, takeCode } from "@/lib/people";

export const dynamic = "force-dynamic";
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!dbConfigured()) return no("That isn't switched on for this build yet.", 503);
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  try {
    if (b.do === "use-code") {
      const p = await takeCode(b.code);
      if (!p) return no("That code didn't work. Codes last ten minutes and work once.");
      await linkPhone(p, b.endpoint);
      return NextResponse.json({ ok: true, name: p.name });
    }
    const who = await me();
    if (!who) return b.do === "phone" ? NextResponse.json({ ok: true }) : no("We don't know this phone yet. Join a plan or a list first.", 401);
    if (b.do === "phone") await linkPhone(who, b.endpoint);
    else if (b.do === "name") {
      if (!(await rename(who, b.name))) return no("Type a name first.");
    } else if (b.do === "code") return NextResponse.json({ ok: true, code: await makeCode(who) });
    else if (b.do === "hide") await hideFriend(who, b.id);
    else return no("Bad request.");
    return NextResponse.json({ ok: true });
  } catch {
    return no("That didn't save. Try again in a minute.", 500);
  }
}
