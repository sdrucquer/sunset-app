"use client";

import { useState } from "react";

// Share links only for now: no accounts. The friend's page works in any browser.
export default function InviteButton({ spotId, spotName, date }: { spotId: string; spotName: string; date: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}/invite/${spotId}?d=${date}`;
    const text = `Come watch the sunset at ${spotName}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Sunset", text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Closing the share sheet is not an error.
    }
  }

  return (
    <button type="button" className="btn ghost" style={{ width: "auto", fontSize: 15 }} onClick={share}>
      {copied ? "Link copied" : "Invite"}
    </button>
  );
}
