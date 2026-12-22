"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { checkHills, readMine, saveMine, toLink } from "@/lib/minePhone";

// What you can do with a private spot: check its hills, put it on a family phone, or remove it.
export default function MineTools({ id, name, hillsDone }: { id: string; name: string; hillsDone: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  async function hills() {
    const spot = readMine().find((s) => s.id === id);
    if (!spot) return setNote("This phone's copy of the spot is missing. Add it again.");
    setBusy(true);
    setNote("Checking the hills. This takes up to a minute.");
    setNote((await checkHills(spot)) ? "Done. The times now allow for the hills." : "That didn't work just now. Try again in a few minutes.");
    setBusy(false);
    router.refresh();
  }

  async function send() {
    const spot = readMine().find((s) => s.id === id);
    if (!spot) return setNote("This phone's copy of the spot is missing. Add it again.");
    const url = `${window.location.origin}/mine#${toLink(spot)}`;
    try {
      if (navigator.share) await navigator.share({ text: `Our private spot, ${name}, for the sunset app:`, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied.");
      }
    } catch {}
  }

  async function remove() {
    if (!sure) return setSure(true);
    setBusy(true);
    try {
      await saveMine(readMine().filter((s) => s.id !== id));
      router.replace("/spots?f=mine");
      router.refresh();
    } catch (e) {
      setNote((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <section className="card stack" style={{ gap: 10, borderColor: "transparent" }}>
      <strong style={{ fontSize: 15 }}>Private spot</strong>
      <p className="note">It&rsquo;s on this phone only. To put it on a family phone, send them the link. Anyone with that link can see where it is.</p>
      {!hillsDone && <button type="button" className="btn small" onClick={hills} disabled={busy}>Check the hills</button>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={send}>Send to family</button>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={remove} disabled={busy}>{sure ? "Tap again to remove" : "Remove"}</button>
      </div>
      {note && <p className="status" role="status">{note}</p>}
    </section>
  );
}
