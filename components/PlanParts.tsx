"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crew, savedName, shareLink } from "@/lib/crewPhone";

type Answer = "in" | "maybe" | "out";
const CHOICES: { id: Answer; label: string }[] = [{ id: "in", label: "I'm in" }, { id: "maybe", label: "Maybe" }, { id: "out", label: "Can't" }];

/** In, maybe or can't. The first time, it asks for a first name and nothing else. */
export function Answers({ planId, answer, known }: { planId: string; answer: Answer | null; known: boolean }) {
  const router = useRouter();
  const [now, setNow] = useState(answer);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setName(savedName()), []);
  useEffect(() => setNow(answer), [answer]);

  async function say(a: Answer) {
    if (busy || a === now) return;
    if (!known && !name.trim()) return setError("Type your first name so people know it's you.");
    const was = now;
    setBusy(true);
    setError("");
    setNow(a);
    const r = await crew("/api/plans", { do: "answer", id: planId, answer: a, name: known ? undefined : name });
    if (r.error) {
      setNow(was);
      setError(r.error);
    } else router.refresh();
    setBusy(false);
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      {!known && (
        <label className="stack" style={{ gap: 6 }}>
          <span className="note">Your first name</span>
          <input className="field" type="text" autoComplete="given-name" maxLength={24} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
        </label>
      )}
      {now ? (
        <div className="answers" role="group" aria-label="Are you coming?">
          {CHOICES.map((c) => <button key={c.id} type="button" aria-pressed={now === c.id} onClick={() => say(c.id)}>{c.label}</button>)}
        </div>
      ) : (
        <>
          <button type="button" className="btn" onClick={() => say("in")} disabled={busy}>I&rsquo;m in</button>
          <div className="answers">
            <button type="button" onClick={() => say("maybe")} disabled={busy}>Maybe</button>
            <button type="button" onClick={() => say("out")} disabled={busy}>Can&rsquo;t make it</button>
          </div>
        </>
      )}
      {error && <p className="status error" role="alert">{error}</p>}
    </div>
  );
}

export function ShareLink({ path, text, label, quiet = false }: { path: string; text: string; label: string; quiet?: boolean }) {
  const [note, setNote] = useState("");
  return (
    <div className="stack" style={{ gap: 6, flex: 1 }}>
      <button type="button" className={`btn${quiet ? " ghost" : ""}`} onClick={async () => setNote(await shareLink(text, new URL(path, window.location.origin).toString()))}>{label}</button>
      {note && <p className="status" role="status" style={{ textAlign: "center" }}>{note}</p>}
    </div>
  );
}

/** Turns "be there by" into "leave by", from roughly where this phone is. */
export function MyLeaveTime() {
  const router = useRouter();
  const [note, setNote] = useState("");
  function ask() {
    if (!navigator.geolocation) return setNote("This browser can't share a location. Set your home area under You.");
    setNote("Working it out…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const home = `${pos.coords.latitude.toFixed(2)},${pos.coords.longitude.toFixed(2)}`;
        document.cookie = `home=${home}; path=/; max-age=31536000; samesite=lax`;
        document.cookie = "homeLabel=; path=/; max-age=0";
        try {
          localStorage.setItem("home", home);
        } catch {}
        router.refresh();
      },
      () => setNote("Couldn't get your location. You can set your home area under You."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }
  return (
    <div className="stack" style={{ gap: 6 }}>
      <button type="button" className="btn small ghost" onClick={ask}>When should I leave?</button>
      <p className="note" role="status">{note || "Uses roughly where you are now as your home area. Nobody in the plan sees it."}</p>
    </div>
  );
}

export function OwnerTools({ planId, off }: { planId: string; off: boolean }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(what: "off" | "back-on") {
    if (what === "off" && !sure) return setSure(true);
    setBusy(true);
    const r = await crew("/api/plans", { do: what, id: planId });
    setBusy(false);
    setSure(false);
    if (r.error) setError(r.error);
    else router.refresh();
  }
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row" style={{ justifyContent: "center", gap: 8 }}>
        {off ? (
          <button type="button" className="quiet-link" onClick={() => run("back-on")} disabled={busy} style={{ color: "#FFC56B" }}>Put it back on</button>
        ) : (
          <>
            <Link href={`/plan/new?plan=${planId}`} className="quiet-link">Change the plan</Link>
            <button type="button" className="quiet-link" onClick={() => run("off")} disabled={busy}>{sure ? "Tap again to call it off" : "Call it off"}</button>
          </>
        )}
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
    </div>
  );
}
