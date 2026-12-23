"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Asked, Call, Candidate, NewPhoto, Suggestion } from "@/lib/review";

type Lost = { winter: number; spring: number; summer: number } | null;

async function send(url: string, body: unknown): Promise<string | null> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (res?.ok) return null;
  return ((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "No connection. Try again.";
}

function useDo() {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function run(label: string, url: string, body: unknown) {
    setBusy(label);
    setError("");
    const err = await send(url, body);
    if (err) setError(err);
    else router.refresh();
    setBusy("");
    return !err;
  }
  return { busy, error, run, setBusy, setError };
}

export function UnlockForm({ first }: { first: boolean }) {
  const { busy, error, run } = useDo();
  const [code, setCode] = useState("");
  return (
    <form className="stack" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); run("Checking…", "/api/review", { do: "unlock", code }); }}>
      <h1 className="display h1">{first ? "Pick a passcode" : "Review spots"}</h1>
      <p className="sub">{first ? "Whoever sets this decides what goes in the app. Share it only with the people helping you. Don't reuse a password from somewhere else." : "Enter the passcode to see what's waiting."}</p>
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Passcode, 6 characters or more</span>
        <input className="field" type="password" autoComplete={first ? "new-password" : "current-password"} value={code} onChange={(e) => setCode(e.target.value)} />
      </label>
      {error && <p className="status error" role="alert">{error}</p>}
      <button type="submit" className="btn" disabled={!!busy}>{busy || (first ? "Set passcode" : "Open")}</button>
    </form>
  );
}

const early = (n: number) => (n <= 1 ? "on time" : `${n} min early`);
const late = (n: number) => (n <= 1 ? "on time" : `${n} min late`);
const mapUrl = (p: { lat: number; lon: number }) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;

export function CandidateCard({ c, west, east, drive, walk }: { c: Candidate; west: Lost; east: Lost; drive: number; walk: number | null }) {
  const { busy, error, run } = useDo();
  const s = c.spot;
  const word = c.verdict === "strong" ? "Good bet" : c.verdict === "maybe" ? "Worth a look" : "I'd skip it";
  return (
    <article className="card stack" style={{ gap: 10, overflow: "hidden" }}>
      {s.photo ? <div role="img" aria-label={`The view at ${s.name}`} style={{ height: 150, margin: "-14px -16px 2px", background: `#3A2350 url("${s.photo.src}") center / cover no-repeat` }} /> : <span className="note">No free photo found yet</span>}
      <div className="stack" style={{ gap: 4 }}>
        <span className={`tag${c.verdict === "strong" ? "" : " quiet"}`}>{word}</span>
        <span className="pick-name">{s.name}</span>
        <span className="note">{s.town} · {drive} min drive{walk ? ` · ${walk} min ${s.walkWord}` : ""}</span>
      </div>
      <p className="sub" style={{ fontSize: 14, lineHeight: "20px" }}>{c.why}</p>
      <div className="stack" style={{ gap: 5 }}>
        {west ? <div className="kv"><span>Sun goes</span><span>{early(west.winter)} in Dec, {early(west.summer)} in Jun</span></div> : <div className="kv"><span>Sun goes</span><span>hills not checked</span></div>}
        {east && s.sunrise.ok && <div className="kv"><span>Sun shows</span><span>{late(east.winter)} in Dec, {late(east.summer)} in Jun</span></div>}
        <div className="kv"><span>Hours</span><span>{s.access}</span></div>
        {c.people && <div className="kv"><span>People say</span><span>{c.people}</span></div>}
      </div>
      <p className="note">
        <a href={mapUrl(s.view)}>See it on the map</a>
        {c.sources.map((x) => <span key={x.url}> · <a href={x.url}>{x.label}</a></span>)}
      </p>
      {!west && <button type="button" className="btn small ghost" disabled={!!busy} onClick={() => run("Checking the hills…", "/api/review/check", { id: s.id, side: "west" })}>{busy || "Check the hills"}</button>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small" style={{ flex: 1 }} disabled={!!busy} onClick={() => run("Adding…", "/api/review", { do: "approve", id: s.id })}>{busy || "Approve"}</button>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} disabled={!!busy} onClick={() => run("…", "/api/review", { do: "pass", id: s.id })}>Pass</button>
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
    </article>
  );
}

export function SuggestionCard({ s, west }: { s: Suggestion; west: Lost }) {
  const { busy, error, run, setBusy, setError } = useDo();
  const [name, setName] = useState(s.name);
  const [blurb, setBlurb] = useState(s.notes ?? "");
  const [open, setOpen] = useState(false);
  const [hike, setHike] = useState(false);
  async function hills() {
    setBusy("Checking the hills, about a minute…");
    const err = (await send("/api/review/check", { id: s.id, side: "west" })) ?? (await send("/api/review/check", { id: s.id, side: "east" }));
    if (err) { setError(err); setBusy(""); } else run("Checking the hills…", "/api/review/check", { id: s.id, side: "west" });
  }
  const box = { width: 22, height: 22, accentColor: "#FFC56B", flexShrink: 0 };
  return (
    <article className="card stack" style={{ gap: 10 }}>
      <span className="pick-name">{s.name}</span>
      <span className="note">{s.by ? `From ${s.by}. ` : ""}{s.view ? <a href={mapUrl(s.view)}>See where to stand</a> : "No pin."}{s.park && <> · <a href={mapUrl(s.park)}>Parking</a></>}</span>
      {west ? <span className="sub" style={{ fontSize: 14 }}>The sun goes {early(west.winter)} in December, {early(west.spring)} in March and {early(west.summer)} in June.</span> : s.view && <button type="button" className="btn small ghost" onClick={hills} disabled={!!busy}>{busy || "Check the hills"}</button>}
      <label className="stack" style={{ gap: 5 }}><span className="note">Name in the app</span><input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
      <label className="stack" style={{ gap: 5 }}><span className="note">One line about it</span><textarea className="field" rows={2} maxLength={240} value={blurb} onChange={(e) => setBlurb(e.target.value)} /></label>
      <label className="row" style={{ gap: 10, minHeight: 40, fontSize: 14 }}><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} style={box} />I checked: it&rsquo;s open at sunset</label>
      <label className="row" style={{ gap: 10, minHeight: 40, fontSize: 14 }}><input type="checkbox" checked={hike} onChange={(e) => setHike(e.target.checked)} style={box} />It&rsquo;s a hike, not just a walk</label>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small" style={{ flex: 1 }} disabled={!!busy || !west} onClick={() => run("Adding…", "/api/review", { do: "approve-suggestion", id: s.id, name, blurb, open, hike })}>Approve</button>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} disabled={!!busy} onClick={() => run("…", "/api/review", { do: "pass-suggestion", id: s.id })}>Pass</button>
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
    </article>
  );
}

