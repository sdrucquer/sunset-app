import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import { OpenAnything } from "@/components/MeParts";

export const metadata: Metadata = { title: "Open a link or a code" };

export default function OpenPage() {
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))", gap: 14 }}>
      <BackLink href="/you" label="Back" />
      <h1 className="display h1">Got a link or a code?</h1>
      <p className="sub">Paste a plan, a shared list or a private spot someone sent you. Or type the code from your other phone.</p>
      <OpenAnything />
    </main>
  );
}
