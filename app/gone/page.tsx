import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import SunGone from "@/components/SunGone";
import { mySpots, publicSpots } from "@/lib/allSpots";
import { distance } from "@/lib/geo";
import { readHome } from "@/lib/home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sun's gone" };

export default async function GonePage({ searchParams }: { searchParams: Promise<{ spot?: string }> }) {
  const [{ spot }, home, mine, all] = await Promise.all([searchParams, readHome(), mySpots(), publicSpots()]);
  // Your own spots first, then the nearest.
  const near = [...all].sort((a, b) => distance(home, a.view) - distance(home, b.view));
  const list = [...mine, ...near];
  const first = list.find((s) => s.id === spot);
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href={first ? `/spot/${first.id}` : "/"} label="Back" />
      <SunGone start={first?.id} spots={(first ? [first, ...list.filter((s) => s !== first)] : list).map((s) => ({ id: s.id, name: s.name }))} />
    </main>
  );
}
