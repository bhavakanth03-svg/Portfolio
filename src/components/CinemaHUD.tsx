"use client";

import { useEffect, useRef } from "react";
import { portfolioSfx } from "@/lib/sfx";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import {
  useExperience,
  type ChapterId,
} from "@/components/PortfolioExperience";

const CHAPTERS: readonly { id: ChapterId; code: string; label: string; color: string }[] = [
  { id: "hero", code: "01", label: "Identity", color: "#ff2e55" },
  { id: "video-editing", code: "02", label: "Reels", color: "#ffad75" },
  { id: "web-developer", code: "03", label: "Code", color: "#59c2ff" },
  { id: "contact", code: "04", label: "Connect", color: "#25d366" },
];

interface CinemaHUDProps {
  introOpen: boolean;
  cardOpen: boolean;
  onReplayIntro: () => void;
  onOpenCard?: () => void;
}

export function CinemaHUD({
  introOpen,
  cardOpen,
  onReplayIntro,
  onOpenCard,
}: CinemaHUDProps) {
  const {
    activeChapter,
    setActiveChapter,
    paletteOpen,
    setPaletteOpen,
    toast,
  } = useExperience();
  const { scrollTo, progressRef } = useSmoothScroll();

  const progressBarRef = useRef<HTMLDivElement>(null);

  // Track top scroll progress razor bar directly without re-rendering React
  useEffect(() => {
    if (introOpen || !cardOpen) return;
    let rafId = 0;
    const tick = () => {
      const p = progressRef.current ?? 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [introOpen, cardOpen, progressRef]);

  // Track active chapter cleanly via scroll position
  useEffect(() => {
    if (introOpen || !cardOpen) {
      setActiveChapter("hero");
      return;
    }

    const updateActive = () => {
      const mid = window.innerHeight * 0.45;
      let current: ChapterId = "hero";
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid) current = ch.id;
      }
      setActiveChapter(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [introOpen, cardOpen, setActiveChapter]);

  // Global keyboard shortcuts (safe inside inputs/textareas!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (introOpen) return;
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === "m") {
        const muted = portfolioSfx.toggleMute();
        toast(muted ? "Sound muted" : "Sound enabled", muted ? "#94a3b8" : "#59c2ff");
      } else if (k === "a") {
        const on = portfolioSfx.toggleAmbient();
        toast(
          on ? "Ambient drone active" : "Ambient drone paused",
          on ? "#a78bfa" : "#94a3b8"
        );
      } else if (k === "r" && !introOpen) {
        onReplayIntro();
        toast("Replaying ASCII intro", "#ff2e55");
      } else if (["1", "2", "3", "4"].includes(k) && !introOpen) {
        const idx = Number(k) - 1;
        const ch = CHAPTERS[idx];
        if (!ch) return;
        if (!cardOpen && onOpenCard) {
          onOpenCard();
          window.setTimeout(() => scrollTo(`#${ch.id}`), 320);
        } else {
          scrollTo(`#${ch.id}`);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [introOpen, cardOpen, paletteOpen, setPaletteOpen, onReplayIntro, onOpenCard, scrollTo, toast]);

  const activeAccent =
    CHAPTERS.find((c) => c.id === activeChapter)?.color ?? "#ff2e55";

  if (introOpen || !cardOpen) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] bg-white/[0.04]"
    >
      <div
        ref={progressBarRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: "scaleX(0)",
          background: `linear-gradient(90deg, #ff2e55, #ffad75, #59c2ff, #25d366)`,
          boxShadow: `0 0 12px ${activeAccent}`,
        }}
      />
    </div>
  );
}
