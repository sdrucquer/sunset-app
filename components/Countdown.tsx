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

export function spanWords(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "in 3 h 20 min", kept up to date. `startMin` is the server's count, so nothing jumps on load. */
export function InTime({ iso, startMin }: { iso: string; startMin: number }) {
  const mins = useMinutesUntil(iso) ?? startMin;
  if (mins > 0) return <>in {spanWords(mins)}</>;
  return <>{mins > -2 ? "right now" : `${spanWords(-mins)} ago`}</>;
}

export function LeaveCountdown({ leaveIso, ridgeIso, spotName, leaveStr, kind, there = false }: { leaveIso: string; ridgeIso: string; spotName: string; leaveStr: string; kind: "sunset" | "sunrise"; there?: boolean }) {
  const toLeave = useMinutesUntil(leaveIso);
  const toRidge = useMinutesUntil(ridgeIso);
  const go = there ? "head out" : "leave";
  let label = `${spotName} · ${go} in`;
  let figure = "–";
  let unit = "minutes";
  if (toLeave !== null && toRidge !== null) {
    if (toLeave >= 120) {
      // Hours away: show the clock time, not a huge minute count.
      label = `${spotName} · ${go} at`;
      figure = leaveStr;
      unit = `in ${Math.floor(toLeave / 60)} h ${toLeave % 60} min`;
    } else if (toLeave > 0) {
      figure = String(toLeave);
      unit = toLeave === 1 ? "minute" : "minutes";
    } else if (toRidge > 0) {
      label = `${spotName} · ${go} now`;
      figure = String(-toLeave);
      unit = toLeave === 0 ? "it's time to go" : "minutes behind, still worth it";
    } else {
      label = `${spotName}`;
      figure = "–";
      unit = kind === "sunset" ? "the sun has set here" : "the sun is up here";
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

export function TrailCountdown({ ridgeIso, atViewIso, hikeMin, ridgeStr, kind }: { ridgeIso: string; atViewIso: string; hikeMin: number; ridgeStr: string; kind: "sunset" | "sunrise" }) {
  const toRidge = useMinutesUntil(ridgeIso);
  const toView = useMinutesUntil(atViewIso);
  if (toRidge === null || toView === null) return <p className="sub">Checking the time…</p>;
  const sunrise = kind === "sunrise";
  if (toRidge > 180) return <p className="sub">The sun {sunrise ? "clears" : "meets"} the skyline at {ridgeStr}. Allow {hikeMin} minutes for the walk up.</p>;
  if (toRidge <= 0) return <p className="sub">{sunrise ? "The sun is up here already. The low light can still be worth the walk." : "The sun has already met the skyline. The afterglow can still be worth the walk."}</p>;
  // For a sunset, be there before the sun goes. For a sunrise, be there for the first color.
  const spare = (sunrise ? toView : toRidge) - hikeMin;
  return (
    <p className="sub" aria-live="polite">
      {sunrise && toView > 0 ? `First color in about ${toView} min.` : `The sun ${sunrise ? "clears" : "meets"} the skyline in ${toRidge} min.`}{" "}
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
