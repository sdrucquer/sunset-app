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

/** Asks for the hills to be measured. It carries on by itself; `keepalive` lets the request leave even if the app closes. */
export async function startHills(spot: MineSpot): Promise<string | null> {
  const res = await fetch("/api/mine/survey", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spot }) }).catch(() => null);
  if (res?.ok) return null;
  return ((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "No connection. Try again when you have signal.";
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
