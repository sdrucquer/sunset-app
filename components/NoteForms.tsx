"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MAX_MINE, type MineSpot } from "@/lib/mine";
import { startHills, newMineId, readMine, saveMine } from "@/lib/minePhone";
import { crew } from "@/lib/crewPhone";
import { sendPost, setMinePhotos } from "@/lib/photoPhone";
import { PhotoPick } from "./MinePhotos";
import PinMap, { type Pins } from "./PinMap";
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

export function SuggestForm({ lists = [], start }: { lists?: { id: string; name: string }[]; start?: string }) {
  const router = useRouter();
  // Who can see it: just this phone, one shared list, or everyone.
  const [who, setWho] = useState(start ?? "me");
  const mine = who !== "everyone";
  const list = lists.find((l) => l.id === who);
  const [by, setBy] = useName();
  const [name, setSpotName] = useState("");
  const [notes, setNotes] = useState("");
  const [walk, setWalk] = useState("");
  const [early, setEarly] = useState("");
  const [photo, setPhoto] = useState("");
  const [pins, setPins] = useState<Pins>({ view: null, park: null });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function keepPrivate() {
    if (!pins.view) return setError("Move the map to the spot and tap Stand here first.");
    const num = (v: string) => (v.trim() && Number.isFinite(Number(v)) ? Number(v) : undefined);
    const spot: MineSpot = { id: newMineId(), n: name.trim(), v: [pins.view.lat, pins.view.lon], p: pins.park ? [pins.park.lat, pins.park.lon] : undefined, w: num(walk), e: num(early) };
    if (list) {
      setBusy("Saving…");
      const r = await crew("/api/lists", { do: "add-spot", id: list.id, spot });
      if (r.error || !r.spot) {
        setBusy("");
        return setError(r.error ?? "That didn't save. Try again in a minute.");
      }
      // If the photo fails, the spot is still there and its page has an add button.
      if (photo) await sendPost({ spotId: r.spot, photo, name: by });
      return router.push(`/spot/${r.spot}`);
    }
    const others = readMine();
    if (others.length >= MAX_MINE) return setError(`You can keep ${MAX_MINE} private spots. Remove one first.`);
    setBusy("Saving…");
    try {
      await saveMine([...others, spot]);
    } catch (e) {
      setBusy("");
      return setError((e as Error).message);
    }
    // The hills are measured in the background. The spot's own page shows when they're done.
    if (photo) await setMinePhotos(spot.id, [photo]).catch(() => {});
    void startHills(spot.id);
    router.push(`/spot/${spot.id}`);
  }

  async function send() {
    if (!name.trim()) return setError("Give the spot a name first.");
    setError("");
    if (mine) return keepPrivate();
    if (!pins.view && !notes.trim()) return setError("Set where to stand on the map, or describe where it is.");
    setBusy("Saving…");
    const err = await post("/api/spots", { name, notes, suggestedBy: by, lat: pins.view?.lat, lon: pins.view?.lon, parkLat: pins.park?.lat, parkLon: pins.park?.lon, deviceId: deviceId() });
    setBusy("");
    if (err) return setError(err);
    setSent(true);
    setSpotName("");
    setNotes("");
    setPins({ view: null, park: null });
  }

  if (sent) return <Done title="Spot saved. Thanks." text="It's on the review list. Spots appear in the app once someone has checked them." again={() => setSent(false)} />;
  return (
    <div className="stack" style={{ gap: 14 }}>
      <h1 className="display h1">Add a sunset spot</h1>
      <div className="stack" style={{ gap: 6 }}>
        <div className="chips" role="group" aria-label="Who can see it">
          {[{ id: "me", name: "Just me" }, ...lists, { id: "everyone", name: "Everyone" }].map((x) => (
            <button key={x.id} type="button" aria-pressed={who === x.id} onClick={() => { setWho(x.id); setError(""); }}>{x.name}</button>
          ))}
        </div>
        <p className="note">{list ? `Only people in ${list.name} will see it.` : mine ? "Only on this phone. Good for your own backyard. You can share it with a few people later." : "Goes to us to check first, then into the app for everyone. Only places anyone can visit, please."}</p>
      </div>
      <PinMap pins={pins} onChange={setPins} onNamed={(n) => setSpotName((old) => old || n)} />
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Name of the spot</span>
        <input type="text" maxLength={mine ? 40 : 120} value={name} onChange={(e) => { setSpotName(e.target.value); setError(""); }} style={field} />
      </label>
      {mine ? (
        <div className="row" style={{ gap: 10, alignItems: "flex-end" }}>
          <label className="stack" style={{ gap: 6, flex: 1 }}>
            <span className="note">Minutes to walk there (optional)</span>
            <input type="number" inputMode="numeric" min={0} max={180} value={walk} onChange={(e) => setWalk(e.target.value)} style={field} />
          </label>
          <label className="stack" style={{ gap: 6, flex: 1 }}>
            <span className="note">Sun gone early by, in minutes (if you know)</span>
            <input type="number" inputMode="numeric" min={0} max={120} value={early} onChange={(e) => setEarly(e.target.value)} style={field} />
          </label>
        </div>
      ) : (
        <>
          <label className="stack" style={{ gap: 6 }}>
            <span className="note">How long the walk is, best time of year, anything to know</span>
            <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} style={{ ...field, resize: "vertical" }} />
          </label>
          <label className="stack" style={{ gap: 6 }}>
            <span className="note">Your name (optional)</span>
            <input type="text" value={by} onChange={(e) => setBy(e.target.value)} autoComplete="given-name" style={field} />
          </label>
        </>
      )}
      {mine && <PhotoPick photo={photo} onPick={setPhoto} height={64} />}
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={send} disabled={!!busy}>{busy || (list ? `Add to ${list.name}` : mine ? "Save to my phone" : "Send for review")}</button>
    </div>
  );
}
