"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MAX_CHECKS } from "@/lib/mine";
import { readMine, saveMine } from "@/lib/minePhone";
import { goingOut } from "@/lib/outPhone";
import { deviceId } from "@/lib/photoPhone";

type Reply = { error?: string; date: string; lost: number; off: number; said: string; saw: string; used: boolean };
const show = (t: number) => new Date(t).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", second: "2-digit" });

/** The tap is what matters, so it comes first. Which spot can wait. */
export default function SunGone({ spots, start }: { spots: { id: string; name: string }[]; start?: string }) {
  const [at, setAt] = useState<number | null>(null);
  const [spot, setSpot] = useState(start ?? "");
  // Once a spot is picked the long list folds away, so Save is right there.
  const [picking, setPicking] = useState(!start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [now, setNow] = useState<number | null>(null);
  // A tap survives the app being closed or losing signal before it's saved.
  useEffect(() => {
    try {
      const kept = Number(localStorage.getItem("sun-gone"));
      if (kept && Date.now() - kept < 6 * 3600000) setAt(kept);
    } catch {}
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  function mark(t: number | null) {
    setAt(t);
    setError("");
    try {
      if (t) localStorage.setItem("sun-gone", String(t));
      else localStorage.removeItem("sun-gone");
    } catch {}
  }

  async function save() {
    if (!spot) return setError("Pick the spot you're at.");
    setBusy(true);
    setError("");
    const res = await fetch("/api/gone", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ spot, at: new Date(at!).toISOString(), device: deviceId() }) }).catch(() => null);
    const r = (await res?.json().catch(() => null)) as Reply | null;
    if (!res?.ok || !r) {
      setBusy(false);
      return setError(r?.error ?? "No connection. Your time is kept on this phone, so you can save it when you have signal.");
    }
    if (spot.startsWith("mine-") && r.used) {
      try {
        await saveMine(readMine().map((s) => (s.id === spot ? { ...s, k: [...(s.k ?? []).filter(([d]) => d !== r.date), [r.date, r.lost] as [string, number]].slice(-MAX_CHECKS) } : s)));
      } catch (e) {
        setBusy(false);
        return setError((e as Error).message);
      }
    }
    try {
      localStorage.removeItem("sun-gone");
    } catch {}
    goingOut({ id: spot, date: r.date, kind: "sunset" });
    setReply(r);
    setBusy(false);
  }

  if (reply) {
    const n = Math.abs(reply.off);
    return (
      <div className="stack" style={{ gap: 18 }}>
        <h1 className="display h1">{n <= 1 ? "We nailed it." : n <= 5 ? "Close. Now it'll be closer." : reply.used ? "Good catch. We were off." : "Thanks. That's a long way off."}</h1>
        <dl className="three">
          <div><dt>We said</dt><dd>{reply.said.replace(/ [AP]M/, "")}</dd></div>
          <div><dt>You saw</dt><dd className="gold">{reply.saw.replace(/ [AP]M/, "")}</dd></div>
          <div><dt>Off by</dt><dd>{n}<small> min</small></dd></div>
        </dl>
        <p className="sub">{reply.used ? "This spot's times use what you saw from now on. It counts most for sunsets around this time of year, so do it again next season." : "We've saved it but won't change the times yet, in case clouds or a hill nearby got in the way first."}</p>
        <p className="sub">Stay a bit if you can. The best color often comes 10 to 20 minutes later. We&rsquo;ll ask how it was after that.</p>
        <Link href="/" className="btn">Done</Link>
        <Link href={`/after/${spot}?k=sunset&d=${reply.date}`} className="quiet-link">Rate the sky now</Link>
      </div>
    );
  }

  if (!at) {
    return (
      <div className="stack" style={{ gap: 22, flex: 1 }}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="display h1">Watching it now?</h1>
          <p className="sub">Tap the moment the last bit of sun drops behind the hills or trees. It makes this spot&rsquo;s times right for everyone.</p>
        </div>
        <button type="button" className="gone-button" onClick={() => mark(Date.now())}>
          <span className="display">Sun&rsquo;s gone</span>
          <span className="note" suppressHydrationWarning>{now ? show(now) : ""}</span>
        </button>
        <p className="note" style={{ textAlign: "center" }}>Only if you saw it go. If clouds hid it, skip this one. Don&rsquo;t stare at the sun while it&rsquo;s still bright.</p>
      </div>
    );
  }
  const picked = spots.find((s) => s.id === spot);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="stack" style={{ gap: 6 }}>
        <span className="label">Got it</span>
        <span className="display gold" style={{ fontSize: 46, lineHeight: "50px", fontWeight: 800 }}>{show(at)}</span>
        <button type="button" className="quiet-link" style={{ alignSelf: "flex-start", padding: 0 }} onClick={() => mark(null)}>Tapped by mistake? Start again</button>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <h2 className="h2">{picked && !picking ? "You're at" : "Where are you?"}</h2>
        {picked && !picking ? (
          <button type="button" className="choice" aria-label={`${picked.name}. Change spot`} onClick={() => setPicking(true)} style={{ minHeight: 52, padding: "0 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, textAlign: "left" }}>
            <span>{picked.name}</span>
            <span className="note" style={{ flexShrink: 0 }}>Change</span>
          </button>
        ) : (
          <>
            <p className="note">Tap your spot, then save.</p>
            {spots.map((s) => <button key={s.id} type="button" className="choice" aria-pressed={spot === s.id} onClick={() => { setSpot(s.id); setPicking(false); setError(""); window.scrollTo({ top: 0 }); }} style={{ minHeight: 52, padding: "0 16px", textAlign: "left" }}>{s.name}</button>)}
          </>
        )}
      </div>
      {error && <p className="status error" role="alert">{error}</p>}
      {picked && !picking && <button type="button" className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save it"}</button>}
    </div>
  );
}
