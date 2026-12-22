"use client";

import { spanWords, useMinutesUntil } from "./Countdown";

/** The big "leave in 25 min". Hours away it shows the clock time; past the planned time it counts down what is left before the sun would be missed. */
export default function LeaveIn({ leaveIso, lastIso, time, startMin, lastMin, home }: { leaveIso: string; lastIso: string; time: string; startMin: number; lastMin: number; home: boolean }) {
  const left = useMinutesUntil(leaveIso) ?? startMin;
  const spare = useMinutesUntil(lastIso) ?? lastMin;
  const go = home ? "Head out" : "Leave";
  const [label, figure, after] =
    left >= 120 ? [`${go} by`, time, ""]
    : left > 0 ? [`${go} in`, spanWords(left), `by ${time}`]
    : spare > 0 ? [`${go}`, "Now", `${spanWords(spare)} left to make it`]
    : ["Too late for this one", time, ""];
  return (
    <span className="leavein" aria-live="polite">
      <span className="label">{label}</span>
      <strong>{figure}</strong>
      {after && <span className="note">{after}</span>}
    </span>
  );
}
