"use client";

import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";

function applyTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "night" ? "paper" : "night";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

export function ThemeToggle() {
  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !document.startViewTransition) return applyTheme();

    // The new theme spreads out from the button like spilled ink.
    const box = event.currentTarget.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty("--ink-x", `${box.left + box.width / 2}px`);
    root.style.setProperty("--ink-y", `${box.top + box.height / 2}px`);
    document.startViewTransition(applyTheme);
  }

  return (
    <button className="toggle" type="button" onClick={toggle} aria-label="Switch between light and dark theme">
      <Moon className="when-paper" aria-hidden="true" />
      <Sun className="when-night" aria-hidden="true" />
    </button>
  );
}
