// How good a sky looks at a glance: the app's own sunset bands, lit up as far as the score goes. Grey for a dud.
const LIT = ["#872C62", "#C4414F", "#EC683B", "#F7953F", "#FFC56B"];

export default function GlowStrip({ score, faded = false }: { score: number; faded?: boolean }) {
  const on = score >= 85 ? 5 : score >= 65 ? 4 : score >= 53 ? 3 : score >= 40 ? 2 : 1;
  return (
    <span className="glow" aria-hidden="true" style={{ opacity: faded ? 0.55 : 1 }}>
      {LIT.map((c, i) => (
        <i key={c} style={{ background: i < on ? (score < 40 ? "#6B5A7C" : c) : undefined }} />
      ))}
    </span>
  );
}
