"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AsciiAnimaticCanvas } from "@/components/AsciiAnimaticCanvas";
import { CinemaHUD } from "@/components/CinemaHUD";
import { CommandPalette } from "@/components/CommandPalette";
import { HeroSection } from "@/components/HeroSection";
import { PartyBurst } from "@/components/PartyBurst";
import { useExperience } from "@/components/PortfolioExperience";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { portfolioSfx } from "@/lib/sfx";

/**
 * Two strictly SEPARATE layers:
 *   1. Front layer (Opening Curtain): Fixed full-screen interactive ASCII Envelope -> Vortex -> Rose
 *      with cursor ember repulsion, tap heartbeat pulse, clickable phase scrubber, and Enter skip button.
 *   2. Back layer (Portfolio): Independent document flow powered by Lenis smooth scrolling,
 *      WebGL2 caustic aurora shader, floating CinemaHUD dock, and Ctrl+K command palette.
 */
export function OpeningSequence() {
  const { reducedMotion, partyTrigger } = useExperience();
  const [introOpen, setIntroOpen] = useState(true);
  const [cardOpen, setCardOpen] = useState(false);

  const curtainRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const portfolioRef = useRef<HTMLElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const phaseLabelRef = useRef<HTMLSpanElement>(null);

  const progressRef = useRef(0);
  const targetRef = useRef(0);
  const pulseTriggerRef = useRef(0);
  const closingRef = useRef(false);
  const vortexSfxRef = useRef(false);
  const roseSfxRef = useRef(false);

  // Lock background portfolio scrolling while curtain is active
  useEffect(() => {
    if (!introOpen) {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      return;
    }

    window.scrollTo(0, 0);
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [introOpen]);

  // Self-contained wheel / touch / keyboard controller for Opening Curtain
  useEffect(() => {
    if (!introOpen) return;

    progressRef.current = 0;
    targetRef.current = 0;
    closingRef.current = false;
    vortexSfxRef.current = false;
    roseSfxRef.current = false;

    const completeCurtain = () => {
      if (closingRef.current) return;
      closingRef.current = true;
      portfolioSfx.playCurtainReveal();
      window.scrollTo(0, 0);
      setIntroOpen(false);
    };

    const advanceBy = (delta: number) => {
      if (closingRef.current) return;
      targetRef.current = Math.max(0, Math.min(1, targetRef.current + delta));
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      portfolioSfx.unlock();
      const modeScale =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const normalized = e.deltaY * modeScale;
      advanceBy(normalized * 0.00058);
    };

    let lastTouchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        lastTouchY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (lastTouchY === null || e.touches.length === 0) return;
      e.preventDefault();
      const y = e.touches[0].clientY;
      const dy = lastTouchY - y;
      lastTouchY = y;
      advanceBy(dy * 0.002);
    };
    const onTouchEnd = () => {
      lastTouchY = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      const onInteractive = Boolean(
        targetEl?.closest("button, a, input, select, textarea")
      );
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !onInteractive)) {
        e.preventDefault();
        advanceBy(0.14);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        advanceBy(-0.14);
      } else if (e.key === "Escape" || (e.key === "Enter" && !onInteractive)) {
        targetRef.current = 1;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = targetRef.current;
      const cur = progressRef.current;
      const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 10);
      const next =
        Math.abs(target - cur) < 0.001 ? target : cur + (target - cur) * k;
      progressRef.current = next;

      // Sync atmospheric SFX to scroll beats inside ASCII opening curtain
      if (next > 0.18 && !vortexSfxRef.current) {
        vortexSfxRef.current = true;
        portfolioSfx.playVortexWhoosh();
      } else if (next < 0.05) {
        vortexSfxRef.current = false;
      }

      if (next > 0.6 && !roseSfxRef.current) {
        roseSfxRef.current = true;
        portfolioSfx.playRoseBloom();
      } else if (next < 0.38) {
        roseSfxRef.current = false;
      }

      // Live phase telemetry (direct DOM, zero React re-renders)
      if (phaseLabelRef.current) {
        phaseLabelRef.current.textContent =
          next < 0.16
            ? "01 · ENVELOPE"
            : next < 0.46
              ? "02 · EMBER VORTEX"
              : next < 0.86
                ? "03 · 3D ROSE"
                : "04 · PORTAL";
      }

      const fadeT = next < 0.86 ? 0 : Math.min(1, (next - 0.86) / 0.14);

      if (curtainRef.current) {
        curtainRef.current.style.opacity = (1 - fadeT).toFixed(3);
      }
      if (canvasWrapRef.current) {
        canvasWrapRef.current.style.transform = `scale(${(1 + fadeT * 0.08).toFixed(4)})`;
      }
      if (portfolioRef.current) {
        const backScale = reducedMotion ? 1 : 0.96 + fadeT * 0.04;
        portfolioRef.current.style.willChange = fadeT > 0 ? "transform" : "auto";
        portfolioRef.current.style.transform =
          fadeT > 0 ? `scale(${backScale.toFixed(4)})` : "";
      }
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = Math.max(0, 1 - next * 6).toFixed(3);
      }

      if (next >= 0.996) {
        if (portfolioRef.current) {
          portfolioRef.current.style.willChange = "auto";
          portfolioRef.current.style.transform = "";
        }
        completeCurtain();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [introOpen, reducedMotion]);

  const handleReplayIntro = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.scrollTo(0, 0);
    setCardOpen(false);
    progressRef.current = 0;
    targetRef.current = 0;
    closingRef.current = false;
    setIntroOpen(true);
    portfolioSfx.playWarpTransition();
  }, []);

  const handleCurtainClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Only pulse the ASCII canvas when clicking empty canvas background (never hijack button clicks or jump forward unexpectedly)
    const targetEl = e.target instanceof Element ? e.target : null;
    if (targetEl?.closest("button, a")) {
      return;
    }
    portfolioSfx.unlock();
    pulseTriggerRef.current += 1;
    portfolioSfx.playEnvelopePulse();
  }, []);

  const handleEnsureCardOpen = useCallback(() => {
    if (!cardOpen) {
      portfolioSfx.playCardOpen();
      setCardOpen(true);
    }
  }, [cardOpen]);

  const handleFoldCard = useCallback(() => {
    if (cardOpen) {
      portfolioSfx.playCardFold();
      setCardOpen(false);
    }
  }, [cardOpen]);

  return (
    <SmoothScrollProvider
      enabled={!introOpen && cardOpen}
      reducedMotion={reducedMotion}
    >
      <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#05060b] text-white">
        {/* Global confetti/spark celebration canvas */}
        <PartyBurst trigger={partyTrigger} />

        {/* Persistent floating Cinema HUD & Ctrl+K Command Palette */}
        <CinemaHUD
          introOpen={introOpen}
          cardOpen={cardOpen}
          onReplayIntro={handleReplayIntro}
          onOpenCard={handleEnsureCardOpen}
        />
        <CommandPalette
          onReplayIntro={handleReplayIntro}
          onEnsureCardOpen={handleEnsureCardOpen}
          onFoldCard={handleFoldCard}
        />

        {/* SEPARATE BACK LAYER: Independent Portfolio document */}
        <main
          ref={portfolioRef}
          id="portfolio"
          inert={introOpen}
          className="relative z-0 min-h-[100dvh] w-full origin-center"
        >
          <HeroSection
            introOpen={introOpen}
            cardOpen={cardOpen}
            onCardOpenChange={setCardOpen}
            onReplayIntro={handleReplayIntro}
          />
        </main>

        {/* SEPARATE FRONT LAYER: Full-screen Opening Curtain Overlay */}
        {introOpen && (
          <div
            ref={curtainRef}
            role="dialog"
            aria-modal="true"
            aria-label="Opening ASCII envelope sequence"
            onClick={handleCurtainClick}
            className="fixed inset-0 z-50 h-[100dvh] w-full overflow-hidden bg-[#06070c] will-change-[opacity]"
          >
            <div
              ref={canvasWrapRef}
              className="absolute inset-0 will-change-transform"
            >
              <AsciiAnimaticCanvas
                progressRef={progressRef}
                pulseTriggerRef={pulseTriggerRef}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="scanlines-soft pointer-events-none absolute inset-0" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 92% 90% at 50% 50%, rgba(6, 7, 12, 0) 62%, rgba(4, 5, 9, 0.56) 100%)",
              }}
            />

            {/* Minimal top-left live telemetry */}
            <div className="pointer-events-none fixed top-6 left-6 z-10 flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-white/60 uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2e55] shadow-[0_0_10px_#ff2e55]" />
              <span ref={phaseLabelRef}>01 · ENVELOPE</span>
            </div>

            {/* Bottom minimal scroll hint */}
            <div className="fixed inset-x-0 bottom-6 z-10 flex flex-col items-center px-6">
              <div
                ref={scrollHintRef}
                aria-hidden="true"
                className="pointer-events-none font-mono text-[10px] tracking-[0.26em] text-white/50 uppercase"
              >
                scroll to bloom ↓
              </div>
            </div>
          </div>
        )}
      </div>
    </SmoothScrollProvider>
  );
}
