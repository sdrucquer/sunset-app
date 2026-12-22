"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { InstallPrompt } from "@/lib/install";

type Flow = { kind: "inapp" | "prompt" | "steps" | "ask"; name?: string; arrow?: "bottom-right" | "bottom-left" | "bottom-center" | "top-right"; steps: [string, string][]; help: [string, string][] };

const OPEN_ICON: [string, string] = ["Open the new Sunset icon", "The rest of setup happens there"];

// Which taps to show depends on the phone and browser. iPhone on iOS 26 hides
// Share behind the ••• button; older iPhones show it in the toolbar.
const SAFARI_HELP: [string, string][] = [
  ["Add to Home Screen isn't in the list?", "Tap View More, or scroll to the bottom and tap Edit Actions to add it."],
  ["Still stuck?", "Tell us with Send feedback and say which phone you have."],
];

// The three ways Safari shows its menu. Checked against a real iPhone on iOS 26 for "lines".
const SAFARI: Record<"lines" | "dots" | "share", Flow> = {
  lines: {
    kind: "steps",
    arrow: "bottom-left",
    steps: [["Tap the three lines", "At the left end of the address bar"], ["Tap Share", "Second row of the menu"], ["Tap View More", "The down arrow at the end of the bottom row"], ["Tap Add to Home Screen", "At the bottom of the list"], ["Tap Add", "Keep Open as Web App switched on"], OPEN_ICON],
    help: SAFARI_HELP,
  },
  dots: {
    kind: "steps",
    arrow: "bottom-right",
    steps: [["Tap •••", "At the right end of the address bar"], ["Tap Share", "Near the top of the menu"], ["Tap View More", "If you don't see Add to Home Screen straight away"], ["Tap Add to Home Screen", "Near the bottom of the list"], ["Tap Add", "Keep Open as Web App switched on"], OPEN_ICON],
    help: SAFARI_HELP,
  },
  share: {
    kind: "steps",
    arrow: "bottom-center",
    steps: [["Tap the Share button", "The square with an arrow pointing up"], ["Tap Add to Home Screen", "Scroll down the list, or tap View More"], ["Tap Add", "Top right corner"], OPEN_ICON],
    help: SAFARI_HELP,
  },
};

