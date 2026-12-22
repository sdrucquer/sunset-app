import { notFound } from "next/navigation";
import RateForm from "@/components/RateForm";
import Sky from "@/components/Sky";
import { readHome } from "@/lib/home";
import { planFor } from "@/lib/plan";
import { getSpot } from "@/lib/spots";
import { TZ, nextSunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

function todayYmd(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export default async function RatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const spot = getSpot(id);
  if (!spot) notFound();
  // A rating is always about today's sunset, even once it is dark.
  const date = todayYmd();
  const plan = planFor(spot, nextSunDay(await readHome(), new Date(), date));

  return (
    <>
      <div className="hero" style={{ height: 200 }}>
        <Sky height={200} mood="dusk" />
      </div>
      <main className="body">
        <RateForm spotId={spot.id} spotName={spot.name} date={date} predicted={plan.ridgeStr} />
      </main>
    </>
  );
}
