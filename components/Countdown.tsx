"use client";

import { useEffect, useState } from "react";

function minutesUntil(iso: string): number {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60000);
}

/** Minutes until a moment, refreshed while the screen is open. */
export function useMinutesUntil(iso: string): number | null {
  const [mins, setMins] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMins(minutesUntil(iso));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [iso]);
  return mins;
}

export function LeaveCountdown({ leaveIso, ridgeIso, spotName, leaveStr }: { leaveIso: string; ridgeIso: string; spotName: string; leaveStr: string }) {
  const toLeave = useMinutesUntil(leaveIso);
  const toRidge = useMinutesUntil(ridgeIso);
  let label = `${spotName} · leave in`;
  let figure = "–";
  let unit = "minutes";
  if (toLeave !== null && toRidge !== null) {
    if (toLeave >= 120) {
      // Hours away: show the clock time, not a huge minute count.
      label = `${spotName} · leave at`;
      figure = leaveStr;
      unit = `in ${Math.floor(toLeave / 60)} h ${toLeave % 60} min`;
    } else if (toLeave > 0) {
      figure = String(toLeave);
      unit = toLeave === 1 ? "minute" : "minutes";
    } else if (toRidge > 0) {
      label = `${spotName} · leave now`;
      figure = String(-toLeave);
      unit = toLeave === 0 ? "it's time to go" : "minutes behind, still worth it";
    } else {
      label = `${spotName}`;
      figure = "–";
      unit = "the sun has set here";
    }
  }
  return (
    <div aria-live="polite">
      <span className="label" style={{ color: "#E2D2E8" }}>{label}</span>
      <div className="big-number" style={{ marginTop: 10 }}>{figure}</div>
      <div className="display" style={{ fontSize: 22, lineHeight: "26px", marginTop: 10 }}>{unit}</div>
    </div>
  );
}

export function TrailCountdown({ ridgeIso, hikeMin, ridgeStr }: { ridgeIso: string; hikeMin: number; ridgeStr: string }) {
  const toRidge = useMinutesUntil(ridgeIso);
  if (toRidge === null) return <p className="sub">Checking the time…</p>;
  if (toRidge > 180) return <p className="sub">The sun meets the ridge at {ridgeStr}. Allow {hikeMin} minutes for the walk up.</p>;
  if (toRidge <= 0) return <p className="sub">The sun has already met the ridge. The afterglow can still be worth the walk.</p>;
  const spare = toRidge - hikeMin;
  return (
    <p className="sub" aria-live="polite">
      The sun meets the ridge in {toRidge} min.{" "}
      {spare >= 0 ? (
        <>
          You have <strong className="gold">{spare} {spare === 1 ? "minute" : "minutes"} to spare</strong>.
        </>
      ) : (
        <>
          You&rsquo;re <strong className="gold">{-spare} {spare === -1 ? "minute" : "minutes"} behind</strong>, so keep a steady pace.
        </>
      )}
    </p>
  );
}
