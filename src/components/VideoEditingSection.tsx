"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  EDITING_REELS,
  INSTAGRAM_PROFILE_URL,
  TEAR_SHARDS,
  type EditingReel,
} from "@/data/reels";
import { portfolioSfx } from "@/lib/sfx";

gsap.registerPlugin(ScrollTrigger);

function InstagramGlyph({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const JAGGED_SEAM_POINTS = [
  [50.0, 0],
  [47.4, 7],
  [52.6, 13],
  [46.8, 21],
  [51.9, 28],
  [46.2, 36],
  [53.4, 44],
  [47.6, 52],
  [52.8, 60],
  [46.5, 68],
  [53.1, 76],
  [48.2, 84],
  [52.4, 92],
  [50.0, 100],
] as const;

const LEFT_POLYGON = `polygon(0% 0%, ${JAGGED_SEAM_POINTS.map(
  ([x, y]) => `${x}% ${y}%`
).join(", ")}, 0% 100%)`;

const RIGHT_POLYGON = `polygon(${JAGGED_SEAM_POINTS.map(
  ([x, y]) => `${x}% ${y}%`
).join(", ")}, 100% 100%, 100% 0%)`;

const JAGGED_SVG_PATH = JAGGED_SEAM_POINTS.map(
  ([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`
).join(" ");

const DECK_SPARKLES = [
  { left: "16%", top: "24%", size: 11, dur: "3.9s", delay: "0s" },
  { left: "84%", top: "22%", size: 13, dur: "4.6s", delay: "-1.3s" },
  { left: "22%", top: "74%", size: 10, dur: "4.2s", delay: "-2.1s" },
  { left: "78%", top: "78%", size: 12, dur: "3.7s", delay: "-0.7s" },
  { left: "50%", top: "14%", size: 10, dur: "5.1s", delay: "-2.8s" },
] as const;

const DECK_MOTES = [
  { left: "18%", top: "82%", size: 3, dur: "11s", delay: "0s" },
  { left: "30%", top: "28%", size: 2, dur: "14s", delay: "-3s" },
  { left: "44%", top: "88%", size: 3, dur: "12s", delay: "-5s" },
  { left: "58%", top: "22%", size: 2, dur: "15s", delay: "-2s" },
  { left: "70%", top: "84%", size: 3, dur: "13s", delay: "-6s" },
  { left: "82%", top: "36%", size: 2, dur: "16s", delay: "-8s" },
] as const;

/** Interactive Before / After Color Grade Split Slider for the Reel Breakdown Lightbox. */
function GradeSplitPreview({ reel }: { reel: EditingReel }) {
  const [split, setSplit] = useState(58);
  const [showCompare, setShowCompare] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setSplit(58);
  }, [reel.id]);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    setSplit(pct);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        if (!showCompare) return;
        draggingRef.current = true;
        updateFromClientX(e.clientX);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current || !showCompare) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      className="relative aspect-[9/12] w-full overflow-hidden border-b border-white/10 bg-black select-none md:col-span-5 md:aspect-auto md:min-h-[470px] md:border-r md:border-b-0"
    >
      {/* Final Color Graded layer */}
      <img
        src={reel.posterUrl}
        alt={reel.title}
        className="pointer-events-none h-full w-full object-cover object-center"
      />

      {/* Simulated Flat / LOG Camera layer clipped left of split slider */}
      {showCompare && (
        <>
          <img
            src={reel.posterUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
            style={{
              filter: "saturate(0.32) contrast(0.76) brightness(0.95) sepia(0.08)",
              clipPath: `inset(0 ${100 - split}% 0 0)`,
            }}
          />

          {/* Glowing vertical grade wipe divider */}
          <div
            className="pointer-events-none absolute inset-y-0 z-10 w-[1.5px] -translate-x-1/2 bg-white shadow-[0_0_14px_rgba(255,255,255,0.9)]"
            style={{ left: `${split}%` }}
          >
            <span
              className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/75 text-white shadow-lg backdrop-blur-md"
              style={{ boxShadow: `0 0 18px ${reel.softBg}` }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </span>
          </div>

          <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-full border border-white/20 bg-black/65 px-2.5 py-0.5 font-mono text-[8.5px] tracking-[0.16em] text-white/75 uppercase backdrop-blur-md">
            RAW LOG
          </span>
          <span
            className="pointer-events-none absolute top-3 right-3 z-10 rounded-full border border-white/25 bg-black/65 px-2.5 py-0.5 font-mono text-[8.5px] tracking-[0.16em] uppercase backdrop-blur-md"
            style={{ color: reel.accent }}
          >
            GRADED
          </span>
        </>
      )}

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setShowCompare((v) => !v);
          portfolioSfx.playToggleSwitch(!showCompare);
        }}
        className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1 font-mono text-[9px] tracking-[0.14em] text-white/90 uppercase backdrop-blur-md transition-colors hover:border-white/45 hover:text-white"
      >
        <SlidersHorizontal className="h-3 w-3" style={{ color: reel.accent }} />
        {showCompare ? "Hide Split" : "Compare Grade"}
      </button>
    </div>
  );
}

export function VideoEditingSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stampWrapRef = useRef<HTMLDivElement>(null);
  const intactStampRef = useRef<HTMLImageElement>(null);
  const leftHalfRef = useRef<HTMLDivElement>(null);
  const rightHalfRef = useRef<HTMLDivElement>(null);
  const leftEdgeRef = useRef<SVGSVGElement>(null);
  const rightEdgeRef = useRef<SVGSVGElement>(null);
  const riftBeamRef = useRef<HTMLDivElement>(null);
  const shardRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const carouselStageRef = useRef<HTMLDivElement>(null);
  const introLabelRef = useRef<HTMLDivElement>(null);
  const carouselInteractiveRef = useRef(false);
  const tearSoundPlayedRef = useRef(false);
  const deckSoundPlayedRef = useRef(false);
  const stampSnapPlayedRef = useRef(false);
  const lastTearBurstAtRef = useRef(0);
  const lastTearValRef = useRef(0);
  const tearStateRef = useRef({ tear: 0, px: 0, py: 0 });

  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedReel, setSelectedReel] = useState<EditingReel | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [mounted, setMounted] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (selectedReel) {
      window.setTimeout(() => lightboxCloseRef.current?.focus(), 40);
    }
  }, [selectedReel]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeReel = EDITING_REELS[activeIdx];
  const total = EDITING_REELS.length;
  const shouldAutoAdvance =
    isUnlocked && autoPlay && !selectedReel && !isCarouselHovered;

  const goPrev = useCallback(() => {
    portfolioSfx.playCarouselSlide("prev");
    setActiveIdx((i) => (i - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    portfolioSfx.playCarouselSlide("next");
    setActiveIdx((i) => (i + 1) % total);
  }, [total]);

  // Auto-advance reel deck (cleanly pauses when hovered, inspecting, or toggled off)
  useEffect(() => {
    if (!shouldAutoAdvance) return;
    const id = window.setInterval(() => {
      portfolioSfx.playCarouselSlide("next");
      setActiveIdx((i) => (i + 1) % total);
    }, 3400);
    return () => window.clearInterval(id);
  }, [shouldAutoAdvance, total]);

  const updateHalvesTransform = useCallback(() => {
    const { tear, px, py } = tearStateRef.current;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;

    const parkVw = isMobile ? 48 : 42.5;
    const parkOpacity = isMobile ? 1 - tear * 0.68 : 1 - tear * 0.1;
    const parkRot = isMobile ? 10 : 8.5;
    const parkScale = isMobile ? 0.78 : 0.9;
    const parScale = isMobile ? 0 : tear;

    if (leftHalfRef.current) {
      const tx = -tear * parkVw + px * 1.1 * parScale;
      const ty = tear * 4 + py * 1.4 * parScale;
      const rz = -tear * parkRot + px * 1.8 * parScale;
      const ry = tear * 18 + px * 8 * parScale;
      const sc = 1 - tear * (1 - parkScale);
      leftHalfRef.current.style.transform = `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(2)}vh, 0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      leftHalfRef.current.style.opacity = parkOpacity.toFixed(3);
    }

    if (rightHalfRef.current) {
      const tx = tear * parkVw + px * 1.1 * parScale;
      const ty = tear * 3 - py * 1.4 * parScale;
      const rz = tear * parkRot + px * 1.8 * parScale;
      const ry = -tear * 18 + px * 8 * parScale;
      const sc = 1 - tear * (1 - parkScale);
      rightHalfRef.current.style.transform = `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(2)}vh, 0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      rightHalfRef.current.style.opacity = parkOpacity.toFixed(3);
    }
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tearStateRef.current.px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      tearStateRef.current.py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      if (tearStateRef.current.tear > 0.25) {
        updateHalvesTransform();
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [updateHalvesTransform]);

  useEffect(() => {
    if (!isUnlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (selectedReel) {
        if (e.key === "Escape") {
          portfolioSfx.playModal(false);
          setSelectedReel(null);
        } else if (e.key === "ArrowLeft") {
          const prev = (activeIdx - 1 + total) % total;
          setActiveIdx(prev);
          setSelectedReel(EDITING_REELS[prev]);
          portfolioSfx.playCarouselSlide("prev");
        } else if (e.key === "ArrowRight") {
          const next = (activeIdx + 1) % total;
          setActiveIdx(next);
          setSelectedReel(EDITING_REELS[next]);
          portfolioSfx.playCarouselSlide("next");
        }
        return;
      }
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isUnlocked, selectedReel, activeIdx, total, goPrev, goNext]);

  // GSAP ScrollTrigger pinned choreography
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const applyProgress = (p: number) => {
      const tearRaw = Math.max(0, Math.min(1, (p - 0.16) / 0.46));
      const tear =
        tearRaw < 0.5
          ? 4 * tearRaw * tearRaw * tearRaw
          : 1 - Math.pow(-2 * tearRaw + 2, 3) / 2;

      const revealRaw = Math.max(0, Math.min(1, (p - 0.34) / 0.42));
      const reveal = 1 - Math.pow(1 - revealRaw, 3);

      tearStateRef.current.tear = tear;
      updateHalvesTransform();

      const prevTear = lastTearValRef.current;
      const tearDelta = Math.abs(tear - prevTear);
      lastTearValRef.current = tear;

      if (tear > 0.06 && !tearSoundPlayedRef.current) {
        tearSoundPlayedRef.current = true;
        portfolioSfx.playPaperTear();
      } else if (tear < 0.015) {
        tearSoundPlayedRef.current = false;
      }

      if (tear > 0.04 && tear < 0.92 && tearDelta > 0.008) {
        const now = performance.now();
        if (now - lastTearBurstAtRef.current > 85) {
          lastTearBurstAtRef.current = now;
          portfolioSfx.playTearBurst(tear);
        }
      }

      if (tear >= 0.92 && !stampSnapPlayedRef.current) {
        stampSnapPlayedRef.current = true;
        portfolioSfx.playStampSnap();
      } else if (tear < 0.5) {
        stampSnapPlayedRef.current = false;
      }

      if (reveal > 0.72 && !deckSoundPlayedRef.current) {
        deckSoundPlayedRef.current = true;
        portfolioSfx.playDeckReveal();
      } else if (reveal < 0.15) {
        deckSoundPlayedRef.current = false;
      }

      if (intactStampRef.current) {
        intactStampRef.current.style.opacity = tear < 0.015 ? "1" : "0";
      }

      const edgeOpacity = tear < 0.015 ? 0 : Math.min(1, tear * 4.5);
      if (leftEdgeRef.current) leftEdgeRef.current.style.opacity = edgeOpacity.toFixed(3);
      if (rightEdgeRef.current) rightEdgeRef.current.style.opacity = edgeOpacity.toFixed(3);

      if (riftBeamRef.current) {
        const riftOp =
          tear < 0.45 ? tear * 2.2 : Math.max(0, 1 - (tear - 0.45) * 1.85);
        riftBeamRef.current.style.opacity = (riftOp * 0.85).toFixed(3);
        riftBeamRef.current.style.transform = `translateX(-50%) scaleX(${(0.15 + tear * 2.2).toFixed(3)})`;
      }

      shardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const s = TEAR_SHARDS[idx];
        if (!s) return;
        const local = Math.max(0, Math.min(1, (tearRaw - s.delay) / (1 - s.delay)));
        const ease = 1 - Math.pow(1 - local, 2.4);
        const op =
          local < 0.04 ? 0 : local > 0.72 ? Math.max(0, 1 - (local - 0.72) / 0.28) : 1;
        el.style.transform = `translate3d(${(s.x * ease).toFixed(2)}vw, ${(s.y * ease).toFixed(2)}vh, 0) rotate(${(s.rot * ease).toFixed(1)}deg) scale(${(0.6 + ease * 0.55).toFixed(2)})`;
        el.style.opacity = op.toFixed(3);
      });

      if (introLabelRef.current) {
        introLabelRef.current.style.opacity = Math.max(0, 1 - tear * 3.5).toFixed(3);
        introLabelRef.current.style.transform = `translateY(${(-tear * 24).toFixed(1)}px)`;
      }

      if (carouselStageRef.current) {
        const sc = 0.68 + reveal * 0.32;
        const ty = (1 - reveal) * 32;
        carouselStageRef.current.style.opacity = reveal.toFixed(3);
        carouselStageRef.current.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        carouselStageRef.current.style.pointerEvents = reveal > 0.68 ? "auto" : "none";
      }

      const nowUnlocked = reveal > 0.68;
      if (nowUnlocked !== carouselInteractiveRef.current) {
        carouselInteractiveRef.current = nowUnlocked;
        setIsUnlocked(nowUnlocked);
      }
    };

    const ctx = gsap.context(() => {
      applyProgress(0);
      ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.65,
        onUpdate: (self) => applyProgress(self.progress),
      });
    }, trackRef);

    return () => ctx.revert();
  }, [updateHalvesTransform]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
    dragMovedRef.current = false;
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    if (Math.abs(e.clientX - dragStartXRef.current) > 10) {
      dragMovedRef.current = true;
    }
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 48) {
      dragMovedRef.current = true;
      if (dx > 48) goPrev();
      else goNext();
    }
  };

  const openReelLightbox = (reel: EditingReel) => {
    portfolioSfx.playShutterSnap();
    portfolioSfx.playModal(true);
    setSelectedReel(reel);
  };

  return (
    <section
      id="video-editing"
      ref={trackRef}
      className="relative z-20 h-[240dvh] w-full bg-[#050509]/80"
    >
      <div className="sticky top-0 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden">
        {/* Live color-world radial wash synced with the active reel */}
        <motion.div
          aria-hidden="true"
          animate={{
            background: `radial-gradient(circle at 50% 48%, ${activeReel.softBg} 0%, rgba(5,5,9,0) 58%)`,
          }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 opacity-85"
        />

        <div
          aria-hidden="true"
          className="caustic-beam pointer-events-none absolute -top-[18%] left-[22%] h-[136%] w-[24vw] blur-2xl"
        />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {DECK_SPARKLES.map((s, idx) => (
            <motion.span
              key={idx}
              animate={{ color: idx % 2 === 0 ? activeReel.accent : "#f8fafc" }}
              transition={{ duration: 0.7 }}
              className="sparkle-star absolute leading-none select-none"
              style={{
                left: s.left,
                top: s.top,
                fontSize: `${s.size}px`,
                animationDuration: s.dur,
                animationDelay: s.delay,
                textShadow: `0 0 14px ${idx % 2 === 0 ? activeReel.accent : "rgba(255,255,255,0.75)"}`,
              }}
            >
              ✦
            </motion.span>
          ))}
          {DECK_MOTES.map((m, idx) => (
            <motion.span
              key={idx}
              animate={{
                backgroundColor: idx % 2 === 0 ? activeReel.accent : "#e2efff",
                boxShadow: `0 0 12px ${idx % 2 === 0 ? activeReel.accent : "rgba(180,220,255,0.85)"}`,
              }}
              transition={{ duration: 0.8 }}
              className="ambient-mote absolute rounded-full"
              style={{
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                animationDuration: m.dur,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>

        {/* Scrolling perforated cinema filmstrip sprocket rails */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-5 h-3 overflow-hidden opacity-25"
        >
          <div className="filmstrip-track filmstrip-holes h-full w-[200%]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-5 h-3 overflow-hidden opacity-25"
        >
          <div className="filmstrip-track-rev filmstrip-holes h-full w-[200%]" />
        </div>

        <div
          ref={riftBeamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[16vw] opacity-0 blur-3xl will-change-transform"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,46,85,0.22) 0%, rgba(255,214,226,0.92) 50%, rgba(89,194,255,0.48) 100%)",
          }}
        />

        {/* LAYER 1: 3D REEL CAROUSEL (strictly inert/non-interactive until QR stamp finishes tearing) */}
        <div
          ref={carouselStageRef}
          aria-hidden={!isUnlocked}
          inert={!isUnlocked}
          style={{ opacity: 0, pointerEvents: "none" }}
          className="relative z-30 flex h-full w-full flex-col items-center justify-center px-4 pt-8 pb-20 will-change-transform sm:px-8"
        >
          <div className="mb-3 flex w-full max-w-4xl flex-col gap-2.5 px-2 sm:mb-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-2 whitespace-nowrap font-mono text-[8.5px] tracking-[0.14em] text-white/75 uppercase sm:text-[10px] sm:tracking-[0.26em]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: activeReel.accent,
                      boxShadow: `0 0 10px ${activeReel.accent}`,
                    }}
                  />
                  @know_bhavan.21 &middot; CapCut &amp; DaVinci Resolve
                </p>
                <h2 className="mt-1 font-serif text-[clamp(1.65rem,3.6vw,2.75rem)] leading-[1.02] font-light text-white">
                  Video Editing{" "}
                  <span
                    className="liquid-name-sheen bg-clip-text italic text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(90deg, ${activeReel.accent}, #ffffff, ${activeReel.accent})`,
                    }}
                  >
                    Reel Deck
                  </span>
                </h2>
              </div>

              <a
                href={INSTAGRAM_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => portfolioSfx.playHover(920)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] text-white uppercase backdrop-blur-md transition-colors hover:border-white/45 hover:bg-white/[0.12]"
              >
                <InstagramGlyph className="h-3.5 w-3.5 text-rose-200" />
                <span>Instagram</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>

            {/* Verified Instagram Dashboard Stats Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.11] bg-black/50 px-4 py-2 backdrop-blur-md sm:px-5">
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-mono text-[8.5px] tracking-[0.16em] text-white/45 uppercase">
                    Views &middot; 29 Sept – 27 Dec
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-base font-medium text-white sm:text-lg">
                      39,925
                    </span>
                    <span className="font-mono text-[9px] text-emerald-400">
                      +100%
                    </span>
                  </div>
                </div>

                <svg
                  viewBox="0 0 112 30"
                  className="hidden h-7 w-28 overflow-visible sm:block"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M2 27 L42 27 L46 6 L50 25 L54 4 L58 26 L62 11 L66 26 L71 8 L75 26 L82 14 L86 26 L92 15 L96 27 L110 27"
                    fill="none"
                    stroke="#f472b6"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    animate={
                      isUnlocked
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0, opacity: 0.4 }
                    }
                    transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      filter: "drop-shadow(0 0 6px rgba(244,114,182,0.75))",
                    }}
                  />
                </svg>
              </div>

              <div className="flex items-center gap-4 border-l border-white/10 pl-4 sm:gap-6">
                <div>
                  <p className="font-mono text-[8.5px] tracking-[0.16em] text-white/45 uppercase">
                    Followers
                  </p>
                  <p className="font-mono text-base font-medium text-white sm:text-lg">
                    196
                    <span className="ml-1.5 text-[10px] text-emerald-400">
                      +196
                    </span>
                  </p>
                </div>
                <div className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[9px] tracking-[0.14em] text-emerald-300 uppercase sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  Active
                </div>
              </div>
            </div>
          </div>

          {/* 3D Curved Rotunda Carousel */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              dragStartXRef.current = null;
              dragMovedRef.current = false;
            }}
            onMouseEnter={() => setIsCarouselHovered(true)}
            onMouseLeave={() => setIsCarouselHovered(false)}
            style={{ perspective: "1500px" }}
            className="relative flex h-[min(47dvh,395px)] w-full max-w-4xl items-center justify-center touch-pan-y select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="lens-tick-ring h-[min(84vw,520px)] w-[min(84vw,520px)] rounded-full opacity-25" />
            </div>

            <motion.div
              aria-hidden="true"
              animate={{
                backgroundColor: activeReel.accent,
                opacity: [0.18, 0.34, 0.18],
                scaleX: [0.92, 1.08, 0.92],
              }}
              transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -bottom-6 left-1/2 h-11 w-56 -translate-x-1/2 rounded-full blur-3xl"
            />

            {isUnlocked && (
              <>
                <motion.div
                  key={`pulse-a-${activeIdx}`}
                  aria-hidden="true"
                  initial={{ opacity: 0.78, scale: 0.68 }}
                  animate={{ opacity: 0, scale: 1.7 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                  style={{
                    borderColor: activeReel.accent,
                    boxShadow: `0 0 42px ${activeReel.softBg}`,
                  }}
                />
                <motion.div
                  key={`pulse-b-${activeIdx}`}
                  aria-hidden="true"
                  initial={{ opacity: 0.45, scale: 0.5 }}
                  animate={{ opacity: 0, scale: 1.35 }}
                  transition={{ duration: 1.1, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/50"
                />
              </>
            )}

            {EDITING_REELS.map((reel, idx) => {
              let offset = idx - activeIdx;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;
              const abs = Math.abs(offset);
              const isCenter = offset === 0;

              const tx = offset * (abs === 1 ? 182 : abs === 2 ? 305 : 405);
              const tz = -abs * 140;
              const ry = -offset * 24;
              const scale = isCenter ? 1 : abs === 1 ? 0.8 : abs === 2 ? 0.62 : 0.48;
              const opacity = isCenter ? 1 : abs === 1 ? 0.78 : abs === 2 ? 0.34 : 0;
              const zIndex = 30 - abs * 8;

              return (
                <motion.button
                  key={reel.id}
                  type="button"
                  onMouseEnter={() => {
                    if (isUnlocked && abs <= 1) {
                      portfolioSfx.playHover(isCenter ? 880 : 660, offset * 0.3);
                    }
                  }}
                  onClick={() => {
                    if (!isUnlocked) return;
                    if (dragMovedRef.current) {
                      dragMovedRef.current = false;
                      return;
                    }
                    if (isCenter) openReelLightbox(reel);
                    else {
                      portfolioSfx.playCarouselSlide(offset > 0 ? "next" : "prev");
                      setActiveIdx(idx);
                    }
                  }}
                  animate={{
                    x: tx,
                    y: isCenter && isUnlocked && !isCarouselHovered ? [0, -6, 0] : 0,
                    z: tz,
                    rotateY: ry,
                    rotateX: isCenter && isUnlocked && !isCarouselHovered ? [0, 2, 0] : 0,
                    scale,
                    opacity,
                  }}
                  transition={{
                    x: { type: "spring", stiffness: 205, damping: 26, mass: 0.9 },
                    z: { type: "spring", stiffness: 205, damping: 26, mass: 0.9 },
                    rotateY: { type: "spring", stiffness: 205, damping: 26, mass: 0.9 },
                    scale: { type: "spring", stiffness: 205, damping: 26, mass: 0.9 },
                    opacity: { duration: 0.35 },
                    y:
                      isCenter && isUnlocked && !isCarouselHovered
                        ? { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.2 },
                    rotateX:
                      isCenter && isUnlocked && !isCarouselHovered
                        ? { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.2 },
                  }}
                  style={{
                    zIndex,
                    transformStyle: "preserve-3d",
                    boxShadow: isCenter
                      ? `0 38px 95px -16px rgba(0,0,0,0.95), 0 0 48px -10px ${reel.softBg}`
                      : "0 24px 60px -20px rgba(0,0,0,0.85)",
                    pointerEvents: isUnlocked && abs <= 2 ? "auto" : "none",
                  }}
                  tabIndex={isUnlocked && abs <= 2 ? 0 : -1}
                  aria-hidden={!isUnlocked || abs > 2}
                  aria-label={isCenter ? `Inspect ${reel.title}` : `Focus ${reel.title}`}
                  className={`group/reel absolute flex h-full aspect-[9/16] max-w-[260px] flex-col justify-between overflow-hidden rounded-[24px] border bg-[#0a0b12] text-left transition-colors ${
                    isCenter ? "border-white/45" : "border-white/15 hover:border-white/35"
                  }`}
                >
                  {isCenter && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 rounded-[24px]"
                      style={{
                        boxShadow: `inset 0 0 0 1px ${reel.accent}88, inset 0 0 28px ${reel.softBg}`,
                      }}
                    />
                  )}

                  <img
                    src={reel.posterUrl}
                    alt={`${reel.title} reel preview`}
                    className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out ${
                      isCenter
                        ? "brightness-95 group-hover/reel:scale-[1.06]"
                        : "brightness-60 saturate-75"
                    }`}
                  />

                  <div
                    aria-hidden="true"
                    className="portrait-ambient-sheen pointer-events-none absolute inset-0"
                  />

                  <div className="relative z-10 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/25 to-transparent px-4 pt-3.5 pb-6 font-mono text-[10px] tracking-[0.16em] text-white/90 uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: reel.accent,
                          boxShadow: isCenter ? `0 0 10px ${reel.accent}` : "none",
                        }}
                      />
                      {reel.index}
                    </span>
                    <span className="text-white/75">{reel.fps}</span>
                  </div>

                  <div
                    className="relative z-10 flex flex-col justify-end p-4 pt-10"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(5,5,10,0.97) 0%, rgba(5,5,10,0.82) 56%, transparent 100%)",
                    }}
                  >
                    <p
                      className="font-mono text-[9px] tracking-[0.2em] uppercase"
                      style={{ color: reel.accent }}
                    >
                      {reel.category} &middot; {reel.duration}
                    </p>
                    <h3 className="mt-1 font-serif text-xl leading-tight font-normal text-white">
                      {reel.title}
                    </h3>

                    {isCenter && (
                      <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2 font-mono text-[9.5px] tracking-[0.14em] text-white/90 uppercase">
                        <span className="inline-flex items-center gap-1.5">
                          <Play
                            className="h-3 w-3"
                            style={{ color: reel.accent, fill: reel.accent }}
                          />
                          Inspect Edit
                        </span>
                        <Sparkles className="h-3 w-3 text-white/60 transition-transform duration-500 group-hover/reel:rotate-90" />
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Controls + Fixed Progress Bar + Play/Pause Auto-Flow */}
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous reel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/85 backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/[0.12]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-2 backdrop-blur-md">
              {EDITING_REELS.map((reel, idx) => {
                const isAct = idx === activeIdx;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => {
                      portfolioSfx.playCarouselSlide(idx > activeIdx ? "next" : "prev");
                      setActiveIdx(idx);
                    }}
                    aria-label={`Select reel ${reel.index}`}
                    className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${
                      isAct ? "w-9 bg-white/20" : "w-2 bg-white/30 hover:bg-white/60"
                    }`}
                  >
                    {isAct && (
                      <motion.span
                        key={`${reel.id}-${activeIdx}-${shouldAutoAdvance ? "play" : "pause"}`}
                        initial={{ scaleX: shouldAutoAdvance ? 0 : 0.45 }}
                        animate={{ scaleX: shouldAutoAdvance ? 1 : 0.45 }}
                        transition={{
                          duration: shouldAutoAdvance ? 3.4 : 0.25,
                          ease: "linear",
                        }}
                        className="absolute inset-0 origin-left rounded-full"
                        style={{
                          backgroundColor: reel.accent,
                          boxShadow: `0 0 12px ${reel.accent}`,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setAutoPlay((v) => !v);
                portfolioSfx.playToggleSwitch(!autoPlay);
              }}
              aria-label={autoPlay ? "Pause reel auto-advance" : "Play reel auto-advance"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 backdrop-blur-md transition-colors hover:border-white/40 hover:text-white"
            >
              {autoPlay ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[1px]" />
              )}
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next reel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/85 backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/[0.12]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Mini Interactive Filmstrip Thumbnail Scrubber */}
          <div className="mt-3 hidden items-center gap-2 rounded-2xl border border-white/10 bg-black/45 p-1.5 backdrop-blur-md sm:flex">
            {EDITING_REELS.map((reel, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => {
                    portfolioSfx.playCarouselSlide(idx > activeIdx ? "next" : "prev");
                    setActiveIdx(idx);
                  }}
                  aria-label={`Jump to ${reel.title}`}
                  className={`relative h-10 w-7 overflow-hidden rounded-lg border transition-all duration-300 ${
                    isAct
                      ? "scale-110 border-white/80 shadow-[0_0_12px_rgba(255,255,255,0.35)]"
                      : "border-white/15 opacity-55 hover:opacity-95"
                  }`}
                >
                  <img
                    src={reel.posterUrl}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* LAYER 2: QR STAMP TEAR-APART */}
        <div
          ref={stampWrapRef}
          style={{ perspective: "1500px" }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6"
        >
          <div
            ref={introLabelRef}
            className="mb-6 flex flex-col items-center text-center will-change-transform"
          >
            <p className="inline-flex items-center gap-2.5 font-mono text-[10px] tracking-[0.28em] text-rose-200/80 uppercase">
              <span className="h-px w-6 bg-rose-200/50" />
              Content Creation · Video Editing
              <span className="h-px w-6 bg-rose-200/50" />
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.7rem,3.6vw,2.6rem)] font-light text-white">
              Scroll to{" "}
              <span className="italic text-rose-200">tear the stamp</span>
            </h2>
          </div>

          <div className="relative aspect-square w-[min(74vw,390px)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="lens-tick-ring h-[min(90vw,520px)] w-[min(90vw,520px)] rounded-full opacity-22" />
            </div>

            <img
              ref={intactStampRef}
              src="/media/bhavan-qr-stamp.jpg"
              alt="Know Bhavan perforated QR stamp"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full rounded-[6px] object-cover shadow-[0_34px_85px_rgba(0,0,0,0.88)]"
            />

            <div
              ref={leftHalfRef}
              style={{
                clipPath: LEFT_POLYGON,
                WebkitClipPath: LEFT_POLYGON,
                transformOrigin: "12% 50%",
              }}
              className="absolute inset-0 will-change-transform"
            >
              <div className="relative h-full w-full overflow-hidden rounded-[6px] shadow-[0_34px_85px_rgba(0,0,0,0.88)]">
                <img
                  src="/media/bhavan-qr-stamp.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
                <svg
                  ref={leftEdgeRef}
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  style={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d={JAGGED_SVG_PATH}
                    fill="none"
                    stroke="rgba(255,255,255,0.96)"
                    strokeWidth="0.95"
                  />
                </svg>
              </div>
            </div>

            <div
              ref={rightHalfRef}
              style={{
                clipPath: RIGHT_POLYGON,
                WebkitClipPath: RIGHT_POLYGON,
                transformOrigin: "88% 50%",
              }}
              className="absolute inset-0 will-change-transform"
            >
              <div className="relative h-full w-full overflow-hidden rounded-[6px] shadow-[0_34px_85px_rgba(0,0,0,0.88)]">
                <img
                  src="/media/bhavan-qr-stamp.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
                <svg
                  ref={rightEdgeRef}
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  style={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d={JAGGED_SVG_PATH}
                    fill="none"
                    stroke="rgba(255,255,255,0.96)"
                    strokeWidth="0.95"
                  />
                </svg>
              </div>
            </div>

            {TEAR_SHARDS.map((shard, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  shardRefs.current[idx] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 rounded-[2px] opacity-0 will-change-transform"
                style={{
                  width: `${shard.size}px`,
                  height: `${shard.size * 0.7}px`,
                  backgroundColor: shard.color,
                  boxShadow: `0 0 12px ${shard.color}`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* REEL BREAKDOWN LIGHTBOX with Interactive Before/After Color Grade Split Slider */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {selectedReel && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={`Reel breakdown: ${selectedReel.title}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  portfolioSfx.playModal(false);
                  setSelectedReel(null);
                }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-[#040509]/85 p-4 backdrop-blur-md sm:p-8"
              >
                <motion.div
                  initial={{ opacity: 0, y: 22, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.98 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-3xl border border-white/15 bg-[#090b13] shadow-2xl md:grid-cols-12"
                >
                  <button
                    ref={lightboxCloseRef}
                    type="button"
                    onClick={() => {
                      portfolioSfx.playModal(false);
                      setSelectedReel(null);
                    }}
                    aria-label="Close reel breakdown"
                    className="absolute top-4 right-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 backdrop-blur-sm transition-colors hover:border-white/40 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <GradeSplitPreview reel={selectedReel} />

                  <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
                    <div>
                      <p
                        className="font-mono text-[10px] tracking-[0.24em] uppercase"
                        style={{ color: selectedReel.accent }}
                      >
                        Reel {selectedReel.index} &middot; {selectedReel.category}
                      </p>
                      <h3 className="mt-2 font-serif text-3xl font-light text-white sm:text-4xl">
                        {selectedReel.title}
                      </h3>

                      <div className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
                        <div>
                          <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 uppercase">
                            Hook
                          </p>
                          <p className="mt-1 text-white/80">{selectedReel.hook}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 uppercase">
                            Pacing &amp; Cut
                          </p>
                          <p className="mt-1 text-white/80">{selectedReel.pacing}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 uppercase">
                            Color Pass
                          </p>
                          <p className="mt-1 text-white/80">{selectedReel.colorPass}</p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {selectedReel.tools.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] tracking-[0.1em] text-white/85 uppercase"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      <a
                        href={selectedReel.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-5 py-2.5 font-mono text-[10.5px] tracking-[0.14em] text-white uppercase transition-colors hover:border-white/45 hover:bg-white/[0.14]"
                      >
                        <InstagramGlyph className="h-3.5 w-3.5 text-rose-200" />
                        <span>Watch Reel</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const prev = (activeIdx - 1 + total) % total;
                            setActiveIdx(prev);
                            setSelectedReel(EDITING_REELS[prev]);
                            portfolioSfx.playCarouselSlide("prev");
                          }}
                          aria-label="Previous reel breakdown"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 hover:border-white/40 hover:text-white"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (activeIdx + 1) % total;
                            setActiveIdx(next);
                            setSelectedReel(EDITING_REELS[next]);
                            portfolioSfx.playCarouselSlide("next");
                          }}
                          aria-label="Next reel breakdown"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 hover:border-white/40 hover:text-white"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
