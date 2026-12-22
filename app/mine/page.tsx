import type { Metadata } from "next";
import AcceptMine from "@/components/AcceptMine";
import BackLink from "@/components/BackLink";

export const metadata: Metadata = { title: "A private spot", robots: { index: false } };

// Where a "send to family" link lands. The location is after the # in the link, which browsers never send to us.
export default function MinePage() {
  return (
    <main className="body" style={{ paddingTop: "calc(72px + env(safe-area-inset-top))" }}>
      <BackLink href="/" label="Back" />
      <AcceptMine />
    </main>
  );
}
