"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

const HOURS = 3;

/** Where the drive is measured from, and one tap to switch between home and here. "Here" stays on this phone, rounded to about a kilometre, and wears off by itself. Alerts keep using home. */
export default function WhereFrom({ from, here, center = false }: { from: string; here: boolean; center?: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [finding, setFinding] = useState(false);
  const [working, start] = useTransition();
  useEffect(() => setNote(""), [here]);

  function set(value: string) {
    document.cookie = `here=${value}; path=/; max-age=${value ? HOURS * 3600 : 0}; samesite=lax`;
    start(() => router.refresh());
  }
  function find() {
    if (!navigator.geolocation) return setNote("This browser can't share a location. You can change your home area under You.");
    setNote("");
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFinding(false);
        set(`${pos.coords.latitude.toFixed(2)},${pos.coords.longitude.toFixed(2)}`);
      },
      (e) => {
        setFinding(false);
        setNote(e.code === 1 ? "Location is off for this app. Turn it on in your phone's settings, or change your home area under You." : "Couldn't find you. Try again in a moment.");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 },
    );
  }
  const busy = finding || working;
  return (
    <div className={`wherefrom${center ? " center" : ""}`}>
      <span className="note">Drive from {here ? <strong style={{ color: "#FFF4E6" }}>where you are now</strong> : from}</span>
      <button type="button" onClick={() => (here ? set("") : find())} disabled={busy}>
        {!here && !busy && <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 2.5 2.8 10.2l8.2 2.8 2.8 8.2z" /></svg>}
        {finding ? "Finding you…" : working ? "Working it out…" : here ? "Use home" : "Use where I am now"}
      </button>
      {note && <p className="status error" role="alert">{note}</p>}
    </div>
  );
}
