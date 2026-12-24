"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * A section whose animation starts when it scrolls into view.
 * Without JavaScript it never enters the "wait" state, so the content simply shows.
 */
export function Scene({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.dataset.scene = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.scene = "play";
        observer.disconnect();
      },
      { threshold: 0.45 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={className} ref={ref}>
      {children}
    </section>
  );
}
