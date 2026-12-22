import { horizonAt, sunAt, type Horizon } from "@/lib/horizon";
import type { LatLon } from "@/lib/geo";

const MIN = 60000;

/**
 * The real view toward the sunset at a spot: the hills from elevation data, a
 * dashed line for the tree allowance, and the sun's actual path that evening.
 */
export default function Skyline({ horizon, at, sunset, hidden, trees }: { horizon: Horizon; at: LatLon; sunset: Date; hidden: Date; trees: number }) {
  const W = 314;
  const H = 150;
  const base = 132;
  const lead = Math.max(45, (sunset.getTime() - hidden.getTime()) / MIN + 25);
  const path = Array.from({ length: 25 }, (_, i) => sunAt(new Date(sunset.getTime() - lead * MIN * (1 - i / 24)), at));
  const end = sunAt(new Date(Math.max(sunset.getTime(), hidden.getTime())), at);
  const stop = sunAt(hidden, at);
  const azMin = path[0].azimuth - 3;
  const azMax = end.azimuth + 6;
  const top = Math.max(path[0].altitude + 1, 6);
  const x = (az: number) => ((az - azMin) / (azMax - azMin)) * W;
  const y = (alt: number) => base - (alt / top) * (base - 8);
  const azs = Array.from({ length: 41 }, (_, i) => azMin + ((azMax - azMin) * i) / 40);
  const ground = (extra: number) => azs.map((az) => `${x(az).toFixed(1)} ${y(horizonAt(horizon, az) + extra).toFixed(1)}`).join(" L");
  const line = (pts: { altitude: number; azimuth: number }[]) => "M" + pts.map((p) => `${x(p.azimuth).toFixed(1)} ${y(p.altitude).toFixed(1)}`).join(" L");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The hills toward the sunset at this spot, with the sun's path meeting them" style={{ display: "block", width: "100%", borderRadius: 10 }}>
      {["#4A2260", "#872C62", "#C4414F", "#EC683B", "#FFC56B"].map((c, i) => (
        <rect key={c} y={[0, 50, 78, 100, 118][i]} width={W} height={H} fill={c} />
      ))}
      <path d={line(path)} fill="none" stroke="#FFF4E6" strokeWidth="1.5" strokeDasharray="1 6" strokeLinecap="round" />
      <circle cx={x(stop.azimuth)} cy={y(stop.altitude)} r="9" fill="#FFF0CF" />
      <path d={`M0 ${H} L${ground(0)} L${W} ${H}Z`} fill="#17111F" />
      {trees > 0 && <path d={`M${ground(trees)}`} fill="none" stroke="#17111F" strokeWidth="1.5" strokeDasharray="4 3" />}
    </svg>
  );
}
