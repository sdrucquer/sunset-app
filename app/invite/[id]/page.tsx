import Link from "next/link";
import { notFound } from "next/navigation";
import Sky from "@/components/Sky";
import type { Metadata } from "next";
import { mapsLink } from "@/lib/spots";
import { dayLabel, isYmd } from "@/lib/sun";
import { loadSpotPlan } from "@/lib/tonight";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ d?: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { d } = await searchParams;
  const data = await loadSpotPlan(id, isYmd(d) ? d : undefined);
  if (!data) return {};
  const title = `Sunset at ${data.spot.name}: be there by ${data.plan.parkStr}`;
  const description = `Come watch the sunset with me. Be at the trailhead by ${data.plan.parkStr}; the sun goes at ${data.plan.ridgeStr}.`;
  const image = `/invite/${id}/card${isYmd(d) ? `?d=${d}` : ""}`;
  return { title, description, openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

// What a friend sees from a share link. No account and no install needed.
export default async function InvitePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ d?: string }> }) {
  const { id } = await params;
  const { d } = await searchParams;
  const data = await loadSpotPlan(id, isYmd(d) ? d : undefined);
  if (!data) notFound();
  const { plan, spot, sun } = data;

  return (
    <>
      <div className="hero" style={{ height: 290 }}>
        <Sky height={290} mood="tonight" />
        <span className="pill label" style={{ position: "absolute", left: 24, top: "calc(52px + env(safe-area-inset-top))", color: "#FFF4E6" }}>You&rsquo;re invited</span>
      </div>

      <main className="body">
        <span className="label">{dayLabel(sun.date)}</span>
        <h1 className="display" style={{ fontSize: 28, lineHeight: "32px", marginTop: 6 }}>
          Come watch the sunset at {spot.name}.
        </h1>

        <div className="card lead stack" style={{ gap: 2, marginTop: 16 }}>
          <span className="label" style={{ fontSize: 11 }}>Be at the trailhead by</span>
          <span className="display gold" style={{ fontWeight: 800, fontSize: 52, lineHeight: "54px" }}>{plan.parkStr}</span>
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
            <strong className="gold" style={{ width: 56, flexShrink: 0 }}>{plan.ridgeStr}</strong>
            the sun meets the skyline
          </li>
          <li className="row" style={{ gap: 10 }}>
            <strong className="gold" style={{ width: 56, flexShrink: 0 }}>{plan.darkStr}</strong>
            dark, so bring a light
          </li>
        </ul>

        <a href={mapsLink(spot)} className="btn" style={{ marginTop: 18 }}>
          Open directions
        </a>
        <Link href="/setup" className="btn ghost" style={{ marginTop: 10, fontSize: 15 }}>
          Get sunset alerts like this
        </Link>
        <p className="note" style={{ textAlign: "center", marginTop: 10 }}>No account needed to join in.</p>
      </main>
    </>
  );
}
