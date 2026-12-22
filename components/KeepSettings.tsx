"use client";

import { useEffect } from "react";
import { readMine } from "@/lib/minePhone";

// Once a day, asks the server to set this phone's settings again so Safari doesn't drop them after a week.
export default function KeepSettings() {
  useEffect(() => {
    try {
      const today = new Date().toDateString();
      if (localStorage.getItem("kept-on") === today) return;
      const cookie = (n: string) => decodeURIComponent(document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]*)`))?.[1] ?? "");
      const body = { home: cookie("home") || localStorage.getItem("home"), homeLabel: encodeURIComponent(cookie("homeLabel")), pace: cookie("pace") || localStorage.getItem("pace"), kind: cookie("kind"), onboarded: cookie("onboarded") || localStorage.getItem("onboarded"), mine: readMine() };
      fetch("/api/keep", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => {
        if (r.ok) localStorage.setItem("kept-on", today);
      }).catch(() => {});
    } catch {}
  }, []);
  return null;
}
