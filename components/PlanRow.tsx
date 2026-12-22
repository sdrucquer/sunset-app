import Link from "next/link";
import type { SunPlan } from "@/lib/plans";
import { dayLabel, dayWord } from "@/lib/sun";
import Faces, { nameList } from "./Faces";

/** One plan in a list: the day, the spot, who's in. */
export default function PlanRow({ plan, me }: { plan: SunPlan; me: string }) {
  const mine = plan.guests.find((g) => g.id === me)?.answer;
  const going = plan.guests.filter((g) => g.answer === "in");
  const w = dayWord(plan.date);
  const day = w === "Today" ? (plan.kind === "sunset" ? "Tonight" : "This morning") : w === "Tomorrow" ? w : dayLabel(plan.date);
  return (
    <Link href={`/p/${plan.id}`} className={`planrow${mine === "asked" ? " asked" : ""}`}>
      <span className="main">
        <span className="label" style={{ fontSize: 11, color: "#FFC56B" }}>{mine === "asked" ? `${plan.ownerName} asked you · ${day}` : `${day}${plan.kind === "sunrise" ? " · sunrise" : ""}${mine === "maybe" ? " · maybe" : ""}`}</span>
        <span className="pick-name">{plan.spotName}</span>
        <span className="note">{going.length === 1 && going[0].id === me ? "Just you so far" : `${nameList(going, me)} ${going.length === 1 && going[0].id !== me ? "is" : "are"} in`}</span>
      </span>
      <Faces people={going} size={36} max={3} />
    </Link>
  );
}
