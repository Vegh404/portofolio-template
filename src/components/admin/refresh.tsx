"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Asks the server for new numbers every 30 seconds, and right away when the tab is opened again. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
