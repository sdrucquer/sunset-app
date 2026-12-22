import { notFound } from "next/navigation";
import AddPost from "@/components/AddPost";
import BackLink from "@/components/BackLink";
import { findPublicSpot } from "@/lib/allSpots";

export default async function AddPage({ params }: { params: Promise<{ id: string }> }) {
  const spot = await findPublicSpot((await params).id);
  if (!spot) notFound();
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href={`/spot/${spot.id}`} label={`Back to ${spot.name}`} />
      <AddPost spotId={spot.id} spotName={spot.name} back={`/spot/${spot.id}`} />
    </main>
  );
}
