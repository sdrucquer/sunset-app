"use client";

import Link from "next/link";
import { useState } from "react";

const OPTIONS = [
  { id: "dud", label: "A dud" },
  { id: "good", label: "Good" },
  { id: "great", label: "Great" },
  { id: "unreal", label: "Magic" },
];

function toMinutes(clock: string): number {
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}

function toClock(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${((h + 11) % 12) + 1}:${m < 10 ? "0" : ""}${m}`;
}

function deviceId(): string {
  try {
    let id = localStorage.getItem("device-id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("device-id", id);
    }
    return id;
  } catch {
    return "";
  }
}

export default function RateForm({ spotId, spotName, date, kind, predicted }: { spotId: string; spotName: string; date: string; kind: "sunset" | "sunrise"; predicted: string }) {
  const [rating, setRating] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "saved" | "local">("idle");
  const [error, setError] = useState("");
  const observed = toClock(toMinutes(predicted) + offset);

  async function send() {
    if (!rating) {
      setError("Pick how it was first.");
      return;
    }
    setError("");
    setState("sending");
    const entry = { spotId, date, kind, rating, observedTime: observed, predictedTime: predicted, deviceId: deviceId() };
    try {
      const res = await fetch("/api/ratings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) });
      try {
        const mine = JSON.parse(localStorage.getItem("my-sunsets") ?? "[]");
        mine.push({ ...entry, spotName });
        localStorage.setItem("my-sunsets", JSON.stringify(mine));
      } catch {}
      if (res.ok) {
        setState("saved");
        return;
      }
      if (res.status === 503) {
        const kept = JSON.parse(localStorage.getItem("ratings") ?? "[]");
        kept.push(entry);
        localStorage.setItem("ratings", JSON.stringify(kept));
        setState("local");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Couldn't save your rating. Try again in a minute.");
      setState("idle");
    } catch {
      setError("No connection. Try again when you have signal.");
      setState("idle");
    }
  }

  if (state === "saved" || state === "local") {
    return (
      <div className="stack" style={{ gap: 12, flex: 1 }}>
        <h1 className="display h1">Thanks. Logged.</h1>
        <p className="sub">
          {state === "saved"
            ? `Your rating for ${spotName} is saved. Every one makes the next forecast sharper.`
            : `Your rating for ${spotName} is kept on this phone for now. It can't reach the shared log on this build yet.`}
        </p>
        <Link href="/" className="btn" style={{ marginTop: 8 }}>
          Done
        </Link>
      </div>
    );
  }

  return (
    <div className="stack" style={{ flex: 1 }}>
      <h1 className="display h1">How was it?</h1>
      <p className="sub" style={{ marginTop: 6 }}>Two taps now make the next call sharper for everyone nearby.</p>

      <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" className="choice" aria-pressed={rating === o.id} onClick={() => { setRating(o.id); setError(""); }}>
            {o.label}
          </button>
        ))}
      </div>

      <h2 className="h2" style={{ marginTop: 22, fontSize: 15 }}>When did the sun {kind === "sunset" ? "slip behind" : "clear"} the skyline?</h2>
      <div className="stepper" style={{ marginTop: 10 }}>
        <button type="button" aria-label="One minute earlier" onClick={() => setOffset((v) => Math.max(-60, v - 1))}>−</button>
        <output aria-live="polite">{observed}</output>
        <button type="button" aria-label="One minute later" onClick={() => setOffset((v) => Math.min(40, v + 1))}>+</button>
      </div>
      <p className="note" style={{ marginTop: 6 }}>We predicted {predicted}. Nudge it if we were off.</p>

      {error && <p className="status error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
      <button type="button" className="btn" style={{ marginTop: 16 }} onClick={send} disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send"}
      </button>
      <Link href="/" className="quiet-link">
        Skip
      </Link>
    </div>
  );
}
