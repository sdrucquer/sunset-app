"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crew, savedName } from "@/lib/crewPhone";
import { Face } from "./Faces";
import GlowStrip from "./GlowStrip";

export type DayChoice = { date: string; word: string; rating: string | null; score: number; early: boolean; time: string };
type Props = { spot: { id: string; name: string; isPrivate: boolean }; kind: "sunset" | "sunrise"; days: DayChoice[]; start: string; friends: { id: string; name: string }[]; picked: string[]; known: boolean; planId?: string; note?: string };

// Pick the day, pick who, say something. One screen, one button.
export default function PlanMaker({ spot, kind, days, start, friends, picked, known, planId, note: old = "" }: Props) {
  const router = useRouter();
  const [date, setDate] = useState(start);
  const [who, setWho] = useState<string[]>(picked);
  const [note, setNote] = useState(old);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setName(savedName()), []);
  const day = days.find((d) => d.date === date);

  async function save() {
    if (!known && !name.trim()) return setError("Type your first name so people know it's you.");
    setBusy(true);
    setError("");
    const r = await crew("/api/plans", { do: planId ? "move" : "create", id: planId, spot: spot.id, kind, date, note, friends: who, name: known ? undefined : name });
    if (r.error || !r.id) {
      setBusy(false);
      return setError(r.error ?? "That didn't save. Try again in a minute.");
    }
    router.replace(`/p/${r.id}${planId ? "" : "?new=1"}`);
  }

  return (
    <div className="stack" style={{ gap: 24 }}>
      <section className="stack" style={{ gap: 10 }}>
        <h2 className="h2">Which day?</h2>
        <div className="dayrow" role="group" aria-label="Which day">
          {days.map((d) => (
            <button key={d.date} type="button" aria-pressed={d.date === date} onClick={() => setDate(d.date)}>
              <span className="d">{d.word}</span>
              <span className="w">{d.rating ?? "–"}</span>
              <GlowStrip score={d.score} faded={d.early} />
            </button>
          ))}
        </div>
        {day && <p className="note">The {kind} is at {day.time}.{day.early ? " This far out the sky is an early guess. We'll tell everyone if it changes." : ""}</p>}
      </section>

      {friends.length > 0 && !planId && (
        <section className="stack" style={{ gap: 8 }}>
          <h2 className="h2">Who&rsquo;s coming?</h2>
          <div className="friendrow" role="group" aria-label="Friends to ask">
            {friends.map((f) => (
              <button key={f.id} type="button" className="friend" aria-pressed={who.includes(f.id)} onClick={() => setWho((w) => (w.includes(f.id) ? w.filter((x) => x !== f.id) : [...w, f.id]))}>
                <Face who={f} size={52} />
                <span>{f.name}</span>
              </button>
            ))}
          </div>
          <p className="note">They&rsquo;ll see it in their app. For anyone else, you get a link next.</p>
        </section>
      )}

      <section className="stack" style={{ gap: 14 }}>
        <label className="stack" style={{ gap: 6 }}>
          <span className="h2">Say something <span className="note" style={{ fontWeight: 400 }}>(optional)</span></span>
          <input className="field" type="text" maxLength={140} placeholder="I'll bring the blanket" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {!known && (
          <label className="stack" style={{ gap: 6 }}>
            <span className="h2">Your first name</span>
            <input className="field" type="text" autoComplete="given-name" maxLength={24} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
          </label>
        )}
        {spot.isPrivate && <p className="note" style={{ color: "#FFC56B" }}>{spot.name} is private. Anyone with this plan&rsquo;s link can see where it is until the plan is over.</p>}
        {error && <p className="status error" role="alert">{error}</p>}
        <button type="button" className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : planId ? "Save the change" : "Make the plan"}</button>
        {planId && <Link href={`/p/${planId}`} className="quiet-link">Never mind</Link>}
      </section>
    </div>
  );
}
