"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cleanMine, MAX_MINE, type MineSpot } from "@/lib/mine";
import { fromLink, readMine, saveMine, startHills } from "@/lib/minePhone";

export default function AcceptMine() {
  const router = useRouter();
  const [spot, setSpot] = useState<MineSpot | null | undefined>(undefined);
  const [pasted, setPasted] = useState("");
  const [error, setError] = useState("");

  function open(text: string) {
    const found = cleanMine([fromLink(text.split("#").pop()?.trim() ?? "")])[0] ?? null;
    setSpot(found);
    return found;
  }
  useEffect(() => {
    open(window.location.hash);
  }, []);

  async function add() {
    if (!spot) return;
    const others = readMine().filter((s) => s.id !== spot.id);
    if (others.length >= MAX_MINE) return setError(`You can keep ${MAX_MINE} private spots. Remove one first.`);
    try {
      await saveMine([...others, spot]);
      void startHills(spot);
      router.replace(`/spot/${spot.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (spot === undefined) return null;
  return (
    <div className="stack" style={{ gap: 14 }}>
      {spot ? (
        <>
          <h1 className="display h1">Add {spot.n} to this phone?</h1>
          <p className="sub">Someone shared their private spot with you. It&rsquo;ll show in your app next to the others, and nobody else can see it.</p>
          <button type="button" className="btn" onClick={add}>Add it</button>
          <p className="note">On iPhone, links open in Safari, not in the app on your Home Screen. If the spot doesn&rsquo;t show there, copy the link, then in the app go to You, then &ldquo;Add a private spot from a link&rdquo;.</p>
        </>
      ) : (
        <>
          <h1 className="display h1">Paste a private spot link</h1>
          <p className="sub">Copy the link your family sent you, then paste it here.</p>
          <input className="field" type="text" aria-label="Private spot link" value={pasted} onChange={(e) => setPasted(e.target.value)} />
          <button type="button" className="btn" onClick={() => { if (!open(pasted)) setError("That doesn't look like a private spot link."); else setError(""); }}>Open it</button>
        </>
      )}
      {error && <p className="status error" role="alert">{error}</p>}
    </div>
  );
}
