"use client";

import { usePathname } from "next/navigation";
import TabBar from "./TabBar";

// Shown the instant a link is tapped, while the times are worked out.
export default function Waiting() {
  const path = usePathname();
  const tab = path === "/" || path === "/forecast" ? "next" : path === "/spots" ? "spots" : path === "/you" ? "you" : null;
  return (
    <>
      <main className="body waiting" style={{ paddingTop: "calc(28px + env(safe-area-inset-top))", gap: 14 }} aria-busy="true">
        <span className="sr">Loading</span>
        <i style={{ height: 40, width: "46%" }} />
        <i style={{ height: 150 }} />
        <i style={{ height: 96 }} />
        <i style={{ height: 96 }} />
        <i style={{ height: 96 }} />
      </main>
      {tab && <TabBar active={tab} />}
    </>
  );
}