const GOOD = { s: "Sunset", r: "Sunrise", b: "Both" } as const;
export function FacingCard({ a }: { a: Asked }) {
  const { busy, error, run } = useDo();
  return (
    <article className="card stack" style={{ gap: 10 }}>
      <span className="pick-name">{a.name}</span>
      <span className="note">People say: {(["s", "r", "b"] as const).filter((g) => a.votes[g]).map((g) => `${GOOD[g].toLowerCase()} ${a.votes[g]}`).join(", ")}. The app says {GOOD[a.now].toLowerCase()}.</span>
      <span className="note" style={{ color: "#FFC56B" }}>Sunrise note: {a.note}</span>
      <div className="row" style={{ gap: 8 }}>
        {(["s", "r", "b"] as const).map((g) => <button key={g} type="button" className={`btn small${g === a.now ? " ghost" : ""}`} style={{ flex: 1 }} disabled={!!busy} onClick={() => run("Saving…", "/api/review", { do: "facing", id: a.id, good: g })}>{GOOD[g]}</button>)}
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
    </article>
  );
}

const nice = (w: string) => w[0].toUpperCase() + w.slice(1);
export function CallRow({ c }: { c: Call }) {
  return (
    <div className="stack" style={{ gap: 2, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
      <span style={{ fontSize: 14 }}><strong>{c.said ? `Said ${nice(c.said)}, saw ${nice(c.saw)}` : `Saw ${nice(c.saw)}`}</strong></span>
      <span className="note">{c.spot} · {c.when} {c.kind}</span>
    </div>
  );
}

export function PhotoCard({ p }: { p: NewPhoto }) {
  const { busy, error, run } = useDo();
  const pick = (what: string) => run("Saving…", "/api/review", { do: what, id: p.id });
  return (
    <article className="card stack" style={{ gap: 10, overflow: "hidden" }}>
      <div role="img" aria-label={`New photo of ${p.spot}`} style={{ height: 210, margin: "-14px -16px 2px", background: `#3A2350 url("/api/posts/${p.id}/photo") center / cover no-repeat` }} />
      <span className="pick-name">{p.spot}</span>
      {p.by && <span className="note">From {p.by}</span>}
      <button type="button" className="btn small" disabled={!!busy} onClick={() => pick("photo-main")}>{busy || "Make it the main photo"}</button>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} disabled={!!busy} onClick={() => pick("photo-keep")}>Leave as is</button>
        <button type="button" className="btn small ghost" style={{ flex: 1 }} disabled={!!busy} onClick={() => pick("photo-down")}>Take it down</button>
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
    </article>
  );
}

export function LiveRow({ id, name }: { id: string; name: string }) {
  const { busy, error, run } = useDo();
  const [sure, setSure] = useState(false);
  return (
    <div className="row" style={{ justifyContent: "space-between", gap: 12, minHeight: 48 }}>
      <Link href={`/spot/${id}`} style={{ fontSize: 15, fontWeight: 600 }}>{name}</Link>
      <button type="button" className="quiet-link" disabled={!!busy} onClick={() => (sure ? run("…", "/api/review", { do: "remove", id }) : setSure(true))}>{error || busy || (sure ? "Tap again to take it out" : "Take out")}</button>
    </div>
  );
}