function detect(ua: string, touchMac: boolean): Flow {
  const ios = /iPhone|iPad|iPod/.test(ua) || touchMac;
  const iosHelp: [string, string][] = [
    ["Add to Home Screen isn't in the list?", "Tap View More, or scroll to the bottom and tap Edit Actions to add it."],
    ["Still stuck?", "Open this page in Safari, which always has it."],
  ];
  if (/Instagram|FBAN|FBAV|FB_IAB|Snapchat|musical_ly|TikTok|BytedanceWebview|LinkedInApp|Twitter|Discord|\bLine\//i.test(ua)) return { kind: "inapp", steps: [], help: [] };
  if (ios && /CriOS/.test(ua))
    return { kind: "steps", arrow: "top-right", steps: [["Tap the Share button", "In the address bar, top right"], ["Tap Add to Home Screen", "Scroll down the list if you don't see it"], ["Tap Add", "Top right corner"], OPEN_ICON], help: iosHelp };
  if (ios && /FxiOS|EdgiOS|OPiOS|GSA\//.test(ua))
    return { kind: "steps", name: "this browser", steps: [["Open the browser's menu", ""], ["Tap Share", ""], ["Tap Add to Home Screen", ""], OPEN_ICON], help: iosHelp };
  if (ios) {
    const version = Number(ua.match(/Version\/(\d+)/)?.[1] ?? ua.match(/OS (\d+)_/)?.[1] ?? 0);
    // Safari's toolbar differs by iOS version and by a setting, and a page can't see which one
    // is showing. So from iOS 26 on we ask; older iPhones all have Share in the bottom toolbar.
    if (version >= 26) return { kind: "ask", steps: [], help: iosHelp };
    return SAFARI.share;
  }
  if (/Android/.test(ua)) {
    const androidHelp: [string, string][] = [["Don't see it?", "Look for Install app or Add to Home screen in the browser's menu, or open this page in Chrome."]];
    if (/SamsungBrowser/.test(ua))
      return { kind: "steps", arrow: "bottom-right", steps: [["Tap the three lines", "Bottom right of Samsung Internet"], ["Tap Add to", "It may say Add page to"], ["Tap Home screen", ""], ["Tap Add", ""], OPEN_ICON], help: androidHelp };
    if (/Firefox/.test(ua))
      return { kind: "steps", steps: [["Tap ⋮", "By the address bar"], ["Tap Add to Home screen", "It may say Install"], ["Tap Add", ""], OPEN_ICON], help: androidHelp };
    return { kind: "steps", arrow: "top-right", steps: [["Tap ⋮", "Top right of Chrome"], ["Tap Add to Home screen", "It may say Install app"], ["Tap Install", ""], OPEN_ICON], help: androidHelp };
  }
  return { kind: "steps", steps: [["Open this link on your phone", "Sunset is made for a phone: copy the link below and text it to yourself"], ["Or install it on this computer", "Look for an install icon at the right end of the address bar"]], help: [] };
}

/** `onSkip` is only there during setup. `extra` goes under the steps. */
export default function InstallGuide({ onSkip, extra }: { onSkip?: () => void; extra?: ReactNode }) {
  const [leaving, setLeaving] = useState(false);
  const [detected, setFlow] = useState<Flow | null>(null);
  const [active, setActive] = useState(0);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [safari, setSafari] = useState<"lines" | "dots" | "share" | null>(null);

  useEffect(() => {
    setFlow(detect(navigator.userAgent, /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
    try {
      const saved = localStorage.getItem("safari-menu");
      if (saved === "lines" || saved === "dots" || saved === "share") setSafari(saved);
    } catch {}
    const onPrompt = () => setPrompt(window.sunsetInstall ?? null);
    onPrompt();
    const onInstalled = () => setInstalled(true);
    window.addEventListener("can-install", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("can-install", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Walk the highlight through the steps so the eye follows the order.
  useEffect(() => {
    const current = detected?.kind === "ask" && safari ? SAFARI[safari] : detected;
    if (!current || current.kind !== "steps") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const count = current.steps.length;
    const id = setInterval(() => setActive((i) => (i + 1) % count), 2200);
    return () => clearInterval(id);
  }, [detected, safari]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link, then paste it into Safari", window.location.origin);
    }
  }

  function openInSafari() {
    // This address opens Safari from inside other apps on recent iPhones. If nothing happens, fall back to copying.
    let left = false;
    const seen = () => {
      if (document.visibilityState === "hidden") left = true;
    };
    document.addEventListener("visibilitychange", seen);
    window.location.href = "x-safari-" + window.location.origin;
    setTimeout(() => {
      document.removeEventListener("visibilitychange", seen);
      if (!left) copyLink();
    }, 1500);
  }

  if (!detected) return <p className="sub">Checking your phone…</p>;
  // On newer iPhones the steps depend on which button the person says they see.
  const asking = detected.kind === "ask" && !safari;
  const flow: Flow = detected.kind === "ask" && safari ? SAFARI[safari] : detected;

  function choose(kind: "lines" | "dots" | "share") {
    try {
      localStorage.setItem("safari-menu", kind);
    } catch {}
    setActive(0);
    setSafari(kind);
  }

  const safariButtons = (
    <div className="row" style={{ gap: 8 }}>
      <button type="button" className="btn small" style={{ flex: 1 }} onClick={openInSafari}>Open in Safari</button>
      <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );

  return (
    <div className="stack" style={{ gap: 14, flex: 1, paddingBottom: 96 }}>
      {onSkip && <span className="label">Step 1 of 3</span>}
      {flow.kind === "inapp" ? (
        <>
          <h1 className="display h1">Open this in Safari first.</h1>
          <p className="sub">You&rsquo;re in a browser built into another app, which can&rsquo;t add apps to your Home Screen. Open the link in Safari and it walks you through the rest.</p>
          {safariButtons}
          <p className="note">Or tap ••• or the share icon in this app and choose Open in browser.</p>
        </>
      ) : (
        <>
          <h1 className="display h1">Add it to your Home Screen.</h1>
          <p className="sub">It opens full screen like a real app, and it&rsquo;s how you get sunset alerts. {onSkip ? "The rest of setup continues there. " : ""}Takes about ten seconds.</p>
          {installed ? (
            <p className="status" role="status">Added. Now close this and open Sunset from your Home Screen.</p>
          ) : asking ? (
            <div className="stack" style={{ gap: 8 }}>
              <strong style={{ fontSize: 15 }}>Which of these is next to your address bar?</strong>
              <button type="button" className="card pick" style={{ alignItems: "center", textAlign: "left", width: "100%" }} onClick={() => choose("lines")}>
                <svg aria-hidden="true" width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#FFC56B" strokeWidth="2.6" strokeLinecap="round"><path d="M6 10h18M6 15h18M6 20h12" /></svg>
                <span className="stack"><strong>Three lines</strong><span className="note">At the left end of the address bar</span></span>
              </button>
              <button type="button" className="card pick" style={{ alignItems: "center", textAlign: "left", width: "100%" }} onClick={() => choose("dots")}>
                <svg aria-hidden="true" width="30" height="30" viewBox="0 0 30 30" fill="#FFC56B"><circle cx="7" cy="15" r="2.6" /><circle cx="15" cy="15" r="2.6" /><circle cx="23" cy="15" r="2.6" /></svg>
                <span className="stack"><strong>Three dots</strong><span className="note">At the right end of the address bar</span></span>
              </button>
              <button type="button" className="card pick" style={{ alignItems: "center", textAlign: "left", width: "100%" }} onClick={() => choose("share")}>
                <svg aria-hidden="true" width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#FFC56B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4v14M10 8.500L15 4l5 4.500M9 13H7v13h16V13h-2" /></svg>
                <span className="stack"><strong>A square with an arrow</strong><span className="note">The Share button, in the toolbar</span></span>
              </button>
            </div>
          ) : prompt ? (
            <button type="button" className="btn" onClick={() => prompt.prompt()}>Add to Home Screen</button>
          ) : (
            <>
              <ol className="install-steps">
                {flow.steps.map(([title, sub], i) => (
                  <li key={title} className={i === active ? "on" : ""}>
                    <span className="n">{i + 1}</span>
                    <span className="stack" style={{ gap: 2 }}>
                      <strong>{title}</strong>
                      {sub && <span className="note">{sub}</span>}
                    </span>
                  </li>
                ))}
              </ol>
              {detected.kind === "ask" && (
                <button type="button" className="quiet-link" style={{ alignSelf: "flex-start", padding: 0 }} onClick={() => setSafari(null)}>
                  My Safari looks different
                </button>
              )}
              {flow.name && (
                <div className="card stack" style={{ gap: 8 }}>
                  <strong style={{ fontSize: 14 }}>Easiest: open it in Safari</strong>
                  {safariButtons}
                </div>
              )}
              {flow.steps[0]?.[0] === "Open this link on your phone" && (
                <button type="button" className="btn small ghost" onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</button>
              )}
              {flow.help.length > 0 && (
                <button type="button" className="quiet-link" style={{ alignSelf: "flex-start", padding: 0 }} onClick={() => setHelp((v) => !v)} aria-expanded={help}>
                  {help ? "Hide help" : "Can't find it?"}
                </button>
              )}
              {help && (
                <div className="card stack" style={{ gap: 10, borderColor: "transparent" }}>
                  {flow.help.map(([q, a]) => (
                    <p key={q} className="note" style={{ color: "#E2D2E8" }}>
                      <strong style={{ display: "block", color: "#FFF4E6" }}>{q}</strong>
                      {a}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
      {extra}
      {onSkip && (leaving ? (
        <div className="card stack" style={{ gap: 10, marginTop: "auto" }}>
          <strong style={{ fontSize: 16 }}>Use the website instead?</strong>
          <span className="note" style={{ color: "#E2D2E8" }}>There&rsquo;s no icon to open, so you&rsquo;d need to find this page again each time. On iPhone you also won&rsquo;t get alerts.</span>
          <button type="button" className="btn small" onClick={() => { setLeaving(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Show me how to add it</button>
          <button type="button" className="quiet-link" onClick={onSkip}>Use the website</button>
        </div>
      ) : <button type="button" className="quiet-link" style={{ marginTop: "auto" }} onClick={() => setLeaving(true)}>I can&rsquo;t add it right now</button>)}
      {!asking && flow.kind === "steps" && flow.arrow && !installed && !prompt && (
        <div className={`install-arrow ${flow.arrow}`} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v15M6 13l6 6 6-6" />
          </svg>
        </div>
      )}
    </div>
  );
}
