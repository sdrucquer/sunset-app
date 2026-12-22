"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { inApp as standalone, isPhone } from "@/lib/install";
import InstallGuide from "./InstallGuide";
import Sky from "./Sky";
import SetupFlow from "./SetupFlow";

type Step = "intro" | "install" | "home" | "alerts" | "done";

// First-open walkthrough, one thing per screen. On iPhone the Home Screen app
// keeps its own storage, so opening the new icon starts here again and skips
// straight past the install step.
export default function Welcome({ from }: { from?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);
  const [installed, setInstalled] = useState(false);
  const [phone, setPhone] = useState(true);
  const [name, setName] = useState("");

  useEffect(() => {
    const inApp = standalone();
    setInstalled(inApp);
    setPhone(isPhone());
    setStep(inApp ? "home" : "intro");
    try {
      setName(localStorage.getItem("my-name") ?? "");
    } catch {}
  }, []);

  function finish() {
    try {
      localStorage.setItem("onboarded", "1");
    } catch {}
    document.cookie = "onboarded=1; path=/; max-age=31536000; samesite=lax";
    router.replace("/");
  }

  if (!step) return null;
  const order: Step[] = ["install", "home", "alerts"];
  const at = order.indexOf(step);

  return (
    <>
    <div className="hero" style={{ height: step === "intro" ? 300 : 132 }}>
      <Sky height={step === "intro" ? 300 : 132} mood={step === "alerts" ? "dusk" : step === "intro" ? "tonight" : "leave"} />
      {step === "intro" && (
        <div className="hero-text">
          <h1 className="display" style={{ fontSize: 40, lineHeight: "44px" }}>Never miss a good sunset again.</h1>
        </div>
      )}
    </div>
    <main className="body" style={{ gap: 16 }}>
      {at >= 0 && (
        <div className="dots" aria-hidden="true">
          {order.map((s, i) => (
            <i key={s} className={i <= at ? "on" : ""} />
          ))}
        </div>
      )}

      {step === "intro" && (
        <div className="stack" style={{ gap: 14, flex: 1 }}>
          <p className="sub">Sunset tells you when tonight&rsquo;s sky is worth it, picks a spot nearby, and gives you one number: when to leave.</p>
          <ul className="facts" style={{ fontSize: 15, lineHeight: "22px", gap: 8 }}>
            <li>An alert about 30 minutes before you&rsquo;d need to go</li>
            <li>Drive and walk times worked out for you</li>
            <li>The real time the sun disappears at that spot</li>
          </ul>
          <button type="button" className="btn" style={{ marginTop: "auto" }} onClick={() => setStep("install")}>{phone ? "Get the app" : "Set it up"}</button>
          {phone ? <p className="note" style={{ textAlign: "center" }}>Free. No App Store, no account.</p> : <button type="button" className="quiet-link" onClick={finish}>Just look around</button>}
        </div>
      )}

      {step === "install" && <InstallGuide onSkip={finish} />}

      {step === "home" && (
        <div className="stack" style={{ gap: 14, flex: 1 }}>
          <span className="label">Step 2 of 3</span>
          <h1 className="display h1">{installed ? "You're in. Two quick things." : "Two quick things."}</h1>
          <label className="stack" style={{ gap: 6 }}>
            <span className="note">Your first name, so friends see who invited them</span>
            <input
              className="field"
              type="text"
              autoComplete="given-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                try {
                  localStorage.setItem("my-name", e.target.value);
                } catch {}
              }}
            />
          </label>
          <SetupFlow only="home" />
          {installed && <Link href="/open" className="quiet-link">Used the website before? Bring your lists over with a code</Link>}
          <button type="button" className="btn" style={{ marginTop: "auto" }} onClick={() => setStep("alerts")}>Next</button>
        </div>
      )}

      {step === "alerts" && (
        <div className="stack" style={{ gap: 14, flex: 1 }}>
          <span className="label">Step 3 of 3</span>
          <h1 className="display h1">Want a nudge on the good nights?</h1>
          <p className="sub">One alert, only when the sunset clears the bar you set, in time for you to get there.</p>
          <SetupFlow only="alerts" />
          <button type="button" className="btn" style={{ marginTop: "auto" }} onClick={finish}>Show me the next one</button>
        </div>
      )}
    </main>
    </>
  );
}
