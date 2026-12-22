import { cookies } from "next/headers";
import { PACES } from "./plan";
import { parseHome, type Home } from "./sun";

export async function readHome(): Promise<Home> {
  const jar = await cookies();
  return parseHome(jar.get("home")?.value);
}

export async function readPace(): Promise<number> {
  const jar = await cookies();
  return PACES[jar.get("pace")?.value ?? "average"] ?? 1;
}
