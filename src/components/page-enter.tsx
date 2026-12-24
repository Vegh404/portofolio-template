"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Remounts on every route change so the entrance animation plays again. */
export function PageEnter({ children }: { children: ReactNode }) {
  return (
    <div className="enter" key={usePathname()}>
      {children}
    </div>
  );
}
