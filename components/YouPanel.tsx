"use client";

import Link from "next/link";
import { crew } from "@/lib/crewPhone";
import { useEffect, useState } from "react";

type LogEntry = { spotName?: string; spotId: string; date: string; rating: string; observedTime?: string };
const PACES = [
  { id: "easy", label: "Easy" },
  { id: "average", label: "Average" },
  { id: "quick", label: "Quick" },
];
const WORDS: Record<string, string> = { dud: "A dud", good: "Good", great: "Great", magic: "Magic", unreal: "Magic" };

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export default function YouPanel() {
  const [name, setName] = useState("");
  const [home, setHome] = useState("");
  const [pace, setPace] = useState("average");
  const [log, setLog] = useState<LogEntry[]>([]);

  useEffect(() => {
    setName(read("my-name"));
    setHome(read("home"));
    setPace(read("pace") || "average");
    try {
      setLog(JSON.parse(read("my-sunsets") || "[]").reverse());
    } catch {}
  }, []);

  function choosePace(id: string) {
    setPace(id);
    write("pace", id);
    document.cookie = `pace=${id}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <section className="card stack" style={{ gap: 10 }}>
        <label className="stack" style={{ gap: 6 }}>
          <span className="note">Your first name, shown on plans and lists</span>
          <input className="field" type="text" value={name} autoComplete="given-name" onChange={(e) => { setName(e.target.value); write("my-name", e.target.value); }} onBlur={() => { if (name.trim()) void crew("/api/me", { do: "name", name: name.trim() }); }} />
        </label>
        <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
          <span className="note">{home ? `Home area saved (${home.replace(",", ", ")})` : "Home area: Pottstown (default)"}</span>
          <Link href="/setup" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 14, fontWeight: 600, textDecoration: "none" }}>Change</Link>
        </div>
      </section>

      <section className="card stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 15 }}>Alerts</strong>
        <span className="note">Turn alerts on, pick how good a sunset has to be, and send yourself a test.</span>
        <Link href="/setup" className="btn small ghost">Alert settings</Link>
      </section>

      <section className="card stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 15 }}>Walking pace</strong>
        <div className="seg" role="group" aria-label="Walking pace">
          {PACES.map((p) => (
            <button key={p.id} type="button" aria-pressed={pace === p.id} onClick={() => choosePace(p.id)}>{p.label}</button>
          ))}
        </div>
        <span className="note">Changes the walk times and leave-by times everywhere.</span>
      </section>

      <section className="card stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 15 }}>My sunsets{log.length ? ` (${log.length})` : ""}</strong>
        {log.length === 0 ? (
          <span className="note">Nothing yet. Rate a sunset after you watch one and it shows up here.</span>
        ) : (
          log.slice(0, 6).map((e, i) => (
            <div key={i} className="row" style={{ justifyContent: "space-between", gap: 12, minHeight: 40 }}>
              <span className="stack">
                <span style={{ fontSize: 14, fontWeight: 600 }}>{e.spotName ?? e.spotId}</span>
                <span className="note">{e.date}{e.observedTime ? ` · sun gone at ${e.observedTime}` : ""}</span>
              </span>
              <span className="tag quiet" style={{ alignSelf: "center", color: "#FFC56B" }}>{WORDS[e.rating] ?? e.rating}</span>
            </div>
          ))
        )}
      </section>

      <div className="row" style={{ gap: 8 }}>
        <Link href="/feedback" className="btn small ghost" style={{ flex: 1 }}>Send feedback</Link>
        <Link href="/suggest" className="btn small ghost" style={{ flex: 1 }}>Add a spot</Link>
      </div>
      <Link href="/review" className="quiet-link">Review spots</Link>
      <Link href="/welcome" className="quiet-link">Run the setup walkthrough again</Link>
      <p className="foot">Your pace and sunset log stay on this phone. Plans and shared lists are kept on our server for the people in them. There are no passwords.</p>
    </div>
  );
}
