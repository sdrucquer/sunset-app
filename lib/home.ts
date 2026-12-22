import { cookies } from "next/headers";
import { PACES } from "./plan";
import { parseHome, type Home } from "./sun";

/** Where to measure from: where this phone said it is in the last few hours, otherwise the saved home area. */
export async function readHome(): Promise<Home> {
  const jar = await cookies();
  return parseHome(jar.get("here")?.value || jar.get("home")?.value);
}
export const isHere = async () => Boolean((await cookies()).get("here")?.value);

/** A short name for the saved home area, for "drive from ..." lines. */
export async function readHomeLabel(): Promise<string> {
  const jar = await cookies();
  const label = decodeURIComponent(jar.get("homeLabel")?.value ?? "").slice(0, 60);
  if (label) return `near ${label}`;
  return jar.get("home") ? "your home area" : "Pottstown (default)";
}

export async function readPace(): Promise<number> {
  const jar = await cookies();
  return PACES[jar.get("pace")?.value ?? "average"] ?? 1;
}
