import { cookies } from "next/headers";
import { parseHome, type Home } from "./sun";

export async function readHome(): Promise<Home> {
  const jar = await cookies();
  return parseHome(jar.get("home")?.value);
}
