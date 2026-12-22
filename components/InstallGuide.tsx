"use client";

import { useEffect, useState } from "react";

type Flow = { kind: "inapp" | "prompt" | "steps"; name?: string; arrow?: "bottom-right" | "bottom-left" | "bottom-center" | "top-right"; steps: [string, string][]; help: [string, string][] };
type InstallPrompt = Event & { prompt: () => Promise<void> };

const OPEN_ICON: [string, string] = ["Open the new Sunset icon", "The rest of setup happens there"];

// Which taps to show depends on the phone and browser. iPhone on iOS 26 hides
// Share behind the ••• button; older iPhones show it in the toolbar.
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
    if (version >= 26)
      // Checked on a real iPhone on iOS 26: the page menu is the lines icon at the left end of the address bar.
      return {
        kind: "steps",
        arrow: "bottom-left",
        steps: [
          ["Tap the three lines", "At the left end of the address bar. Some phones show ••• on the right instead"],
          ["Tap Share", "Second row of the menu"],
          ["Tap View More", "The down arrow at the end of the bottom row"],
          ["Tap Add to Home Screen", "At the bottom of the list"],
          ["Tap Add", "Keep Open as Web App switched on"],
          OPEN_ICON,
        ],
        help: [["Can't find the menu?", "Look for a square with an arrow pointing up anywhere in Safari's toolbar. That is Share. Tap it, then View More, then Add to Home Screen."], ...iosHelp],
      };
    return { kind: "steps", arrow: "bottom-center", steps: [["Tap the Share button", "The square with an arrow, at the bottom"], ["Tap Add to Home Screen", "Scroll down the list if you don't see it"], ["Tap Add", "Top right corner"], OPEN_ICON], help: iosHelp };
  }
  if (/Android/.test(ua))
    return { kind: "steps", arrow: "top-right", steps: [["Tap ⋮", "Top right of Chrome"], ["Tap Add to Home screen", "It may say Install app"], ["Tap Install", ""], OPEN_ICON], help: [["Don't see Add to Home screen?", "Look for Install app in the ⋮ menu, or open this page in Chrome."]] };
  return { kind: "steps", steps: [["Open this page on your phone", "Alerts work best from the phone's Home Screen"], ["Or install it here", "Look for an install icon in the address bar"]], help: [] };
}

export default function InstallGuide({ onSkip }: { onSkip: () => void }) {
  const [flow, setFlow] = useState<Flow | null>(null);
  const [active, setActive] = useState(0);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFlow(detect(navigator.userAgent, /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Walk the highlight through the steps so the eye follows the order.
  useEffect(() => {
    if (!flow || flow.kind !== "steps") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setActive((i) => (i + 1) % flow.steps.length), 2200);
    return () => clearInterval(id);
  }, [flow]);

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

  if (!flow) return <p className="sub">Checking your phone…</p>;

  const safariButtons = (
    <div className="row" style={{ gap: 8 }}>
      <button type="button" className="btn small" style={{ flex: 1 }} onClick={openInSafari}>Open in Safari</button>
      <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );

  return (
    <div className="stack" style={{ gap: 14, flex: 1, paddingBottom: 96 }}>
      <span className="label">Step 1 of 3</span>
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
          <p className="sub">It opens full screen like a real app, and it&rsquo;s the only way a phone lets us send you sunset alerts. The rest of setup continues there. Takes ten seconds.</p>
          {installed ? (
            <p className="status" role="status">Added. Open Sunset from your Home Screen to finish setup.</p>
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
              {flow.name && (
                <div className="card stack" style={{ gap: 8 }}>
                  <strong style={{ fontSize: 14 }}>Easiest: open it in Safari</strong>
                  {safariButtons}
                </div>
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
      <button type="button" className="quiet-link" style={{ marginTop: "auto" }} onClick={onSkip}>Just look around for now</button>
      {flow.kind === "steps" && flow.arrow && !installed && !prompt && (
        <div className={`install-arrow ${flow.arrow}`} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v15M6 13l6 6 6-6" />
          </svg>
        </div>
      )}
    </div>
  );
}
