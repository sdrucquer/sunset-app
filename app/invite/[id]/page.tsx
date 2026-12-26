import Link from "next/link";
import { notFound } from "next/navigation";
import Sky from "@/components/Sky";
import type { Metadata } from "next";
import Directions from "@/components/Directions";
import { clockAp, dayLabel, parseKind, whenQuery } from "@/lib/sun";
import { cleanName } from "@/lib/share";
import { loadSpotPlan } from "@/lib/next";

type Query = { d?: string; k?: string; from?: string };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }): Promise<Metadata> {
  const { id } = await params;
  const { d, k, from } = await searchParams;
  const name = cleanName(from);
  const data = await loadSpotPlan(id, { d, k: parseKind(k) ?? "sunset" });
  if (!data) return {};
  const title = `${name ? `${name}: ` : ""}${data.plan.kind === "sunset" ? "Sunset" : "Sunrise"} at ${data.spot.name}, ${dayLabel(data.day.date)}`;
  const description = `Come watch the ${data.plan.kind} with me. Be at the trailhead by ${clockAp(data.plan.park, data.plan.tz)}.`;
  const image = `/invite/${id}/card${whenQuery(data.day)}`;
  return { title, description, openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

// What a friend sees from a share link. No account and no install needed.
export default async function InvitePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const { id } = await params;
  const { d, k, from } = await searchParams;
  const name = cleanName(from);
  const data = await loadSpotPlan(id, { d, k: parseKind(k) ?? "sunset" });
  if (!data) notFound();
  const { plan, spot, day } = data;
  const sunset = plan.kind === "sunset";

  return (
    <>
      <div className="hero" style={{ height: 290 }}>
        <Sky height={290} mood={sunset ? "tonight" : "sunrise"} />
        <span className="pill label" style={{ position: "absolute", left: 24, top: "calc(52px + env(safe-area-inset-top))", color: "#FFF4E6" }}>{name ? `${name} invited you` : "You're invited"}</span>
      </div>

      <main className="body">
        <span className="label">{dayLabel(day.date)}</span>
        <h1 className="display" style={{ fontSize: 28, lineHeight: "32px", marginTop: 6 }}>
          Come watch the {plan.kind} at {spot.name}.
        </h1>

        <div className="card lead stack" style={{ gap: 2, marginTop: 16 }}>
          <span className="label" style={{ fontSize: 11 }}>Be at the trailhead by</span>
          <span className="display gold" style={{ fontWeight: 800, fontSize: 52, lineHeight: "54px" }}>{clockAp(plan.park, plan.tz)}</span>
          <span className="note">
            {spot.parkAt.replace(/^the /, "The ")}, {spot.town}
          </span>
        </div>

        <ul style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 6, fontSize: 14, lineHeight: "20px" }}>
          <li className="row" style={{ gap: 10 }}>
            <strong className="gold" style={{ width: 56, flexShrink: 0 }}>{plan.hikeMin} min</strong>
            {spot.walkWord} up to the view
          </li>
          <li className="row" style={{ gap: 10 }}>
            <strong className="gold" style={{ width: 56, flexShrink: 0 }}>{sunset ? plan.ridgeStr : plan.atViewStr}</strong>
            {sunset ? "the sun meets the skyline" : "first color"}
          </li>
          <li className="row" style={{ gap: 10 }}>
            <strong className="gold" style={{ width: 56, flexShrink: 0 }}>{sunset ? plan.twilightStr : plan.ridgeStr}</strong>
            {sunset ? "dark, so bring a light" : "the sun clears the skyline"}
          </li>
        </ul>

        <div style={{ marginTop: 18 }}>
          <Directions query={spot.mapsQuery} />
        </div>
        <Link href="/welcome" className="btn ghost" style={{ marginTop: 10, fontSize: 15 }}>
          Get the app
        </Link>
        <p className="note" style={{ textAlign: "center", marginTop: 10 }}>No account needed to join in.</p>
      </main>
    </>
  );
}
