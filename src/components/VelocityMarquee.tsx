"use client";

import { useEffect, useRef } from "react";

interface VelocityMarqueeProps {
  items: readonly string[];
  accentColor?: string;
  reverse?: boolean;
  velocityRef?: React.RefObject<number>;
  className?: string;
}

/**
 * Scrolltide-inspired kinetic velocity marquee ribbon.
 * Accelerates and skews dynamically with real scroll velocity via GPU transform only.
 */
export function VelocityMarquee({
  items,
  accentColor = "#ff2e55",
  reverse = false,
  velocityRef,
  className = "",
}: VelocityMarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const skewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const skewEl = skewRef.current;
    if (!track || !skewEl) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let offset = reverse ? -50 : 0;
    let smoothVel = 0;
    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const targetVel = velocityRef?.current ?? 0;
      smoothVel += (targetVel - smoothVel) * (1 - Math.exp(-dt * 8));

      const baseDir = reverse ? 1 : -1;
      const speed = 3.2 + Math.min(18, Math.abs(smoothVel) * 0.45);
      offset += baseDir * speed * dt;

      if (offset <= -50) offset += 50;
      if (offset > 0) offset -= 50;

      track.style.transform = `translate3d(${offset.toFixed(3)}%, 0, 0)`;
      const skew = Math.max(-7, Math.min(7, smoothVel * 0.16));
      skewEl.style.transform = `skewX(${skew.toFixed(2)}deg)`;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reverse, velocityRef]);

  const content = (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-8 whitespace-nowrap">
          <span
            className={`font-serif text-[clamp(1.25rem,2.6vw,2rem)] tracking-[0.04em] ${
              i % 2 === 0
                ? "font-light text-white/75"
                : "font-normal italic text-white/40"
            }`}
          >
            {item}
          </span>
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 10px ${accentColor}`,
            }}
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden="true"
      className={`relative z-20 w-full overflow-hidden border-y border-white/[0.07] bg-black/45 py-4 backdrop-blur-md select-none ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#050509] to-transparent"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#050509] to-transparent"
      />
      <div ref={skewRef} className="will-change-transform">
        <div ref={trackRef} className="flex w-max will-change-transform">
          {content}
          {content}
        </div>
      </div>
    </div>
  );
}
