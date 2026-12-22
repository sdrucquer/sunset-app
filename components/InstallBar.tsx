"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { inApp, isPhone } from "@/lib/install";

/** On a phone's browser, every main screen carries the way to the Home Screen app. It never shows inside the app. */
export default function InstallBar() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(isPhone() && !inApp()), []);
  if (!show) return null;
  return (
    <Link href="/install" className="installbar">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" width={38} height={38} />
      <span className="stack" style={{ flex: 1, minWidth: 0 }}>
        <strong>You&rsquo;re on the website</strong>
        <span>Get the app for sunset alerts</span>
      </span>
      <span className="get">Get it</span>
    </Link>
  );
}
