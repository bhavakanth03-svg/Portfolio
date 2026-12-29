"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { portfolioSfx } from "@/lib/sfx";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement, offset?: number) => void;
  velocityRef: React.RefObject<number>;
  progressRef: React.RefObject<number>;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  if (!ctx) {
    throw new Error("useSmoothScroll must be used within SmoothScrollProvider");
  }
  return ctx;
}

interface SmoothScrollProviderProps {
  enabled: boolean;
  reducedMotion: boolean;
  children: ReactNode;
}

/**
 * Syncs Lenis liquid-smooth scrolling directly into GSAP's ticker & ScrollTrigger,
 * exposing live scroll velocity & normalized page progress without triggering React re-renders.
 */
export function SmoothScrollProvider({
  enabled,
  reducedMotion,
  children,
}: SmoothScrollProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const velocityRef = useRef(0);
  const progressRef = useRef(0);

  useEffect(() => {
    if (!enabled || reducedMotion) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      velocityRef.current = 0;

      const onNativeScroll = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        progressRef.current = Math.max(0, Math.min(1, window.scrollY / max));
      };
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      return () => window.removeEventListener("scroll", onNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", (e: Lenis) => {
      velocityRef.current = e.velocity;
      progressRef.current = e.progress;
      ScrollTrigger.update();
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
      velocityRef.current = 0;
    };
  }, [enabled, reducedMotion]);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, offset = 0) => {
      portfolioSfx.playWarpTransition();
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { offset, duration: 1.25 });
        return;
      }
      if (typeof target === "number") {
        window.scrollTo({ top: target + offset, behavior: "smooth" });
      } else if (typeof target === "string") {
        const el = document.querySelector(target);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    []
  );

  const value = useMemo(
    () => ({ scrollTo, velocityRef, progressRef }),
    [scrollTo]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
