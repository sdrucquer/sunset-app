"use client";

import { useEffect, useState } from "react";
import { cleanName } from "@/lib/share";

type Props = { path: string; picture: string; alt: string; messages: string[] };

// Pick or write a message, see the picture that goes with it, then hand both to the phone's share sheet.
export default function ShareForm({ path, picture, alt, messages }: Props) {
  const [message, setMessage] = useState(messages[0]);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    try {
      setName(cleanName(localStorage.getItem("my-name")));
    } catch {}
  }, []);

  function link(): string {
    const url = new URL(path, window.location.origin);
    if (name) url.searchParams.set("from", name);
    return url.toString();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${message.trim()} ${link()}`.trim());
      setNote("Copied. Paste it anywhere.");
    } catch {
      setNote("Couldn't copy on this phone. Try the Share button.");
    }
  }

  async function share() {
    setNote("");
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: message.trim(), url: link() });
    } catch (err) {
      // Closing the share sheet is not an error.
      if ((err as Error).name !== "AbortError") await copy();
    }
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture} alt={alt} width={1200} height={630} style={{ width: "100%", height: "auto", aspectRatio: "1200 / 630", borderRadius: 18, background: "#3A2350", display: "block" }} />
      <label className="stack" style={{ gap: 6 }}>
        <span className="note">Your message</span>
        <textarea className="field" rows={3} maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} style={{ resize: "vertical" }} />
      </label>
      <div className="stack" style={{ gap: 8 }} role="group" aria-label="Message ideas">
        {messages.filter((m) => m !== message).map((m) => (
          <button key={m} type="button" className="choice" onClick={() => setMessage(m)} style={{ minHeight: 44, padding: "9px 14px", fontSize: 14, fontWeight: 500, textAlign: "left", borderRadius: 14 }}>{m}</button>
        ))}
      </div>
      <button type="button" className="btn" onClick={share}>Share</button>
      <button type="button" className="quiet-link" onClick={copy}>Copy message and link</button>
      {note && <p className="status" role="status" style={{ textAlign: "center" }}>{note}</p>}
      <p className="note" style={{ textAlign: "center" }}>{name ? `They'll see it's from ${name}. ` : ""}No account needed to open it.</p>
    </div>
  );
}
