import { zoneFor } from "@/lib/zone";
import type { Metadata } from "next";
import Link from "next/link";
import AfterForm from "@/components/AfterForm";
import BackLink from "@/components/BackLink";
import { findSpot } from "@/lib/allSpots";
import type { When } from "@/lib/next";
import { readStars } from "@/lib/stars";
import { dayWord, isYmd, parseKind, todayYmd } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "How was it?" };

export default async function AfterPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<When> }) {
  const [{ id }, { k, d }, stars] = await Promise.all([params, searchParams, readStars()]);
  const spot = await findSpot(id);
  const kind = parseKind(k) ?? "sunset";
  // Never about one that hasn't happened.
  const now = todayYmd(new Date(), spot && zoneFor(spot.view));
  const date = isYmd(d) && d <= now ? d : now;
  const today = date === now;
  const when = today ? (kind === "sunset" ? "Tonight" : "This morning") : `${dayWord(date)}’s ${kind}`;
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href="/" label="Back" />
      {spot ? (
        <AfterForm spot={{ id: spot.id, name: spot.name, list: spot.id.startsWith("list-") ? spot.tag : undefined }} kind={kind} date={date} when={when} score={stars.get(spot.id)} />
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          <h1 className="display h1">We can&rsquo;t find that spot.</h1>
          <p className="sub">It may have been taken out, or it&rsquo;s a private one that isn&rsquo;t on this phone.</p>
          <Link href="/" className="btn">See the next one</Link>
        </div>
      )}
    </main>
  );
}
