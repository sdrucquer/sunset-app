"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crew } from "@/lib/crewPhone";
import { setMinePhotos } from "@/lib/photoPhone";
import { readMine, saveMine, startHills } from "@/lib/minePhone";

const LOOKS = 10;
type Props = { id: string; name: string; hillsDone: boolean; list?: { id: string; name: string; canRemove: boolean } };

// What you can do with a private spot: share it with a few people, or remove it.
export default function MineTools({ id, name, hillsDone, list }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [looks, setLooks] = useState(0);
  const waiting = !hillsDone && looks < LOOKS;

  // The hills are measured on the server. Look again now and then until they're in.
  useEffect(() => {
    if (!waiting) return;
    if (looks === 0) void startHills(id);
    const timer = setTimeout(() => {
      setLooks((n) => n + 1);
      router.refresh();
    }, 12000);
    return () => clearTimeout(timer);
  }, [waiting, looks, id, router]);

  async function remove() {
    if (!sure) return setSure(true);
    setBusy(true);
    try {
      if (list) {
        const r = await crew("/api/lists", { do: "remove-spot", id: list.id, spot: id });
        if (r.error) throw new Error(r.error);
        router.replace(`/l/${list.id}`);
      } else {
        await saveMine(readMine().filter((s) => s.id !== id));
        await setMinePhotos(id, []).catch(() => {});
        router.replace("/spots?f=mine");
      }
      router.refresh();
    } catch (e) {
      setNote((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <section className="card stack" style={{ gap: 10, borderColor: "transparent" }}>
      <strong style={{ fontSize: 15 }}>{list ? `In ${list.name}` : "Private spot"}</strong>
      <p className="note">{list ? "Everyone in the list can see it. Nobody else can." : "It's on this phone only. Put it in a shared list and the people in it can see it too."}</p>
      {waiting && <p className="status" role="status">Checking the hills around it. This runs by itself, so feel free to close the app. The times sharpen up when it&rsquo;s done.</p>}
      {!hillsDone && !waiting && <button type="button" className="btn small" onClick={() => setLooks(0)}>The hills didn&rsquo;t load. Try again</button>}
      <div className="row" style={{ gap: 8 }}>
        <Link href={list ? `/l/${list.id}` : `/lists?put=${id}`} className="btn small ghost" style={{ flex: 1 }}>{list ? "Open the list" : "Share it"}</Link>
        {(!list || list.canRemove) && <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={remove} disabled={busy} aria-label={`Remove ${name}`}>{sure ? "Tap again to remove" : "Remove"}</button>}
      </div>
      {note && <p className="status" role="status">{note}</p>}
    </section>
  );
}
