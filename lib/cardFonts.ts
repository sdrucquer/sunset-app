import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** The app's own typefaces, for the pictures that go with shared links. */
export async function cardFonts() {
  const [display, text] = await Promise.all(["bricolage-800.ttf", "inter-500.ttf"].map((f) => readFile(join(process.cwd(), "assets", f))));
  return [
    { name: "Display", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Text", data: text, weight: 500 as const, style: "normal" as const },
  ];
}
