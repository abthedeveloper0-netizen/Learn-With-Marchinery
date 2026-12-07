"use client";

import { useEffect, useRef, useState } from "react";
import type { ImpactStatItem } from "@/types/database";

const DEFAULT_IMPACT_STATS: ImpactStatItem[] = [
  { target: 15, suffix: "+", label: "Physical Tutorials Conducted" },
  { target: 76, suffix: "+", label: "Students Reached" },
  { target: 19, suffix: "+", label: "Online Tutorials Conducted" },
  { target: 15, suffix: "+", label: "Courses Handled" },
  { target: 7, suffix: "+", label: "Live Tutorial Sessions Organized" },
];

export function ImpactStats({ stats }: { stats?: ImpactStatItem[] }) {
  const items = stats && stats.length > 0 ? stats : DEFAULT_IMPACT_STATS;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [counts, setCounts] = useState<number[]>(() => items.map(() => 0));
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      hasAnimatedRef.current = true;
      setCounts(items.map((s) => s.target));
      return;
    }

    let rafId = 0;

    function startAnimation() {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;

      const durationMs = 950;
      const startTime = performance.now();

      function tick(now: number) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        setCounts(items.map((stat) => Math.round(stat.target * eased)));

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [items]);

  return (
    <div
      ref={containerRef}
      className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
    >
      {items.map((stat, idx) => (
        <div
          key={stat.label}
          className="rounded-xl border border-white/15 bg-white/5 p-4 text-center sm:text-left"
        >
          <p className="font-mono text-2xl font-bold tabular-nums text-brand-white sm:text-3xl">
            {counts[idx] ?? stat.target}
            {stat.suffix}
          </p>
          <p className="mt-1 text-xs leading-snug text-white/80">
            {stat.label}
          </p>
        </div>
      ))}
    </div>
  );
}
