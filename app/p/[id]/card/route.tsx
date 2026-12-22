import { inviteCard } from "@/lib/inviteCard";
import { planFor } from "@/lib/plan";
import { readPlan } from "@/lib/plans";
import { sunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const plan = await readPlan((await params).id);
  if (!plan?.spot) return new Response("Not found", { status: 404 });
  const day = sunDay(plan.spot.view, plan.kind, plan.date);
  return inviteCard({ plan: await planFor(plan.spot, day, plan.spot.park), spot: plan.spot, day });
}
