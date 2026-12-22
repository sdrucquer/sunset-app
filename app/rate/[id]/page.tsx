import { notFound } from "next/navigation";
import RateForm from "@/components/RateForm";
import Sky from "@/components/Sky";
import { isYmd, parseKind, todayYmd } from "@/lib/sun";
import { loadSpotPlan, type When } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function RatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<When> }) {
  const { id } = await params;
  const { k, d } = await searchParams;
  // Without a date a rating is about today's, even once it is dark. Never one that hasn't happened.
  const date = isYmd(d) && d <= todayYmd() ? d : todayYmd();
  const data = await loadSpotPlan(id, { k: parseKind(k) ?? "sunset", d: date });
  if (!data) notFound();
  const { plan, spot } = data;

  return (
    <>
      <div className="hero" style={{ height: 200 }}>
        <Sky height={200} mood={plan.kind === "sunset" ? "dusk" : "sunrise"} />
      </div>
      <main className="body">
        <RateForm spotId={spot.id} spotName={spot.name} date={date} kind={plan.kind} predicted={plan.ridgeStr} />
      </main>
    </>
  );
}
