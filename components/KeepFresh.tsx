"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reloads the screen's data when the app is reopened after a while, and at the
 * moment it goes out of date (the last leave-by time passing).
 */
export default function KeepFresh({ until }: { until?: string }) {
  const router = useRouter();
  useEffect(() => {
    let loaded = Date.now();
    const again = () => {
      loaded = Date.now();
      router.refresh();
    };
    const seen = () => {
      if (document.visibilityState === "visible" && Date.now() - loaded > 5 * 60000) again();
    };
    document.addEventListener("visibilitychange", seen);
    const wait = until ? new Date(until).getTime() - Date.now() + 1000 : -1;
    const timer = wait > 0 && wait < 24 * 3600000 ? setTimeout(again, wait) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", seen);
      clearTimeout(timer);
    };
  }, [router, until]);
  return null;
}
