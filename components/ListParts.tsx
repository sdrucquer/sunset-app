"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crew, savedName } from "@/lib/crewPhone";
import type { MineSpot } from "@/lib/mine";
import { readMine, saveMine } from "@/lib/minePhone";
import { minePhotos, sendPost, setMinePhotos } from "@/lib/photoPhone";
import { Face } from "./Faces";

/** Join a list from its link. */
export function JoinList({ invite, known }: { invite: string; known: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setName(savedName()), []);
  async function join() {
    if (!known && !name.trim()) return setError("Type your first name so people know it's you.");
    setBusy(true);
    const r = await crew("/api/lists", { do: "join", invite, name: known ? undefined : name });
    if (r.error || !r.id) {
      setBusy(false);
      return setError(r.error ?? "That didn't work. Try again in a minute.");
    }
    router.replace(`/l/${r.id}`);
  }
  return (
    <div className="stack" style={{ gap: 12 }}>
      {!known && (
        <label className="stack" style={{ gap: 6 }}>
          <span className="note">Your first name</span>
          <input className="field" type="text" autoComplete="given-name" maxLength={24} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
        </label>
      )}
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={join} disabled={busy}>{busy ? "Joining…" : "Join the list"}</button>
    </div>
  );
}

/** Start a list, or put one of this phone's private spots into one. */
export function ListPicker({ put, lists, known }: { put?: string; lists: { id: string; name: string; people: number }[]; known: boolean }) {
  const router = useRouter();
  const [spot, setSpot] = useState<MineSpot | null>(null);
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setName(savedName());
    if (put) setSpot(readMine().find((s) => s.id === put) ?? null);
  }, [put]);

  async function go(listId?: string) {
    if (!listId && !title.trim()) return setError("Give the list a name first.");
    if (!known && !name.trim()) return setError("Type your first name so people know it's you.");
    setBusy(listId ?? "new");
    setError("");
    const who = known ? undefined : name;
    const r = await crew("/api/lists", listId ? { do: "add-spot", id: listId, spot, name: who } : { do: "create", title, spot, name: who });
    if (r.error || !r.id) {
      setBusy("");
      return setError(r.error ?? "That didn't save. Try again in a minute.");
    }
    // It lives in the list now, so the copy that was only on this phone would just show twice.
    if (spot) {
      // Oldest first, so the newest ends up as the cover again. Any that don't make it stay on this phone.
      const left: string[] = [];
      for (const photo of (await minePhotos(spot.id)).reverse()) if (await sendPost({ spotId: r.spot!, photo, name: savedName() })) left.unshift(photo);
      if (left.length) {
        setBusy("");
        await setMinePhotos(spot.id, left).catch(() => {});
        return setError("The spot is in the list, but a photo didn't upload. It's still on this phone, so you can add it from the list.");
      }
      await setMinePhotos(spot.id, []).catch(() => {});
      await saveMine(readMine().filter((s) => s.id !== spot.id)).catch(() => {});
    }
    router.replace(`/l/${r.id}`);
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="stack" style={{ gap: 8 }}>
        <h1 className="display h1">{spot ? `Share ${spot.n}` : "New shared list"}</h1>
        <p className="sub">{spot ? "Pick who gets to see it. It moves off this phone and into the list." : "A list of private spots for you and a few people. Everyone in it can see and add spots."}</p>
      </div>
      {spot && lists.map((l) => (
        <button key={l.id} type="button" className="card pick" onClick={() => go(l.id)} disabled={!!busy} style={{ textAlign: "left" }}>
          <span className="pick-main"><span className="pick-name">{l.name}</span><span className="note">{l.people === 1 ? "Just you so far" : `${l.people} people`}</span></span>
          <span className="gold" style={{ alignSelf: "center", fontWeight: 600, fontSize: 14 }}>{busy === l.id ? "Adding…" : "Add"}</span>
        </button>
      ))}
      <div className="stack" style={{ gap: 12 }}>
        <label className="stack" style={{ gap: 6 }}>
          <span className="h2">{spot && lists.length ? "Or start a new list" : "Name the list"}</span>
          <input className="field" type="text" maxLength={40} placeholder="Family spots" value={title} onChange={(e) => { setTitle(e.target.value); setError(""); }} />
        </label>
        {!known && (
          <label className="stack" style={{ gap: 6 }}>
            <span className="h2">Your first name</span>
            <input className="field" type="text" autoComplete="given-name" maxLength={24} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
          </label>
        )}
        {error && <p className="status error" role="alert">{error}</p>}
        <button type="button" className={`btn${spot && lists.length ? " ghost" : ""}`} onClick={() => go()} disabled={!!busy}>{busy === "new" ? "Making it…" : "Make the list"}</button>
        <p className="note">Spots in a list are kept on our server so everyone sees the same ones. Only people in the list can see them.</p>
      </div>
    </div>
  );
}

/** Who's in the list, and the few things you can do about it. */
export function ListPeople({ list, people, me, owner }: { list: { id: string; name: string }; people: { id: string; name: string }[]; me: string; owner: string }) {
  const router = useRouter();
  const [sure, setSure] = useState("");
  const [title, setTitle] = useState(list.name);
  const [error, setError] = useState("");
  const mine = me === owner;
  async function run(key: string, body: Record<string, unknown>, away = false) {
    if (key !== "rename" && sure !== key) return setSure(key);
    const r = await crew("/api/lists", { ...body, id: list.id });
    setSure("");
    if (r.error) return setError(r.error);
    if (away) router.replace("/you");
    router.refresh();
  }
  return (
    <div className="stack" style={{ gap: 8 }}>
      {people.map((p) => (
        <div key={p.id} className="row" style={{ gap: 12, minHeight: 48 }}>
          <Face who={p} size={38} />
          <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>{p.id === me ? "You" : p.name}{p.id === owner && <span className="note"> · owner</span>}</span>
          {mine && p.id !== me && <button type="button" className="quiet-link" onClick={() => run(p.id, { do: "remove-person", person: p.id })}>{sure === p.id ? "Tap again" : "Remove"}</button>}
        </div>
      ))}
      {mine && (
        <form className="row" style={{ gap: 8, marginTop: 6 }} onSubmit={(e) => { e.preventDefault(); void run("rename", { do: "rename", title }); }}>
          <input className="field" aria-label="Name of the list" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)} />
          <button type="submit" className="btn small ghost" style={{ width: "auto", minHeight: 48 }} disabled={title.trim() === list.name}>Rename</button>
        </form>
      )}
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="button" className="quiet-link" onClick={() => run("end", { do: mine ? "delete" : "leave" }, true)}>{sure === "end" ? (mine ? "Tap again to delete it for everyone" : "Tap again to leave") : mine ? "Delete this list" : "Leave this list"}</button>
    </div>
  );
}
