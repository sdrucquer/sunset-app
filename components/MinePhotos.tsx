"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MINE_PHOTOS, minePhotos, setMinePhotos, shrink } from "@/lib/photoPhone";

function usePhotos(id: string) {
  const [photos, setPhotos] = useState<string[]>([]);
  useEffect(() => {
    const read = () => void minePhotos(id).then(setPhotos);
    read();
    window.addEventListener("mine-photos", read);
    return () => window.removeEventListener("mine-photos", read);
  }, [id]);
  return photos;
}

/** The newest photo of a "Just me" spot, laid over whatever is behind it. Nothing if there isn't one. */
export function MineCover({ id }: { id: string }) {
  const [first] = usePhotos(id);
  return first ? <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: `url("${first}") center / cover no-repeat` }} /> : null;
}

/** One photo, picked from the phone and made smaller. */
export function PhotoPick({ photo, onPick, height = 150 }: { photo: string; onPick: (data: string) => void; height?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  async function choose(file: File | undefined) {
    if (!file) return;
    setNote("Opening your photo…");
    try {
      onPick(await shrink(file));
      setNote("");
    } catch {
      setNote("Couldn't open that photo. Try a different one.");
    }
    if (input.current) input.current.value = "";
  }
  return (
    <>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0])} />
      <button type="button" onClick={() => input.current?.click()} className="choice" style={{ width: "100%", minHeight: photo ? 0 : height, padding: 0, overflow: "hidden", borderStyle: photo ? "solid" : "dashed", borderColor: "#6B5A7C" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="The photo you picked. Tap to change it" style={{ display: "block", width: "100%", maxHeight: 320, objectFit: "cover" }} /> : note || "Add a photo"}
      </button>
    </>
  );
}

export default function MinePhotos({ id, name }: { id: string; name: string }) {
  const photos = usePhotos(id);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(-1);
  async function save(next: string[]) {
    setError("");
    setSure(-1);
    await setMinePhotos(id, next).catch(() => setError("This phone couldn't keep that photo. It may be low on space."));
  }
  return (
    <section className="stack" style={{ gap: 12 }}>
      <h2 className="h2">Photos</h2>
      {photos.length > 0 && (
        <div className="photos">
          {photos.map((p, i) => (
            <figure key={p.slice(-40) + i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt={name} />
              <figcaption className="note"><span /><button type="button" className="quiet-link" style={{ fontSize: 12, padding: "0 6px" }} onClick={() => (sure === i ? save(photos.filter((_, n) => n !== i)) : setSure(i))}>{sure === i ? "Tap again to remove" : "Remove"}</button></figcaption>
            </figure>
          ))}
        </div>
      )}
      {photos.length < MAX_MINE_PHOTOS && <PhotoPick photo="" height={64} onPick={(p) => save([p, ...photos])} />}
      <p className="note">{error || "Only on this phone. If you share this spot in a list, its photos go with it."}</p>
    </section>
  );
}
