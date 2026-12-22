// Talking to the plan, list and people routes from the phone.
export type Reply = { ok?: boolean; error?: string; id?: string; spot?: string; code?: string; name?: string };

async function endpoint(): Promise<string | undefined> {
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    return (await reg?.pushManager?.getSubscription())?.endpoint;
  } catch {
    return undefined;
  }
}

export async function crew(url: "/api/plans" | "/api/lists" | "/api/me", body: Record<string, unknown>): Promise<Reply> {
  if (typeof body.name === "string" && body.name) {
    try {
      localStorage.setItem("my-name", body.name);
    } catch {}
  }
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, endpoint: await endpoint() }) }).catch(() => null);
  if (!res) return { error: "No connection. Try again when you have signal." };
  const data = (await res.json().catch(() => ({}))) as Reply;
  return res.ok ? data : { error: data.error ?? "That didn't save. Try again in a minute." };
}

export function savedName(): string {
  try {
    return localStorage.getItem("my-name") ?? "";
  } catch {
    return "";
  }
}

/** Opens the phone's share sheet, or copies the link where there isn't one. Returns a note to show. */
export async function shareLink(text: string, url: string): Promise<string> {
  try {
    if (navigator.share) {
      await navigator.share({ text, url });
      return "";
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "Copied. Paste it in your group chat.";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "" : "Couldn't open the share sheet. Try again.";
  }
}
