"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Stars as Score } from "@/lib/stars";
import { deviceId } from "@/lib/photoPhone";
import PlaceSun from "./PlaceSun";
import Stars from "./Stars";

/** One tap to rate the place itself. */
export default function StarPick({ id, score }: { id: string; score?: Score }) {
  const router = useRouter();
  const [mine, setMine] = useState(0);
  const [now, setNow] = useState(score);
  const [note, setNote] = useState("");
  useEffect(() => {
    try {
      setMine(Number(localStorage.getItem(`stars-${id}`)) || 0);
    } catch {}
  }, [id]);
  async function rate(n: number) {
    const before = mine;
    setMine(n);
    setNote("");
    const res = await fetch("/api/stars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spot: id, stars: n, device: deviceId() }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { avg?: number; count?: number; error?: string } | null;
    if (!res?.ok || data?.avg == null || data.count == null) {
      setMine(before);
      return setNote(data?.error ?? "No connection. Try again.");
    }
    setNow({ avg: data.avg, count: data.count });
    try {
      localStorage.setItem(`stars-${id}`, String(n));
    } catch {}
    router.refresh();
  }
  return (
    <section className="card stack" style={{ gap: 10, borderColor: "transparent" }}>
      <strong style={{ fontSize: 15 }}>{mine ? "Your rating" : "Been here? How good is the place?"}</strong>
      <div className="suns" role="group" aria-label="Rate the place">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={mine > 0 && n > mine ? "off" : ""} aria-label={`${n} out of 5`} aria-pressed={n === mine} onClick={() => rate(n)}>
            <PlaceSun level={n} size={52} />
          </button>
        ))}
      </div>
      {now && <span className="row note" style={{ gap: 8 }}>Everyone <Stars score={now} /></span>}
      {note && <p className="status error" role="alert">{note}</p>}
    </section>
  );
}
