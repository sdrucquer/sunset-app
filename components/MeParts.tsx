"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { crew } from "@/lib/crewPhone";

/** A short code that makes another phone, or the Home Screen app, the same person. */
export function MoveCode() {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  async function get() {
    const r = await crew("/api/me", { do: "code" });
    if (r.code) setCode(r.code);
    setNote(r.error ?? "");
  }
  return (
    <section className="card stack" style={{ gap: 8 }}>
      <strong style={{ fontSize: 15 }}>Use the app somewhere else</strong>
      {code ? (
        <>
          <span className="code">{code}</span>
          <span className="note">On the other phone, or in the app on your Home Screen, go to You, then &ldquo;I have a link or a code&rdquo;. It works once, for ten minutes. Don&rsquo;t share it: it signs them in as you.</span>
        </>
      ) : (
        <>
          <span className="note">Bring your plans, lists and friends to a new phone, or from Safari into the app on your Home Screen.</span>
          <button type="button" className="btn small ghost" onClick={get}>Get a code</button>
        </>
      )}
      {note && <p className="status error" role="alert">{note}</p>}
    </section>
  );
}

/** One box for anything someone sent you: a plan, a list, a private spot, or a code. */
export function OpenAnything() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function open() {
    const t = text.trim();
    const path = t.match(/\/(?:p|l|join|invite|spot)\/[A-Za-z0-9-]+(?:\?[^\s#]*)?|\/mine#[A-Za-z0-9_-]+/)?.[0];
    if (path) return path.startsWith("/mine") ? window.location.assign(path) : router.push(path);
    const code = t.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (code.length !== 8) return setError("That doesn't look like a link or a code from this app.");
    setBusy(true);
    const r = await crew("/api/me", { do: "use-code", code });
    setBusy(false);
    if (r.error) return setError(r.error);
    try {
      if (r.name) localStorage.setItem("my-name", r.name);
    } catch {}
    router.replace("/you");
    router.refresh();
  }
  return (
    <form className="stack" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); void open(); }}>
      <input className="field" type="text" aria-label="Link or code" autoCapitalize="none" autoCorrect="off" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="submit" className="btn" disabled={busy || !text.trim()}>{busy ? "Opening…" : "Open it"}</button>
    </form>
  );
}

export function RemoveFriend({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  return (
    <button type="button" className="quiet-link" aria-label={`Remove ${name}`} onClick={async () => {
      if (!sure) return setSure(true);
      await crew("/api/me", { do: "hide", id });
      router.refresh();
    }}>{sure ? "Tap again" : "Remove"}</button>
  );
}
