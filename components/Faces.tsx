// People, as a first letter on one of the app's own colors. The color sticks to the person.
const COLORS = ["#FFC56B", "#FF7A3D", "#E0657A", "#B99AE8", "#8CC4F0", "#93D3AC", "#F2A0C4"];
const colorOf = (id: string) => COLORS[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];

type Who = { id: string; name: string };

export function Face({ who, size = 44, faded = false }: { who: Who; size?: number; faded?: boolean }) {
  return (
    <span className="face" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.44, background: faded ? "#3A2E4A" : colorOf(who.id), color: faded ? "#C9B8CF" : undefined }}>
      {[...who.name][0]?.toUpperCase() ?? "?"}
    </span>
  );
}

export default function Faces({ people, size = 44, max = 6, faded = false }: { people: Who[]; size?: number; max?: number; faded?: boolean }) {
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  return (
    <span className="faces">
      {shown.map((p) => <Face key={p.id} who={p} size={size} faded={faded} />)}
      {people.length > shown.length && <span className="face more" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.34 }}>+{people.length - shown.length}</span>}
    </span>
  );
}

/** "You, Papa and Mia", or "You, Papa and 4 more". */
export function nameList(people: Who[], me?: string, max = 3): string {
  const names = [...people].sort((a, b) => Number(b.id === me) - Number(a.id === me)).map((p) => (p.id === me ? "You" : p.name));
  if (names.length > max) return `${names.slice(0, max - 1).join(", ")} and ${names.length - max + 1} more`;
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
