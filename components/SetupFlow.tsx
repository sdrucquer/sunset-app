"use client";

import { useEffect, useState } from "react";
import { DEFAULT_HOME } from "@/lib/constants";

type Platform = "ios" | "android" | "other";
type Quality = "any" | "average" | "great";
type InstallPrompt = Event & { prompt: () => Promise<void> };

const QUALITY_LABELS: { id: Quality; label: string }[] = [
  { id: "any", label: "Any" },
  { id: "average", label: "Good or better" },
  { id: "great", label: "Great or magic" },
];

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing: the setting just won't be remembered.
  }
}

export default function SetupFlow({ only }: { only?: "alerts" | "home" } = {}) {
  const [platform, setPlatform] = useState<Platform>("other");
  const [installed, setInstalled] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [alertsOn, setAlertsOn] = useState(false);
  const [alertNote, setAlertNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [quality, setQuality] = useState<Quality>("average");
  const [sunrise, setSunrise] = useState(false);
  const [home, setHome] = useState<string | null>(null);
  const [homeNote, setHomeNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [place, setPlace] = useState("");

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    setPlatform(ios ? "ios" : /Android/.test(ua) ? "android" : "other");
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setHome(readStore("home"));
    setSunrise(readStore("alert-sunrise") === "1");
    const q = readStore("alert-quality");
    if (q === "any" || q === "average" || q === "great") setQuality(q);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => reg?.pushManager?.getSubscription())
        .then((sub) => setAlertsOn(Boolean(sub)))
        .catch(() => {});
    }
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function saveSubscription(sub: PushSubscription, q: Quality, homeValue: string | null) {
    const [lat, lon] = (homeValue ?? `${DEFAULT_HOME.lat},${DEFAULT_HOME.lon}`).split(",").map(Number);
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON(), home: { lat, lon }, minQuality: q, sunrise: readStore("alert-sunrise") === "1" }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Couldn't save your alert sign-up.");
    }
  }

  async function currentSubscription(): Promise<PushSubscription | null> {
    const reg = await navigator.serviceWorker.getRegistration();
    return (await reg?.pushManager?.getSubscription()) ?? null;
  }

  async function turnOnAlerts() {
    setAlertNote(null);
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setAlertNote({
        text: platform === "ios" ? "On iPhone, alerts only work from the Home Screen app. Finish step 1, then open the app from its icon." : "This browser can't receive alerts. Try Chrome or Safari.",
        error: true,
      });
      return;
    }
    setBusy(true);
    try {
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const keyRes = await fetch("/api/push/key");
      const keyData = (await keyRes.json().catch(() => ({}))) as { publicKey?: string; error?: string };
      if (!keyRes.ok || !keyData.publicKey) throw new Error(keyData.error ?? "Couldn't reach the alert service.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Alerts are blocked for this app. Allow notifications in your phone's settings, then try again.");
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(keyData.publicKey) }));
      await saveSubscription(sub, quality, home);
      setAlertsOn(true);
      setAlertNote({ text: "Alerts are on." });
    } catch (err) {
      setAlertNote({ text: err instanceof Error ? err.message : "Something went wrong turning on alerts.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setAlertNote(null);
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (!sub) throw new Error("Turn on alerts first.");
      const res = await fetch("/api/push/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "The test alert didn't send.");
      setAlertNote({ text: "Test alert sent. It should arrive within a few seconds." });
    } catch (err) {
      setAlertNote({ text: err instanceof Error ? err.message : "The test alert didn't send.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function changeQuality(q: Quality) {
    setQuality(q);
    writeStore("alert-quality", q);
    try {
      const sub = "serviceWorker" in navigator ? await currentSubscription() : null;
      if (sub) await saveSubscription(sub, q, home);
    } catch {
      setAlertNote({ text: "Couldn't save that setting. Try again in a minute.", error: true });
    }
  }

  async function changeSunrise(on: boolean) {
    setSunrise(on);
    writeStore("alert-sunrise", on ? "1" : "0");
    try {
      const sub = "serviceWorker" in navigator ? await currentSubscription() : null;
      if (sub) await saveSubscription(sub, quality, home);
    } catch {
      setAlertNote({ text: "Couldn't save that setting. Try again in a minute.", error: true });
    }
  }

  async function saveHome(lat: number, lon: number, note: string) {
    const value = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    document.cookie = `home=${value}; path=/; max-age=31536000; samesite=lax`;
    document.cookie = "here=; path=/; max-age=0";
    writeStore("home", value);
    setHome(value);
    setHomeNote({ text: note });
    try {
      const sub = "serviceWorker" in navigator ? await currentSubscription() : null;
      if (sub) await saveSubscription(sub, quality, value);
    } catch {
      // The area is saved on the phone; the alert sign-up picks it up next time.
    }
  }

  function useMyLocation() {
    setHomeNote(null);
    if (!("geolocation" in navigator)) {
      setHomeNote({ text: "This browser can't share a location. Use Pottstown instead.", error: true });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.cookie = "homeLabel=; path=/; max-age=0";
        saveHome(pos.coords.latitude, pos.coords.longitude, "Home area saved, rounded to about a kilometre. Drive times are measured from there.");
      },
      () => setHomeNote({ text: "Couldn't get a location. Check location permission, or use Pottstown.", error: true }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  async function findPlace() {
    setHomeNote(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(place)}`);
      const data = (await res.json().catch(() => ({}))) as { lat?: number; lon?: number; place?: string; error?: string };
      if (!res.ok || data.lat == null || data.lon == null) {
        setHomeNote({ text: data.error ?? "Couldn't find that place.", error: true });
        return;
      }
      document.cookie = `homeLabel=${encodeURIComponent(data.place ?? "")}; path=/; max-age=31536000; samesite=lax`;
      await saveHome(data.lat, data.lon, `Home area set near ${data.place}. Drive times are measured from there.`);
    } catch {
      setHomeNote({ text: "No connection. Try again in a moment.", error: true });
    }
  }

  const needsInstallFirst = platform === "ios" && !installed;

  return (
    <div className="stack" style={{ gap: 10 }}>
      {!only && <section className={`card${installed ? "" : " lead"} stack`} style={{ gap: 10 }} aria-label="Step 1: add to Home Screen">
        <div className="step">
          <span className={`step-num${installed ? " done" : ""}`}>{installed ? "✓" : "1"}</span>
          <div className="stack" style={{ gap: 4 }}>
            <strong>{installed ? "On your Home Screen" : "Add it to your Home Screen"}</strong>
            {installed ? (
              <span className="note">You&rsquo;re running the installed app.</span>
            ) : platform === "ios" ? (
              <ol className="note" style={{ margin: 0, paddingLeft: 18 }}>
                <li>Open this page in Safari.</li>
                <li>Tap Share, the square with an arrow.</li>
                <li>Choose Add to Home Screen.</li>
                <li>Open the app from its new icon and come back here.</li>
              </ol>
            ) : installPrompt ? (
              <span className="note">One tap installs it like any other app.</span>
            ) : (
              <span className="note">Open your browser&rsquo;s menu and choose Install app or Add to Home screen.</span>
            )}
          </div>
        </div>
        {!installed && installPrompt && (
          <button type="button" className="btn small" onClick={() => installPrompt.prompt()}>
            Install
          </button>
        )}
      </section>}

      {only !== "home" && <section className="card stack" style={{ gap: 10 }} aria-label="Step 2: turn on alerts">
        <div className="step">
          <span className={`step-num${alertsOn ? " done" : ""}`}>{alertsOn ? "✓" : "2"}</span>
          <div className="stack" style={{ gap: 4 }}>
            <strong>{alertsOn ? "Alerts are on" : "Turn on alerts"}</strong>
            <span className="note">{needsInstallFirst ? "iPhone only allows alerts from the Home Screen app, so do step 1 first." : "One tap. You choose how good a sunset has to be."}</span>
          </div>
        </div>
        <div role="group" aria-label="Alert me for" className="row" style={{ gap: 6 }}>
          {QUALITY_LABELS.map((q) => (
            <button key={q.id} type="button" className="choice" aria-pressed={quality === q.id} onClick={() => changeQuality(q.id)} style={{ flex: q.id === "average" ? 1.6 : 1, minHeight: 44, fontSize: 13, borderRadius: 12 }}>
              {q.label}
            </button>
          ))}
        </div>
        <label className="row" style={{ gap: 12, minHeight: 44, cursor: "pointer" }}>
          <input type="checkbox" checked={sunrise} onChange={(e) => changeSunrise(e.target.checked)} style={{ width: 22, height: 22, accentColor: "#FFC56B", flexShrink: 0 }} />
          <span className="stack"><span style={{ fontSize: 14, fontWeight: 600 }}>Sunrises too</span><span className="note">Sent around 8 the evening before, so you can set an alarm.</span></span>
        </label>
        {!alertsOn ? (
          <button type="button" className="btn small" onClick={turnOnAlerts} disabled={busy || needsInstallFirst}>
            {busy ? "Turning on…" : "Turn on alerts"}
          </button>
        ) : (
          <button type="button" className="btn small ghost" onClick={sendTest} disabled={busy}>
            {busy ? "Sending…" : "Send me a test alert"}
          </button>
        )}
        {alertNote && <p className={`status${alertNote.error ? " error" : ""}`} role={alertNote.error ? "alert" : "status"}>{alertNote.text}</p>}
      </section>}

      {only !== "alerts" && <section className="card stack" style={{ gap: 10 }} aria-label="Step 3: set your home area">
        <div className="step">
          <span className={`step-num${home ? " done" : ""}`}>{home ? "✓" : "3"}</span>
          <div className="stack" style={{ gap: 4 }}>
            <strong>{home ? "Home area saved" : "Set your home area"}</strong>
            <span className="note">Alerts are worked out before you open the app, so we need a rough starting point. Type an address, town or ZIP. We keep only the rough area (about a kilometre), never the exact address.</span>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input className="field" type="text" autoComplete="street-address" aria-label="Address, town or ZIP code" placeholder="Address, town or ZIP" value={place} onChange={(e) => setPlace(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
          <button type="button" className="btn small" style={{ width: "auto" }} onClick={findPlace}>Set</button>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={useMyLocation}>
            Use where I am
          </button>
          <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={() => {
            document.cookie = "homeLabel=Pottstown; path=/; max-age=31536000; samesite=lax";
            saveHome(DEFAULT_HOME.lat, DEFAULT_HOME.lon, "Home area set to Pottstown. Drive times are measured from there.");
          }}>
            Use Pottstown
          </button>
        </div>
        {homeNote && <p className={`status${homeNote.error ? " error" : ""}`} role={homeNote.error ? "alert" : "status"}>{homeNote.text}</p>}
      </section>}
    </div>
  );
}
