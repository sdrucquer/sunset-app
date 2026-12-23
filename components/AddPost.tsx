"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sendPost } from "@/lib/photoPhone";
import { cleanName } from "@/lib/share";
import { PhotoPick } from "./MinePhotos";
import StarPick from "./StarPick";

export default function AddPost({ spotId, spotName, back, list }: { spotId: string; spotName: string; back: string; list?: string }) {
  const [photo, setPhoto] = useState("");
  const [words, setWords] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setName(cleanName(localStorage.getItem("my-name")));
    } catch {}
  }, []);

  async function send() {
    if (!photo && !words.trim()) return setError("Add a photo or a few words first.");
    setError("");
    setState("sending");
    const err = await sendPost({ spotId, words, name, photo: photo || undefined });
    if (!err) return setState("done");
    setError(err);
    setState("idle");
  }

  if (state === "done") {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <h1 className="display h1">It&rsquo;s up. Thank you.</h1>
        <p className="sub">{list ? `Everyone in ${list}` : `Anyone looking at ${spotName}`} can see it now.</p>
        <Link href={back} className="btn">Back to {spotName}</Link>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h1 className="display h1">Add to {spotName}</h1>
      <PhotoPick photo={photo} onPick={(p) => { setPhoto(p); setError(""); }} />
      <StarPick id={spotId} />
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
      <p className="note" style={{ textAlign: "center" }}>{list ? `Only people in ${list} can see this.` : "Everyone using the app can see this. Only post photos you took."} We remove the location stored in the photo.</p>
    </div>
  );
}
