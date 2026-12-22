/** A first name from a link, cut down to something safe to show. */
export function cleanName(value: string | string[] | undefined | null): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^\p{L}\p{M} '.-]/gu, "").trim().slice(0, 24);
}
