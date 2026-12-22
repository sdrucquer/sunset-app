import type { Stars as Score } from "@/lib/stars";
import PlaceSun from "./PlaceSun";

/** What people think of the place, lit up like stars, or nothing until someone has rated it. */
export default function Stars({ score, size = 13 }: { score?: Score; size?: number }) {
  if (!score) return null;
  return (
    <span className="starline" style={{ fontSize: size }} role="img" aria-label={`${score.avg.toFixed(1)} out of 5 from ${score.count} ${score.count === 1 ? "person" : "people"}`}>
      {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= Math.round(score.avg) ? "" : "off"}><PlaceSun level={n} size={size + 3} /></span>)}
      <b>{score.avg.toFixed(1)}</b><i>({score.count})</i>
    </span>
  );
}
