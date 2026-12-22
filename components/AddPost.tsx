"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cleanName } from "@/lib/share";

const LEVELS = [["dud", "Dud"], ["good", "Good"], ["great", "Great"], ["magic", "Magic"]] as const;
const LONG_SIDE = 1400;

/** Redraws the photo smaller. This also drops the location and other details stored in the original. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.5]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length < 1_350_000) return data;
    }
    return canvas.toDataURL("image/jpeg", 0.35);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function AddPost({ spotId, spotName, back }: { spotId: string; spotName: string; back: string }) {
  const [photo, setPhoto] = useState("");
  const [rating, setRating] = useState("");
  const [words, setWords] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "reading" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setName(cleanName(localStorage.getItem("my-name")));
    } catch {}
  }, []);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    setState("reading");
    try {
      setPhoto(await shrink(file));
    } catch {
      setError("Couldn't open that photo. Try a different one.");
    }
    setState("idle");
  }

  async function send() {
    if (!photo && !rating && !words.trim()) return setError("Add a photo, a rating or a few words first.");
    setError("");
    setState("sending");
    let deviceId = "";
    try {
      deviceId = localStorage.getItem("device-id") ?? crypto.randomUUID();
      localStorage.setItem("device-id", deviceId);
    } catch {}
    try {
      const res = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spotId, rating, words, name, deviceId, photo: photo ? photo.split(",")[1] : undefined }) });
      if (res.ok) return setState("done");
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save that. Try again in a minute.");
    } catch {
      setError("No connection. Try again when you have signal.");
    }
    setState("idle");
  }

  if (state === "done") {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <h1 className="display h1">It&rsquo;s up. Thank you.</h1>
        <p className="sub">Anyone looking at {spotName} can see it now.</p>
        <Link href={back} className="btn">Back to {spotName}</Link>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h1 className="display h1">Add to {spotName}</h1>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0])} />
      <button type="button" onClick={() => input.current?.click()} className="choice" style={{ minHeight: photo ? 0 : 150, padding: 0, overflow: "hidden", borderStyle: photo ? "solid" : "dashed", borderColor: "#6B5A7C" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="The photo you picked. Tap to change it" style={{ display: "block", width: "100%", maxHeight: 320, objectFit: "cover" }} /> : state === "reading" ? "Opening your photo…" : "Add a photo"}
      </button>
      <div className="stack" style={{ gap: 8 }}>
        <span className="h2" style={{ fontSize: 15 }}>How is it for watching the sun?</span>
        <div className="row" style={{ gap: 6 }} role="group" aria-label="Rating">
          {LEVELS.map(([id, label]) => (
            <button key={id} type="button" className="choice" aria-pressed={rating === id} onClick={() => setRating(rating === id ? "" : id)} style={{ flex: 1, minHeight: 46, fontSize: 14, borderRadius: 13 }}>{label}</button>
          ))}
        </div>
      </div>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Anything people should know? Parking, the walk, where to stand</span>
        <textarea className="field" rows={3} maxLength={500} value={words} onChange={(e) => setWords(e.target.value)} />
      </label>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Your first name (optional)</span>
        <input className="field" type="text" autoComplete="given-name" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={send} disabled={state !== "idle"}>{state === "sending" ? "Posting…" : "Post"}</button>
      <p className="note" style={{ textAlign: "center" }}>Everyone using the app can see this. Only post photos you took. We remove the location stored in the photo.</p>
    </div>
  );
}
