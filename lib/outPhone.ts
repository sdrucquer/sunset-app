import { OUT_COOKIE, packOut, parseOut, withOut, withoutOut, type Out } from "./outings";
import { deviceId } from "./photoPhone";

// The phone's side of "how was it?". Only for use in the browser.
const read = () => parseOut(document.cookie.split("; ").find((c) => c.startsWith(`${OUT_COOKIE}=`))?.slice(OUT_COOKIE.length + 1));
const write = (list: Out[]) => {
  document.cookie = `${OUT_COOKIE}=${packOut(list)}; path=/; max-age=${list.length ? 9 * 86400 : 0}; samesite=lax`;
};
const key = (o: Pick<Out, "date" | "kind">) => `after-${o.date}-${o.kind}`;

async function endpoint(): Promise<string | undefined> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    return (await reg?.pushManager?.getSubscription())?.endpoint;
  } catch {
    return undefined;
  }
}
const send = async (body: object) => {
  await fetch("/api/outings", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, device: deviceId(), endpoint: await endpoint() }) }).catch(() => null);
};

/** Remembers a trip so we can ask about it. `quiet` keeps it to this phone, for plans the server already knows about. */
export function goingOut(o: Out, quiet = false) {
  try {
    if (localStorage.getItem(key(o))) return;
  } catch {}
  write(withOut(read(), o));
  if (!quiet) void send({ do: "go", ...o });
}
/** Asked and answered, or they didn't go. Either way, don't ask again. */
export function doneWith(o: Out) {
  try {
    localStorage.setItem(key(o), "1");
  } catch {}
  write(withoutOut(read(), o));
  void send({ do: "done", ...o });
}
