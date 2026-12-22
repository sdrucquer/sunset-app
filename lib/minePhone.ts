import type { MineSpot } from "./mine";

// The phone's own copy of its private spots. Only for use in the browser.
export function readMine(): MineSpot[] {
  try {
    return JSON.parse(localStorage.getItem("mine") ?? "[]") as MineSpot[];
  } catch {
    return [];
  }
}

export async function saveMine(spots: MineSpot[]): Promise<MineSpot[]> {
  const res = await fetch("/api/mine", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spots }) });
  if (!res.ok) throw new Error("Couldn't save that. Try again in a minute.");
  const data = (await res.json()) as { spots: MineSpot[] };
  try {
    localStorage.setItem("mine", JSON.stringify(data.spots));
  } catch {}
  return data.spots;
}

/** Measures the hills both ways. True when both worked. */
export async function checkHills(spot: MineSpot): Promise<boolean> {
  for (const side of ["west", "east"]) {
    const res = await fetch("/api/mine/survey", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spot, side }) }).catch(() => null);
    if (!res?.ok) return false;
  }
  return true;
}

export const newMineId = () => `mine-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("")}`;

export function toLink(spot: MineSpot): string {
  const bytes = new TextEncoder().encode(JSON.stringify(spot));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function fromLink(code: string): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}
