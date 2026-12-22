"use client";

import { useEffect, useState } from "react";

type App = "apple" | "google";

function link(app: App, query: string): string {
  const q = encodeURIComponent(query);
  return app === "apple" ? `https://maps.apple.com/?daddr=${q}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${q}`;
}

// Hands the drive off to the person's maps app, which routes from wherever they are right now.
export default function Directions({ query }: { query: string }) {
  const [app, setApp] = useState<App | null>(null);
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("maps-app");
      if (saved === "apple" || saved === "google") setApp(saved);
    } catch {}
  }, []);

  function pick(choice: App) {
    try {
      localStorage.setItem("maps-app", choice);
    } catch {}
    setApp(choice);
    setChoosing(false);
    window.location.href = link(choice, query);
  }

  if (app && !choosing) {
    return (
      <div className="stack" style={{ gap: 2 }}>
        <a href={link(app, query)} className="btn">Open directions</a>
        <button type="button" className="quiet-link" onClick={() => setChoosing(true)}>
          Opens in {app === "apple" ? "Apple Maps" : "Google Maps"} · Change
        </button>
      </div>
    );
  }
  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="note">Directions start from where you are now. Which maps app do you use?</span>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn" style={{ flex: 1 }} onClick={() => pick("apple")}>Apple Maps</button>
        <button type="button" className="btn" style={{ flex: 1 }} onClick={() => pick("google")}>Google Maps</button>
      </div>
    </div>
  );
}
