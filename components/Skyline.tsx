import { horizonAt, sunAt, type Horizon } from "@/lib/horizon";
import type { LatLon } from "@/lib/geo";
import type { Kind } from "@/lib/sun";

const MIN = 60000;

/**
 * The real view toward the sun at a spot: the hills from elevation data, a
 * dashed line for our tree guess, and the sun's actual path that day.
 */
export default function Skyline({ horizon, at, official, edge, kind, hero = false }: { hero?: boolean; horizon: Horizon; at: LatLon; official: Date; edge: Date; kind: Kind }) {
  const W = hero ? 390 : 314;
  const H = hero ? 250 : 150;
  const base = hero ? 196 : 132;
  const headroom = hero ? 74 : 8;
  const span = Math.max(45, Math.abs(official.getTime() - edge.getTime()) / MIN + 25) * MIN;
  const from = kind === "sunset" ? official.getTime() - span : Math.min(official.getTime(), edge.getTime());
  const to = kind === "sunset" ? Math.max(official.getTime(), edge.getTime()) : official.getTime() + span;
  const path = Array.from({ length: 25 }, (_, i) => sunAt(new Date(from + ((to - from) * i) / 24), at));
  const stop = sunAt(edge, at);
  // Leave a little more room on the side the sun is heading from the horizon.
  const azMin = path[0].azimuth - (kind === "sunset" ? 3 : 6);
  const azMax = path[24].azimuth + (kind === "sunset" ? 6 : 3);
  const top = Math.max(path[0].altitude, path[24].altitude, 5) + 1;
  const x = (az: number) => ((az - azMin) / (azMax - azMin)) * W;
  const y = (alt: number) => base - (alt / top) * (base - headroom);
  const azs = Array.from({ length: 41 }, (_, i) => azMin + ((azMax - azMin) * i) / 40);
  const ground = (line: number[]) => azs.map((az) => `${x(az).toFixed(1)} ${y(horizonAt(horizon, az, line)).toFixed(1)}`).join(" L");
  const line = (pts: { altitude: number; azimuth: number }[]) => "M" + pts.map((p) => `${x(p.azimuth).toFixed(1)} ${y(p.altitude).toFixed(1)}`).join(" L");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The hills toward the sun at this spot, with the sun's path meeting them" preserveAspectRatio="xMidYMax slice" style={hero ? undefined : { display: "block", width: "100%", borderRadius: 10 }}>
      {["#4A2260", "#872C62", "#C4414F", "#EC683B", "#FFC56B"].map((c, i) => (
        <rect key={c} y={[0, 0.38, 0.59, 0.76, 0.89][i] * base} width={W} height={H} fill={c} />
      ))}
      <path d={line(path)} fill="none" stroke="#FFF4E6" strokeWidth="1.5" strokeDasharray="1 6" strokeLinecap="round" />
      <circle cx={x(stop.azimuth)} cy={y(stop.altitude)} r={hero ? 17 : 9} fill="#FFF0CF" />
      {hero && <path d={`M0 ${H} L${ground(horizon.wooded)} L${W} ${H}Z`} fill="#3A2350" />}
      <path d={`M0 ${H} L${ground(horizon.angles)} L${W} ${H}Z`} fill="#17111F" />
      {!hero && <path d={`M${ground(horizon.wooded)}`} fill="none" stroke="#17111F" strokeWidth="1.5" strokeDasharray="4 3" />}
    </svg>
  );
}
