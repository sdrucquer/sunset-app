"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Good } from "@/lib/facing";
import { readMine, saveMine } from "@/lib/minePhone";
import { doneWith } from "@/lib/outPhone";
import { deviceId, MAX_MINE_PHOTOS, minePhotos, sendPost, setMinePhotos } from "@/lib/photoPhone";
import { cleanName } from "@/lib/share";
import type { Stars } from "@/lib/stars";
import type { Kind } from "@/lib/sun";
import { PhotoPick } from "./MinePhotos";
import StarPick from "./StarPick";

const SKY = [["dud", "Dud"], ["good", "Good"], ["great", "Great"], ["magic", "Magic"]] as const;
const GOOD = [["s", "Sunset"], ["r", "Sunrise"], ["b", "Both"]] as const;
const word = (level: string) => SKY.find(([id]) => id === level)?.[1] ?? "";
const ORDER = SKY.map(([id]) => id as string);

type Props = { spot: { id: string; name: string; list?: string }; kind: Kind; date: string; when: string; score?: Stars };

/** One short screen after a sunset or sunrise. Everything on it can be skipped. */
export default function AfterForm({ spot, kind, date, when, score }: Props) {
  const router = useRouter();
  const mine = spot.id.startsWith("mine-");
  const [sky, setSky] = useState("");
  const [photo, setPhoto] = useState("");
  const [good, setGood] = useState<Good | "">("");
  // Once someone has said what a place faces, there's no need to ask on every visit.
  const [askGood, setAskGood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ said: string | null } | null>(null);
  // What already went through, so trying again after a lost signal doesn't post it twice.
  const sent = useRef<{ sky?: string; said?: string | null; photo?: string; good?: string }>({});
  const out = { id: spot.id, date, kind };

  useEffect(() => {
    try {
      setAskGood(!spot.list && !localStorage.getItem(`good-${spot.id}`));
    } catch {}
  }, [spot.id, spot.list]);

  async function save() {
    if (!sky && !photo && !good) return setError("Tap how the sky was, or add a photo.");
    setBusy(true);
    setError("");
    try {
      if (sky && sent.current.sky !== sky) {
        const res = await fetch("/api/ratings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spotId: spot.id, date, kind, rating: sky, deviceId: deviceId() }) }).catch(() => null);
        const r = (await res?.json().catch(() => null)) as { said?: string | null; error?: string } | null;
        if (!res?.ok) throw new Error(r?.error ?? "No connection. Try again when you have signal.");
        sent.current = { ...sent.current, sky, said: r?.said ?? null };
        try {
          const log = (JSON.parse(localStorage.getItem("my-sunsets") ?? "[]") as { spotId: string; date: string; kind?: string }[]).filter((x) => !(x.spotId === spot.id && x.date === date && (x.kind ?? "sunset") === kind));
          localStorage.setItem("my-sunsets", JSON.stringify([...log, { spotId: spot.id, spotName: spot.name, date, kind, rating: sky }]));
        } catch {}
      }
      if (photo && sent.current.photo !== photo) {
        if (mine) await setMinePhotos(spot.id, [photo, ...(await minePhotos(spot.id))].slice(0, MAX_MINE_PHOTOS));
        else {
          let name = "";
          try {
            name = cleanName(localStorage.getItem("my-name"));
          } catch {}
          const err = await sendPost({ spotId: spot.id, photo, name });
          if (err) throw new Error(err);
        }
        sent.current = { ...sent.current, photo };
      }
      if (good && sent.current.good !== good) {
        if (mine) await saveMine(readMine().map((s) => (s.id === spot.id ? { ...s, g: good === "b" ? undefined : good } : s)));
        else {
          const res = await fetch("/api/facing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spot: spot.id, good, device: deviceId() }) }).catch(() => null);
          if (!res?.ok) throw new Error("No connection. Try again when you have signal.");
        }
        sent.current = { ...sent.current, good };
        try {
          localStorage.setItem(`good-${spot.id}`, good);
        } catch {}
      }
      doneWith(out);
      setSaved({ said: sent.current.said ?? null });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message || "That didn't save. Try again in a minute.");
    }
    setBusy(false);
  }

  if (saved) {
    const [said, saw] = [saved.said ? ORDER.indexOf(saved.said) : -1, ORDER.indexOf(sky)];
    const verdict = said < 0 || saw < 0 ? "Thanks for telling us." : said === saw ? "We called it." : saw > said ? "Better than we thought." : "We oversold that one.";
    return (
      <div className="stack" style={{ gap: 18 }}>
        <h1 className="display h1">{verdict}</h1>
        {said >= 0 && saw >= 0 && (
          <dl className="three" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div><dt>We said</dt><dd>{word(saved.said!)}</dd></div>
            <div><dt>You saw</dt><dd className="gold">{word(sky)}</dd></div>
          </dl>
        )}
        <p className="sub">{sky ? "It helps us see how good our forecasts are, and fix them. " : ""}{photo ? (mine ? "Your photo is with this spot, on this phone only." : spot.list ? `Your photo is up for everyone in ${spot.list}.` : `Your photo is up on ${spot.name}.`) : ""}</p>
        <Link href="/" className="btn">See the next one</Link>
        <Link href={`/spot/${spot.id}?k=${kind}`} className="quiet-link">Back to {spot.name}</Link>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 4 }}>
        <h1 className="display h1">How was it?</h1>
        <p className="sub">{when} at {spot.name}.</p>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <h2 className="h2">The sky</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }} role="group" aria-label="How was the sky?">
          {SKY.map(([id, label]) => <button key={id} type="button" className="choice" style={{ fontSize: 15 }} aria-pressed={sky === id} onClick={() => { setSky(sky === id ? "" : id); setError(""); }}>{label}</button>)}
        </div>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <h2 className="h2">Got a photo?</h2>
        <PhotoPick photo={photo} height={96} onPick={(p) => { setPhoto(p); setError(""); }} />
        <p className="note">{mine ? "Stays on this phone." : spot.list ? `Only people in ${spot.list} can see it.` : "Everyone using the app can see it. Only post photos you took."}</p>
      </div>
      {askGood && (
        <div className="stack" style={{ gap: 10 }}>
          <h2 className="h2">What&rsquo;s this place good for?</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }} role="group" aria-label="What's this place good for?">
            {GOOD.map(([id, label]) => <button key={id} type="button" className="choice" style={{ fontSize: 15, minHeight: 50 }} aria-pressed={good === id} onClick={() => { setGood(good === id ? "" : id); setError(""); }}>{label}</button>)}
          </div>
          <p className="note">Not sure? Leave it blank.</p>
        </div>
      )}
      {!mine && <StarPick id={spot.id} score={score} />}
      <div className="stack" style={{ gap: 8 }}>
        {error && <p className="status error" role="alert">{error}</p>}
        <button type="button" className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="quiet-link" onClick={() => { doneWith(out); router.push("/"); }}>I didn&rsquo;t go</button>
      </div>
    </div>
  );
}
