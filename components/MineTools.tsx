"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readMine, saveMine, startHills, toLink } from "@/lib/minePhone";

const LOOKS = 10;

// What you can do with a private spot: check its hills, put it on a family phone, or remove it.
export default function MineTools({ id, name, hillsDone }: { id: string; name: string; hillsDone: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  const [looks, setLooks] = useState(0);
  const waiting = !hillsDone && looks < LOOKS;

  // The hills are measured on the server. Look again now and then until they're in.
  useEffect(() => {
    if (!waiting) return;
    if (looks === 0) {
      const spot = readMine().find((s) => s.id === id);
      if (spot) void startHills(spot);
    }
    const timer = setTimeout(() => {
      setLooks((n) => n + 1);
      router.refresh();
    }, 12000);
    return () => clearTimeout(timer);
  }, [waiting, looks, id, router]);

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
      {waiting && <p className="status" role="status">Checking the hills around it. This runs by itself, so feel free to close the app. The times sharpen up when it&rsquo;s done.</p>}
      {!hillsDone && !waiting && <button type="button" className="btn small" onClick={() => setLooks(0)}>The hills didn&rsquo;t load. Try again</button>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={send}>Send to family</button>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={remove} disabled={busy}>{sure ? "Tap again to remove" : "Remove"}</button>
      </div>
      {note && <p className="status" role="status">{note}</p>}
    </section>
  );
}
