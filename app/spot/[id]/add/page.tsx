import { notFound } from "next/navigation";
import AddPost from "@/components/AddPost";
import BackLink from "@/components/BackLink";
import { findSpot } from "@/lib/allSpots";

export default async function AddPage({ params }: { params: Promise<{ id: string }> }) {
  const spot = await findSpot((await params).id);
  // Photos of a "Just me" spot are added on its own page, and stay on the phone.
  if (!spot || spot.id.startsWith("mine-")) notFound();
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href={`/spot/${spot.id}`} label={`Back to ${spot.name}`} />
      <AddPost spotId={spot.id} spotName={spot.name} back={`/spot/${spot.id}`} list={spot.private ? spot.tag : undefined} />
    </main>
  );
}
