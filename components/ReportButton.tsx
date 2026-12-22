"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReportButton({ id, shared = false }: { id: string; shared?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sure" | "gone" | "failed">("idle");
  async function report() {
    if (state === "idle") return setState("sure");
    const res = await fetch(`/api/posts/${id}/report`, { method: "POST" }).catch(() => null);
    setState(res?.ok ? "gone" : "failed");
    if (res?.ok) router.refresh();
  }
  return (
    <button type="button" className="quiet-link" style={{ fontSize: 12, padding: "0 6px" }} onClick={report} disabled={state === "gone"}>
      {state === "idle" ? (shared ? "Remove" : "Report") : state === "sure" ? "Tap again to take it down" : state === "gone" ? "Taken down" : "Didn't send. Tap to retry"}
    </button>
  );
}
