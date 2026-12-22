"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { inApp } from "@/lib/install";
import InstallGuide from "./InstallGuide";

/** The install steps on their own, for anyone who started on the website. */
export default function GetApp({ children }: { children?: ReactNode }) {
  const [there, setThere] = useState<boolean | null>(null);
  useEffect(() => setThere(inApp()), []);
  if (there === null) return null;
  if (there)
    return (
      <div className="stack" style={{ gap: 14 }}>
        <h1 className="display h1">You&rsquo;re already in the app.</h1>
        <p className="sub">Open it from its icon on your Home Screen any time.</p>
        <Link href="/" className="btn">See the next one</Link>
      </div>
    );
  return <InstallGuide extra={children} />;
}
