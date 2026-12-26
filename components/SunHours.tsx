import type { Moment } from "@/lib/forecast";
import { clock, type Kind } from "@/lib/sun";

/** The sky half hour by half hour around the event: the sun's height, then cloud, rain and temperature. */
export default function SunHours({ moments, official, kind, tz }: { tz: string; moments: Moment[]; official: Date; kind: Kind }) {
  if (moments.length < 3) return null;
  const n = moments.length;
  const W = n * 48;
  const H = 104;
  const level = 74;
  const high = Math.max(...moments.map((m) => m.altitude), 4);
  const x = (t: number) => 24 + ((t - moments[0].time.getTime()) / 1800000) * 48;
  const y = (alt: number) => (alt >= 0 ? level - (alt / high) * 56 : level + Math.min(-alt, 14) * 1.7);
  const near = moments.reduce((best, m, i) => (Math.abs(m.time.getTime() - official.getTime()) < Math.abs(moments[best].time.getTime() - official.getTime()) ? i : best), 0);
  return (
    <div className="hours">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The sun ${kind === "sunset" ? "going down" : "coming up"} at ${clock(official, tz)}`}>
        {["#2A1A47", "#4A2260", "#872C62", "#C4414F", "#EC683B"].map((c, i) => (
          <rect key={c} y={[0, 24, 42, 56, 67][i]} width={W} height={H} fill={c} />
        ))}
        <rect y={level} width={W} height={H - level} fill="#17111F" />
        <path d={"M" + moments.map((m) => `${x(m.time.getTime()).toFixed(1)} ${y(m.altitude).toFixed(1)}`).join(" L")} fill="none" stroke="#FFF4E6" strokeWidth="1.5" strokeDasharray="1 6" strokeLinecap="round" />
        {moments.map((m) => (
          <circle key={m.time.getTime()} cx={x(m.time.getTime())} cy={y(m.altitude)} r={m.altitude > 0 ? 6.5 : 4} fill={m.altitude > 0 ? "#FFF0CF" : "#6B5A7C"} />
        ))}
      </svg>
      <table>
        <thead>
          <tr>{moments.map((m, i) => <th key={i} scope="col" className={i === near ? "now" : undefined}>{clock(m.time, tz)}</th>)}</tr>
        </thead>
        <tbody>
          <tr className="name"><th colSpan={n} scope="rowgroup">Cloud</th></tr>
          <tr>{moments.map((m, i) => <td key={i}><span className="col" aria-hidden="true"><i style={{ height: `${Math.max(4, m.cloud)}%` }} /></span>{m.cloud}%</td>)}</tr>
          <tr className="name"><th colSpan={n} scope="rowgroup">Chance of rain</th></tr>
          <tr>{moments.map((m, i) => <td key={i} className={m.rain >= 30 ? "wet" : undefined}>{m.rain}%</td>)}</tr>
          <tr className="name"><th colSpan={n} scope="rowgroup">Temperature</th></tr>
          <tr>{moments.map((m, i) => <td key={i}>{m.tempF}°</td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
