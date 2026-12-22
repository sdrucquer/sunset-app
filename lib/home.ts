import { cookies } from "next/headers";
import { PACES } from "./plan";
import { parseHome, type Home } from "./sun";

export async function readHome(): Promise<Home> {
  const jar = await cookies();
  return parseHome(jar.get("home")?.value);
}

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
