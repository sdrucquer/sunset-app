export type Pin = { lat: number; lon: number };

/** Reads a position out of pasted coordinates or a full Google or Apple Maps link. */
export function pinFrom(text: string): Pin | null {
  let t = text;
  try {
    t = decodeURIComponent(text);
  } catch {}
  const N = "(-?\\d{1,3}\\.\\d{2,})";
  const m =
    t.match(new RegExp(`!3d${N}!4d${N}`)) ??
    t.match(new RegExp(`[?&](?:q|ll|sll|daddr|destination|query|center|coordinate)=(?:loc:)?${N},\\s*\\+?${N}`)) ??
    t.match(new RegExp(`/(?:search|place|dir)/(?:[^@]*/)?${N},\\s*\\+?${N}`)) ??
    t.match(new RegExp(`@${N},${N}`)) ??
    t.match(new RegExp(`^\\s*${N}\\s*,?\\s+${N}\\s*$`)) ??
    t.match(new RegExp(`^\\s*${N}\\s*,\\s*${N}\\s*$`));
  if (!m) return null;
  const pin = { lat: Number(m[1]), lon: Number(m[2]) };
  return Math.abs(pin.lat) <= 90 && Math.abs(pin.lon) <= 180 ? pin : null;
}
