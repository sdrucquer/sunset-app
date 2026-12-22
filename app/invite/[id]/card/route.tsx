import { inviteCard } from "@/lib/inviteCard";
import { loadSpotPlan } from "@/lib/next";
import { parseKind } from "@/lib/sun";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(req.url).searchParams;
  const data = await loadSpotPlan(id, { d: query.get("d") ?? undefined, k: parseKind(query.get("k")) ?? "sunset" });
  return data ? inviteCard(data) : new Response("Not found", { status: 404 });
}
