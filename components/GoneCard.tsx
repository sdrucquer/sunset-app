import Link from "next/link";

const MIN = 60000;
/** Around a sunset, from before the hills could take the sun until just after the official time. */
export const sunsetNow = (ridge: Date, official: Date, now: Date) => now.getTime() > ridge.getTime() - 25 * MIN && now.getTime() < official.getTime() + 20 * MIN;

export default function GoneCard({ spot }: { spot?: string }) {
  return (
    <Link href={`/gone${spot ? `?spot=${spot}` : ""}`} className="planrow asked">
      <span className="main">
        <span className="pick-name">Watching it now?</span>
        <span className="note">Tap the moment the sun goes. It makes the times right.</span>
      </span>
      <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 999, background: "linear-gradient(#FFF0CF 50%, #872C62 50%)" }} />
    </Link>
  );
}
