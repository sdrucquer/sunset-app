"use client";

import { useEffect } from "react";
import { goingOut } from "@/lib/outPhone";
import type { Kind } from "@/lib/sun";

/** Sits on the "I'm going" screen and remembers the trip. */
export default function GoingOut({ id, date, kind, quiet = false }: { id: string; date: string; kind: Kind; quiet?: boolean }) {
  useEffect(() => goingOut({ id, date, kind }, quiet), [id, date, kind, quiet]);
  return null;
}
