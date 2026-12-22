import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import ShareForm from "@/components/ShareForm";
import { loadSpotPlan, type When } from "@/lib/next";
import { dayWord, whenQuery } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Share" };

// One place for sharing: the app itself, or an invite to a spot on a given day.
export default async function SharePage({ searchParams }: { searchParams: Promise<When & { spot?: string }> }) {
  const { spot, ...when } = await searchParams;
  const data = spot ? await loadSpotPlan(spot, when) : null;
  const inRow = data ? dayWord(data.day.date).toLowerCase().replace(/^\w/, (c) => (/^(mon|tue|wed|thu|fri|sat|sun)/i.test(dayWord(data.day.date)) ? c.toUpperCase() : c)) : "";
  const q = data ? whenQuery(data.day) : "";
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 14 }}>
      <BackLink href={data ? `/spot/${data.spot.id}${q}` : "/"} label="Back" />
      <h1 className="display h1">{data ? `Invite someone to ${data.spot.name}` : "Share the app"}</h1>
      {data ? (
        <ShareForm
          path={`/invite/${data.spot.id}${q}`}
          picture={`/invite/${data.spot.id}/card${q}`}
          alt={`Invite card for ${data.spot.name}`}
          messages={[`Come watch the ${data.day.kind} with me ${inRow}?`, `${data.spot.name} ${inRow}. I'll bring the blanket.`, `The ${data.day.kind} looks worth it ${inRow}. You in?`]}
        />
      ) : (
        <ShareForm
          path="/welcome"
          picture="/share/card"
          alt="Picture of the app showing the next leave-by time"
          messages={["This tells you exactly when to leave to catch the sunset.", "We should go see more sunsets. This app picks the spot.", "Try this one with me?"]}
        />
      )}
    </main>
  );
}
