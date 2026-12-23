import Link from "next/link";
import PlaceSun from "./PlaceSun";
import type { Out } from "@/lib/outings";
import { dayWord, todayYmd } from "@/lib/sun";

/** On the home screen after a trip, until it's answered. */
export default function AfterCard({ out, name, now }: { out: Out; name: string; now: Date }) {
  const when = out.date === todayYmd(now) ? (out.kind === "sunset" ? "Tonight" : "This morning") : out.kind === "sunset" ? "Last night" : dayWord(out.date, "long", now);
  return (
    <Link href={`/after/${out.id}?k=${out.kind}&d=${out.date}`} className="planrow asked">
      <span className="main">
        <span className="pick-name">How was it?</span>
        <span className="note">{when} at {name}. Rate the sky, add a photo.</span>
      </span>
      <PlaceSun level={4} size={44} />
    </Link>
  );
}
