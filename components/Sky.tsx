// The paper-cut dusk sky: flat colour bands, ridge silhouettes, and the sun.
// Drawn at 390 wide; it scales to the phone and keeps the horizon at the bottom.

type Props = {
  height: number;
  /** tonight: sun on the ridge. leave: sun still up, with its path. dusk: after sunset. */
  mood?: "tonight" | "leave" | "dusk" | "sunrise";
  label?: string;
};

const BANDS = ["#2A1A47", "#4A2260", "#872C62", "#C4414F", "#EC683B", "#F7953F", "#FFC56B"];
const DAWN = ["#1E2350", "#3A2F6B", "#6E3F7E", "#B5536F", "#E87B5A", "#F9A857", "#FFD98A"];
const DUSK = ["#1F1538", "#2A1A47", "#4A2260", "#872C62", "#C4414F", "#EC683B"];

export default function Sky({ height, mood = "tonight", label }: Props) {
  const h = height;
  const colours = mood === "dusk" ? DUSK : mood === "sunrise" ? DAWN : BANDS;
  // Band tops as fractions of the height, tightening toward the horizon.
  // The top band is deep enough to run behind the phone's clock and the headline without a seam between them.
  const tops = mood === "dusk" ? [0, 0.44, 0.65, 0.79, 0.87, 0.93] : [0, 0.52, 0.63, 0.72, 0.8, 0.86, 0.91];
  const ridgeFar = `M0 ${h - 34} L52 ${h - 52} L112 ${h - 40} L170 ${h - 64} L226 ${h - 46} L280 ${h - 60} L336 ${h - 42} L390 ${h - 56} L390 ${h} L0 ${h}Z`;
  const ridgeNear = `M0 ${h - 10} L70 ${h - 28} L130 ${h - 16} L196 ${h - 36} L250 ${h - 20} L312 ${h - 32} L390 ${h - 14} L390 ${h} L0 ${h}Z`;
  return (
    <svg viewBox={`0 0 390 ${h}`} preserveAspectRatio="xMidYMax slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {colours.map((c, i) => {
        const y = Math.round(tops[i] * h);
        const next = i + 1 < colours.length ? Math.round(tops[i + 1] * h) : h;
        return <rect key={c + i} x="0" y={y} width="390" height={next - y + 1} fill={c} />;
      })}
      {mood === "dusk" && (
        <g fill="#FFF4E6">
          <circle cx="64" cy={h * 0.3} r="1.6" />
          <circle cx="150" cy={h * 0.16} r="1.2" />
          <circle cx="248" cy={h * 0.34} r="1.6" />
          <circle cx="330" cy={h * 0.22} r="1.2" />
        </g>
      )}
      {mood === "tonight" && <circle cx="268" cy={h - 64} r="22" fill="#FFF0CF" />}
      {mood === "sunrise" && <circle cx="113" cy={h - 58} r="22" fill="#FFF0CF" />}
      {mood === "leave" && (
        <g>
          <path d={`M196 ${h - 150} L274 ${h - 72}`} fill="none" stroke="#FFF4E6" strokeWidth="2" strokeDasharray="1 8" strokeLinecap="round" />
          <circle cx="282" cy={h - 64} r="8" fill="none" stroke="#FFF4E6" strokeWidth="1.5" />
          <circle cx="188" cy={h - 158} r="23" fill="#FFF0CF" />
        </g>
      )}
      <path d={ridgeFar} fill={mood === "dusk" ? "#2A1836" : "#3A2350"} />
      <path d={ridgeNear} fill="#17111F" />
    </svg>
  );
}
