"use client";

import Link from "next/link";
import type { Kind } from "@/lib/sun";

// Sunrise or sunset. The choice is remembered on this phone.
export default function SunSwitch({ kind, path }: { kind: Kind; path: string }) {
  return (
    <nav className="switch" aria-label="Sunrise or sunset">
      {(["sunrise", "sunset"] as const).map((k) => (
        <Link
          key={k}
          href={`${path}?k=${k}`}
          replace
          scroll={false}
          aria-current={k === kind ? "true" : undefined}
          onClick={() => {
            document.cookie = `kind=${k}; path=/; max-age=31536000; samesite=lax`;
          }}
        >
          {k === "sunrise" ? "Sunrise" : "Sunset"}
        </Link>
      ))}
    </nav>
  );
}
