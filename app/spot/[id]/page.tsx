import Link from "next/link";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import InviteButton from "@/components/InviteButton";
import TestNote from "@/components/TestNote";
import { readHome } from "@/lib/home";
import { planFor } from "@/lib/plan";
import { getSpot } from "@/lib/spots";
import { nextSunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

export default async function SpotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const spot = getSpot(id);
  if (!spot) notFound();
  const sun = nextSunDay(await readHome());
  const plan = planFor(spot, sun);
  const early = spot.ridgeEarlyMin;

  return (
    <>
      <div className="hero" style={{ height: 232, background: "#3A2350" }}>
        <BackLink href="/" label="Back to the three picks" />
        <span className="note" style={{ position: "absolute", left: 0, right: 0, bottom: 18, textAlign: "center", color: "#E2D2E8" }}>
          Photo from this spot coming soon
        </span>
      </div>

      <main className="body" style={{ gap: 12 }}>
        <div className="stack" style={{ gap: 6 }}>
          <span className="tag">{spot.tag}</span>
          <h1 className="display h1">{spot.name}</h1>
          <p className="note">
            {spot.driveMin} min drive · {spot.hikeMin} min {spot.walkWord} · {spot.access}
          </p>
        </div>

        <section className="card stack" style={{ gap: 10, borderColor: "transparent" }} aria-label="When the sun disappears here">
          <svg viewBox="0 0 314 84" role="img" aria-label="The sun meets the ridge before the official sunset" style={{ display: "block", width: "100%", borderRadius: 10 }}>
            <rect width="314" height="30" fill="#4A2260" />
            <rect y="30" width="314" height="18" fill="#872C62" />
            <rect y="48" width="314" height="14" fill="#EC683B" />
            <rect y="62" width="314" height="22" fill="#FFC56B" />
            <path d="M118 8 L182 46" fill="none" stroke="#FFF4E6" strokeWidth="1.5" strokeDasharray="1 6" strokeLinecap="round" />
            <circle cx="190" cy="51" r="10" fill="#FFF0CF" />
            <path d="M0 68 L48 58 L100 66 L152 46 L204 62 L256 52 L314 64 L314 84 L0 84Z" fill="#3A2350" />
            <circle cx="230" cy="77" r="7" fill="none" stroke="#FFF4E6" strokeWidth="1.5" strokeDasharray="2 3" />
          </svg>
          <div className="row" style={{ gap: 16, fontSize: 13 }}>
            <span>
              <strong className="gold">{plan.ridgeStr}</strong> here
            </span>
            <span className="note">{plan.sunsetStr} official</span>
          </div>
          <p className="note">
            A ridge to the west hides the sun about {early} minutes early. The times below allow for it.
          </p>
        </section>

        <ol className="timeline">
          <li>
            <span className="t">{plan.leaveStr}</span>
            <span className="dot" />
            <span className="what">Leave home</span>
          </li>
          <li>
            <span className="t">{plan.parkStr}</span>
            <span className="dot" />
            <span className="what">Park at {spot.parkAt}</span>
          </li>
          <li>
            <span className="t">{plan.atViewStr}</span>
            <span className="dot" />
            <span className="what">At the view, 10 minutes early</span>
          </li>
          <li className="key">
            <span className="t">{plan.ridgeStr}</span>
            <span className="dot" />
            <span className="what">The sun meets the ridge</span>
          </li>
          <li className="last">
            <span className="t">{plan.darkStr}</span>
            <span className="dot" />
            <span className="what">Dark. Bring a light</span>
          </li>
        </ol>

        <div className="row" style={{ gap: 10 }}>
          <Link href={`/leave/${spot.id}`} className="btn" style={{ flex: 1 }}>
            I&rsquo;m going
          </Link>
          <InviteButton spotId={spot.id} spotName={spot.name} date={sun.date} />
        </div>
        <TestNote />
      </main>
    </>
  );
}
