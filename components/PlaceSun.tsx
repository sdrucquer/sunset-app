// How good a place is, drawn as five small sunsets: clouded over at 1, blazing at 5.

const SKY = [
  [],
  ["#4a4355", "#574f61", "#665d6e"],
  ["#3a2f55", "#5b3a66", "#7d4a6d"],
  ["#4a2260", "#872c62", "#c4414f"],
  ["#872c62", "#d14e48", "#f28a3e"],
  ["#c4414f", "#f47b3a", "#ffc56b"],
];
// Where the sun sits and how big it is. The ridge covers whatever is below about 30.
const SUN = [null, null, { y: 33, r: 6 }, { y: 30, r: 7.5 }, { y: 24, r: 7.5 }, { y: 21.5, r: 8.5 }];

export default function PlaceSun({ level, size = 22 }: { level: number; size?: number }) {
  const l = Math.min(5, Math.max(1, Math.round(level)));
  const sun = SUN[l];
  const rays = l === 5 ? 12 : l === 4 ? 8 : 0;
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true" style={{ borderRadius: "27%", flexShrink: 0, display: "block" }}>
      {SKY[l].map((c, i) => <rect key={c} y={i * 12} width="44" height="44" fill={c} />)}
      {sun && Array.from({ length: rays }, (_, i) => {
        const a = (i / rays) * 2 * Math.PI;
        const [from, to] = [sun.r + 2.6, sun.r + (l === 5 ? 7 : 5.2)];
        const at = (d: number) => `${(22 + Math.cos(a) * d).toFixed(1)} ${(sun.y + Math.sin(a) * d).toFixed(1)}`;
        return <path key={i} d={`M${at(from)} L${at(to)}`} stroke="#FFF0CF" strokeWidth="2" strokeLinecap="round" />;
      })}
      {sun && <circle cx="22" cy={sun.y} r={sun.r} fill={l === 2 ? "#cdb6a6" : "#FFF0CF"} />}
      {l === 1 && <path d="M12 27a5 5 0 0 1 .6-9.900 7.500 7.500 0 0 1 14.300-1.500A5.800 5.800 0 0 1 32 27z" fill="#9b92a3" />}
      <path d="M0 34 L9 30 L17 33.500 L27 29 L36 33 L44 30.500 V44 H0Z" fill="#17111F" />
    </svg>
  );
}
