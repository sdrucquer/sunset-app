import { notFound } from "next/navigation";
import RateForm from "@/components/RateForm";
import Sky from "@/components/Sky";
import { TZ } from "@/lib/sun";
import { loadSpotPlan } from "@/lib/tonight";

export const dynamic = "force-dynamic";

function todayYmd(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export default async function RatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A rating is always about today's sunset, even once it is dark.
  const date = todayYmd();
  const data = await loadSpotPlan(id, date);
  if (!data) notFound();
  const { plan, spot } = data;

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
