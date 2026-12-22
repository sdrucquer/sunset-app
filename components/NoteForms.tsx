"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const field: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1.5px solid #6B5A7C", background: "#221A2E", color: "#FFF4E6", font: "inherit", fontSize: 16 };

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

function useName(): [string, (v: string) => void] {
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      setName(localStorage.getItem("my-name") ?? "");
    } catch {}
  }, []);
  return [
    name,
    (v: string) => {
      setName(v);
      try {
        localStorage.setItem("my-name", v);
      } catch {}
    },
  ];
}

async function post(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return data.error ?? "That didn't save. Try again in a minute.";
  } catch {
    return "No connection. Try again when you have signal.";
  }
}

function Done({ title, text, again }: { title: string; text: string; again: () => void }) {
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h1 className="display h1">{title}</h1>
      <p className="sub">{text}</p>
      <button type="button" className="btn ghost" onClick={again}>Send another</button>
      <Link href="/" className="btn">Done</Link>
    </div>
  );
}

export function FeedbackForm() {
  const [name, setName] = useName();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function send() {
    if (!message.trim()) {
      setError("Write a few words first.");
      return;
    }
    setBusy(true);
    setError("");
    const err = await post("/api/feedback", { message, name, screen: document.referrer ? new URL(document.referrer).pathname : "", deviceId: deviceId() });
    setBusy(false);
    if (err) setError(err);
    else {
      setSent(true);
      setMessage("");
    }
  }

  if (sent) return <Done title="Got it. Thanks." text="Your note is saved where the builders can read it." again={() => setSent(false)} />;
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h1 className="display h1">Tell us what you think.</h1>
      <p className="sub">Wrong time, confusing screen, an idea: anything helps. It goes straight to the people building this.</p>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Your note</span>
        <textarea rows={6} value={message} onChange={(e) => { setMessage(e.target.value); setError(""); }} style={{ ...field, resize: "vertical" }} />
      </label>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Your name (optional)</span>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" style={field} />
      </label>
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={send} disabled={busy}>{busy ? "Sending…" : "Send feedback"}</button>
    </div>
  );
}

export function SuggestForm() {
  const [by, setBy] = useName();
  const [name, setSpotName] = useState("");
  const [notes, setNotes] = useState("");
  const [pin, setPin] = useState<{ lat: number; lon: number } | null>(null);
  const [pinNote, setPinNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  function dropPin() {
    setPinNote("");
    if (!("geolocation" in navigator)) {
      setPinNote("This browser can't share a location. Describe where it is in the notes instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setPinNote("Pinned where you're standing.");
      },
      () => setPinNote("Couldn't get a location. Describe where it is in the notes instead."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function send() {
    if (!name.trim()) {
      setError("Give the spot a name first.");
      return;
    }
    setBusy(true);
    setError("");
    const err = await post("/api/spots", { name, notes, suggestedBy: by, lat: pin?.lat, lon: pin?.lon, deviceId: deviceId() });
    setBusy(false);
    if (err) setError(err);
    else {
      setSent(true);
      setSpotName("");
      setNotes("");
      setPin(null);
      setPinNote("");
    }
  }

  if (sent) return <Done title="Spot saved. Thanks." text="It's on the review list. Spots appear in the app once someone has checked them." again={() => setSent(false)} />;
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h1 className="display h1">Know a good sunset spot?</h1>
      <p className="sub">Add it to the review list. If you&rsquo;re standing there now, drop a pin.</p>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Name of the spot</span>
        <input type="text" value={name} onChange={(e) => { setSpotName(e.target.value); setError(""); }} style={field} />
      </label>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Where to park, how long the walk is, anything to know</span>
        <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} style={{ ...field, resize: "vertical" }} />
      </label>
      <button type="button" className="btn small ghost" onClick={dropPin}>{pin ? "Pin again" : "Pin where I'm standing"}</button>
      {pinNote && <p className="status" role="status">{pinNote}</p>}
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Your name (optional)</span>
        <input type="text" value={by} onChange={(e) => setBy(e.target.value)} autoComplete="given-name" style={field} />
      </label>
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={send} disabled={busy}>{busy ? "Saving…" : "Save spot"}</button>
    </div>
  );
}
