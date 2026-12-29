"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Code2,
  Film,
  Sparkles,
} from "lucide-react";
import { ContactSection } from "@/components/ContactSection";
import { useExperience, type HeroModeId } from "@/components/PortfolioExperience";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import { VelocityMarquee } from "@/components/VelocityMarquee";
import { VideoEditingSection } from "@/components/VideoEditingSection";
import { WebDevSection } from "@/components/WebDevSection";
import { WebGLAurora } from "@/components/WebGLAurora";
import { portfolioSfx } from "@/lib/sfx";

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  onReplayIntro: () => void;
  introOpen?: boolean;
  cardOpen: boolean;
  onCardOpenChange: (open: boolean) => void;
}

interface DisciplineMode {
  id: HeroModeId;
  index: string;
  title: string;
  shortTag: string;
  note: string;
  icon: typeof Film;
  hex: string;
  softBg: string;
  beamColor: string;
  ringColor: string;
  borderGradient: string;
  wordmarkGradient: string;
  nameGradient: string;
}

const MODES: readonly DisciplineMode[] = [
  {
    id: "editor",
    index: "01",
    title: "Video Editor",
    shortTag: "Pacing · Rhythm · Color",
    note: "Rhythm-driven cuts, kinetic pacing, and color-graded reels built to hold attention.",
    icon: Film,
    hex: "#ff2e55",
    softBg: "rgba(255, 46, 85, 0.26)",
    beamColor: "rgba(255, 78, 118, 0.36)",
    ringColor: "rgba(255, 110, 145, 0.58)",
    borderGradient:
      "linear-gradient(125deg, #ff2e55, #ffa8bd, #ffffff, #a855f7, #ff2e55)",
    wordmarkGradient:
      "linear-gradient(110deg, rgba(255,46,85,0.28), rgba(255,196,210,0.48), rgba(168,85,247,0.22))",
    nameGradient:
      "linear-gradient(90deg, #ff2e55, #ffb4c8, #ff5c8a, #ff2e55)",
  },
  {
    id: "creator",
    index: "02",
    title: "Content Creator",
    shortTag: "Hooks · Framing · Story",
    note: "Hooks, visual framing, and expressive stories crafted natively for modern screens.",
    icon: Sparkles,
    hex: "#ffad75",
    softBg: "rgba(255, 173, 117, 0.24)",
    beamColor: "rgba(255, 188, 128, 0.34)",
    ringColor: "rgba(255, 206, 152, 0.6)",
    borderGradient:
      "linear-gradient(125deg, #ff9d5c, #ffe3b8, #ffffff, #ff4d7d, #ff9d5c)",
    wordmarkGradient:
      "linear-gradient(110deg, rgba(255,157,92,0.3), rgba(255,236,196,0.5), rgba(255,77,125,0.22))",
    nameGradient:
      "linear-gradient(90deg, #ff9d5c, #fff0cc, #ff7096, #ff9d5c)",
  },
  {
    id: "dev",
    index: "03",
    title: "Web Developer Trainee",
    shortTag: "Motion · UI · Code",
    note: "Interactive frontends pairing clean TypeScript logic with fluid, living motion.",
    icon: Code2,
    hex: "#59c2ff",
    softBg: "rgba(89, 194, 255, 0.24)",
    beamColor: "rgba(104, 202, 255, 0.34)",
    ringColor: "rgba(148, 220, 255, 0.6)",
    borderGradient:
      "linear-gradient(125deg, #38bdf8, #c7f0ff, #ffffff, #818cf8, #38bdf8)",
    wordmarkGradient:
      "linear-gradient(110deg, rgba(56,189,248,0.3), rgba(214,244,255,0.48), rgba(129,140,248,0.24))",
    nameGradient:
      "linear-gradient(90deg, #38bdf8, #e0f7ff, #a78bfa, #38bdf8)",
  },
] as const;

const MOTES = [
  { left: "6%", top: "78%", size: 3, dur: "11s", delay: "0s" },
  { left: "14%", top: "28%", size: 2, dur: "14s", delay: "-4s" },
  { left: "22%", top: "64%", size: 3, dur: "12s", delay: "-2s" },
  { left: "32%", top: "86%", size: 2, dur: "15s", delay: "-7s" },
  { left: "42%", top: "22%", size: 2, dur: "13s", delay: "-5s" },
  { left: "54%", top: "80%", size: 3, dur: "11.5s", delay: "-3s" },
  { left: "64%", top: "26%", size: 2, dur: "16s", delay: "-8s" },
  { left: "74%", top: "72%", size: 3, dur: "12.5s", delay: "-1s" },
  { left: "84%", top: "36%", size: 2, dur: "14.5s", delay: "-6s" },
  { left: "91%", top: "78%", size: 2, dur: "13.5s", delay: "-9s" },
] as const;

const SPARKLES = [
  { left: "12%", top: "22%", dur: "3.8s", delay: "0s", size: 12 },
  { left: "86%", top: "26%", dur: "4.6s", delay: "-1.4s", size: 14 },
  { left: "18%", top: "76%", dur: "4.2s", delay: "-2.1s", size: 10 },
  { left: "80%", top: "78%", dur: "3.6s", delay: "-0.8s", size: 12 },
  { left: "52%", top: "14%", dur: "5.0s", delay: "-2.7s", size: 11 },
] as const;

function LiveModeStage({ mode }: { mode: DisciplineMode }) {
  if (mode.id === "editor") {
    const heights = [0.42, 0.88, 0.56, 1, 0.65, 0.92, 0.36, 0.8, 0.6, 0.95, 0.45, 0.84];
    return (
      <div className="relative flex h-9 w-[124px] items-end justify-between overflow-hidden rounded-lg border border-white/10 bg-black/35 px-2 py-1.5">
        <span
          aria-hidden="true"
          className="timeline-playhead pointer-events-none absolute inset-y-0 w-[1.5px] bg-white shadow-[0_0_8px_#ff2e55]"
        />
        {heights.map((h, i) => (
          <span
            key={i}
            className="timeline-bar w-1.5 rounded-full bg-gradient-to-t from-[#ff2e55] via-[#ff8fa3] to-white/90"
            style={{
              height: `${Math.round(h * 100)}%`,
              animationDelay: `${i * 0.09}s`,
              animationDuration: `${1.15 + (i % 3) * 0.25}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (mode.id === "creator") {
    return (
      <div className="flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.45, 1, 0.45],
              y: [0, -3, 0],
            }}
            transition={{
              duration: 2.1,
              repeat: Infinity,
              delay: i * 0.38,
              ease: "easeInOut",
            }}
            className="relative h-9 w-7 overflow-hidden rounded-md border border-amber-200/45 bg-gradient-to-b from-amber-200/35 via-rose-300/15 to-black/30"
          >
            <span className="absolute top-1 left-1 h-1 w-1 rounded-full bg-amber-100/80" />
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-sky-300/20 bg-black/40 px-3 py-2 font-mono text-[11px] leading-snug text-sky-200/90">
      <motion.span
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      >
        motion.play()
      </motion.span>
      <span className="ml-1 inline-block h-3 w-1.5 animate-pulse bg-sky-300 align-middle shadow-[0_0_8px_#38bdf8]" />
    </div>
  );
}

export function HeroSection({
  introOpen = false,
  cardOpen,
  onCardOpenChange,
}: HeroSectionProps) {
  const {
    heroMode,
    setHeroMode,
    activeShaderMood,
    reducedMotion,
  } = useExperience();
  const { velocityRef } = useSmoothScroll();

  const activeModeIdx = Math.max(
    0,
    MODES.findIndex((m) => m.id === heroMode)
  );
  const mode = MODES[activeModeIdx];

  const tiltRef = useRef<HTMLDivElement>(null);
  const innerDepthRef = useRef<HTMLDivElement>(null);
  const portraitTiltRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!introOpen && !cardOpen) {
      window.scrollTo(0, 0);
    }
  }, [introOpen, cardOpen]);

  // Lock viewport strictly to 100dvh while Battle Card is CLOSED
  useEffect(() => {
    if (introOpen) return;
    if (!cardOpen) {
      window.scrollTo(0, 0);
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, [cardOpen, introOpen]);

  useEffect(() => {
    if (!cardOpen) return;
    const ctx = gsap.context(() => {
      if (wordmarkRef.current) {
        gsap.to(wordmarkRef.current, {
          xPercent: -8,
          opacity: 0.14,
          ease: "none",
          scrollTrigger: {
            trigger: "#hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
      ScrollTrigger.refresh();
    });
    return () => ctx.revert();
  }, [cardOpen]);

  const handleCardMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (cardOpen || e.pointerType !== "mouse") return;
      const el = tiltRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      const px = nx - 0.5;
      const py = ny - 0.5;

      el.style.transform = `rotateX(${(-py * 16).toFixed(2)}deg) rotateY(${(px * 18).toFixed(2)}deg) translateY(-6px) scale3d(1.035, 1.035, 1)`;
      el.style.setProperty("--mx", `${(nx * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(ny * 100).toFixed(1)}%`);

      if (innerDepthRef.current) {
        innerDepthRef.current.style.transform = `translate3d(${(px * 13).toFixed(1)}px, ${(py * 11).toFixed(1)}px, 34px)`;
      }
    },
    [cardOpen]
  );

  const handleCardLeave = useCallback(() => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.transform =
      "rotateX(0deg) rotateY(0deg) translateY(0px) scale3d(1, 1, 1)";
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "35%");
    if (innerDepthRef.current) {
      innerDepthRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    }
  }, []);

  const handlePortraitMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = portraitTiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    const px = nx - 0.5;
    const py = ny - 0.5;
    el.style.transform = `rotateX(${(-py * 10).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg) scale3d(1.018, 1.018, 1)`;
    el.style.setProperty("--mx", `${(nx * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(ny * 100).toFixed(1)}%`);
  }, []);

  const handlePortraitLeave = useCallback(() => {
    const el = portraitTiltRef.current;
    if (!el) return;
    el.style.transform = "rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "40%");
  }, []);

  const handleOpenCard = useCallback(() => {
    portfolioSfx.unlock();
    handleCardLeave();
    portfolioSfx.playCardOpen();
    onCardOpenChange(true);
  }, [handleCardLeave, onCardOpenChange]);

  return (
    <div
      className={`relative w-full overflow-x-clip bg-[#050509] text-white ${
        cardOpen ? "min-h-[100dvh]" : "h-[100dvh] overflow-hidden"
      }`}
    >
      {/* LIVE RAW WEBGL2 CAUSTIC AURORA SHADER + ATMOSPHERE */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <WebGLAurora
          mood={activeShaderMood}
          intensity={1.08}
          reducedMotion={reducedMotion}
          velocityRef={velocityRef}
          className="opacity-90"
        />

        {/* Swinging overhead volumetric pendant light fixture & caustic cone */}
        <div className="pendant-beam absolute -top-2 left-1/2 h-[88vh] w-[min(92vw,780px)]">
          <div className="mx-auto h-10 w-px bg-gradient-to-b from-white/5 via-white/40 to-white/85" />
          <motion.div
            animate={{
              backgroundColor: mode.hex,
              boxShadow: `0 0 32px 10px ${mode.beamColor}, 0 0 110px 28px ${mode.softBg}`,
            }}
            transition={{ duration: 0.7 }}
            className="mx-auto h-2.5 w-9 rounded-full"
          />
          <motion.div
            animate={{
              background: `linear-gradient(180deg, ${mode.beamColor} 0%, ${mode.softBg} 40%, rgba(5,5,9,0) 88%)`,
            }}
            transition={{ duration: 0.8 }}
            className="mx-auto -mt-1 h-[78vh] w-full opacity-42 blur-2xl"
            style={{
              clipPath: "polygon(47% 0%, 53% 0%, 100% 100%, 0% 100%)",
            }}
          />
        </div>

        <div className="caustic-beam absolute -top-[18%] left-[10%] h-[136%] w-[24vw] blur-2xl" />
        <div className="ambient-dot-grid absolute inset-0" />

        {SPARKLES.map((s, idx) => (
          <motion.span
            key={idx}
            animate={{ color: idx % 2 === 0 ? mode.hex : "#f8fafc" }}
            transition={{ duration: 0.8 }}
            className="sparkle-star absolute leading-none select-none"
            style={{
              left: s.left,
              top: s.top,
              fontSize: `${s.size}px`,
              animationDuration: s.dur,
              animationDelay: s.delay,
              textShadow: `0 0 14px ${idx % 2 === 0 ? mode.hex : "rgba(255,255,255,0.75)"}`,
            }}
          >
            ✦
          </motion.span>
        ))}

        {MOTES.map((m, idx) => (
          <motion.span
            key={idx}
            animate={{
              backgroundColor: idx % 2 === 0 ? mode.hex : "#e8f2ff",
              boxShadow: `0 0 12px ${idx % 2 === 0 ? mode.hex : "rgba(180,220,255,0.85)"}`,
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

        <div
          className="shooting-glint absolute top-[18%] left-0 h-px w-[28vw] bg-gradient-to-r from-transparent via-white/70 to-transparent"
          style={{ boxShadow: `0 0 12px ${mode.beamColor}` }}
        />

        <div className="cinema-corners pointer-events-none fixed inset-5 sm:inset-8">
          <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-white/40" />
          <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-white/40" />
          <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/40" />
          <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/40" />
        </div>

        <div className="grain-overlay absolute inset-0" />
      </div>

      {/* HERO STAGE */}
      <section
        id="hero"
        className={`relative z-10 flex w-full flex-col items-center justify-center px-5 sm:px-10 lg:px-14 ${
          cardOpen
            ? "min-h-[100dvh] pt-12 pb-24"
            : "h-[100dvh] overflow-hidden py-8"
        }`}
        style={{ perspective: "1800px" }}
      >
        <AnimatePresence>
          {cardOpen && (
            <motion.div
              ref={wordmarkRef}
              aria-hidden="true"
              initial={{ opacity: 0, y: 18, letterSpacing: "0.2em" }}
              animate={{ opacity: 0.85, y: 0, letterSpacing: "0.06em" }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none fixed inset-x-0 bottom-[2vh] z-0 overflow-hidden text-center select-none"
            >
              <span
                className="wordmark-prism inline-block bg-clip-text font-serif text-[clamp(5.5rem,20vw,18rem)] leading-none font-light italic text-transparent"
                style={{ backgroundImage: mode.wordmarkGradient }}
              >
                Bhavan
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {!cardOpen ? (
            <motion.div
              key="battle-card-closed"
              initial={{ opacity: 0, scale: 0.84, y: 34, rotateY: -18, filter: "blur(12px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateY: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 1.06, filter: "blur(6px)" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex flex-col items-center"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="lens-tick-ring h-[min(96vw,740px)] w-[min(96vw,740px)] rounded-full opacity-35" />
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                <div className="orbit-satellite relative h-[min(92vw,660px)] w-[min(92vw,660px)] rounded-full">
                  <span className="absolute top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_18px_6px_rgba(255,46,85,0.75)]" />
                  <span className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-200 shadow-[0_0_14px_4px_rgba(89,194,255,0.75)]" />
                </div>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ perspective: "900px" }}
              >
                <div
                  className="orbit-ring-primary h-[min(92vw,680px)] w-[min(92vw,680px)] rounded-full border border-white/25"
                  style={{
                    boxShadow: `0 0 40px ${mode.softBg}, inset 0 0 40px ${mode.softBg}`,
                    background:
                      "conic-gradient(from 0deg, transparent 0deg, rgba(255,46,85,0.24) 60deg, rgba(255,255,255,0.42) 95deg, rgba(89,194,255,0.24) 150deg, transparent 220deg, rgba(255,173,117,0.24) 300deg, transparent 360deg)",
                    maskImage:
                      "radial-gradient(closest-side, transparent 84%, black 88%, black 96%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(closest-side, transparent 84%, black 88%, black 96%, transparent 100%)",
                  }}
                />
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ perspective: "900px" }}
              >
                <div className="orbit-ring-secondary h-[min(86vw,540px)] w-[min(86vw,540px)] rounded-full border border-dashed border-rose-200/35" />
              </div>

              <motion.div
                aria-hidden="true"
                animate={{
                  backgroundColor: mode.hex,
                  opacity: [0.18, 0.34, 0.18],
                  scaleX: [0.92, 1.08, 0.92],
                }}
                transition={{ duration: 5.4, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -bottom-11 left-1/2 h-14 w-[78%] -translate-x-1/2 rounded-full blur-3xl"
              />

              <div className="card-levitate relative z-10">
                <div
                  onPointerMove={handleCardMove}
                  onPointerLeave={handleCardLeave}
                  style={{ perspective: "1400px" }}
                  className="relative"
                >
                  <div
                    ref={tiltRef}
                    role="button"
                    tabIndex={0}
                    onClick={handleOpenCard}
                    onMouseEnter={() => portfolioSfx.playHover(780)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleOpenCard();
                      }
                    }}
                    aria-label="Open Bhavakanth battle card"
                    style={{ transformStyle: "preserve-3d" }}
                    className="battle-card-root group relative h-[min(76dvh,610px)] w-[min(86vw,415px)] rounded-[28px] transition-transform duration-300 ease-out will-change-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/80"
                  >
                    <div
                      aria-hidden="true"
                      className="battle-glow-border pointer-events-none absolute -inset-[3px] rounded-[31px] opacity-65 blur-[15px] transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <div
                      aria-hidden="true"
                      className="battle-glow-border pointer-events-none absolute -inset-[1.25px] rounded-[29px] opacity-85 transition-opacity duration-500 group-hover:opacity-100"
                    />

                    <div className="battle-glass-sweep relative h-full w-full overflow-hidden rounded-[28px] border border-white/22 bg-[#0a0b12] shadow-[0_44px_110px_-16px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.28)]">
                      <img
                        src="/media/bhavan-photo.jpg"
                        alt="Bhavakanth as Bhavan"
                        className="h-full w-full scale-[1.05] object-cover object-top brightness-[0.68] contrast-[1.1] saturate-[0.82] transition-all duration-700 ease-[cubic-bezier(0.2,0.85,0.2,1)] group-hover:scale-[1.12] group-hover:brightness-[1.03] group-hover:saturate-[1.16]"
                      />

                      <div
                        aria-hidden="true"
                        className="holo-foil pointer-events-none absolute inset-0 z-10 opacity-35 transition-opacity duration-500 group-hover:opacity-95"
                      />

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-3.5 z-10 rounded-[20px] border border-white/[0.14] transition-colors duration-500 group-hover:border-white/30"
                      />

                      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-10 pt-8 font-mono text-[10px] tracking-[0.26em] text-white/95 uppercase [text-shadow:0_1px_12px_rgba(0,0,0,0.88)]">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#ff2e55] shadow-[0_0_8px_#ff2e55]" />
                          No. 01
                        </span>
                        <span className="text-rose-100/90 transition-transform duration-500 group-hover:rotate-90">
                          ✦
                        </span>
                      </div>

                      <div
                        className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-end p-7 sm:p-8"
                        style={{
                          background:
                            "linear-gradient(to top, rgba(5, 5, 10, 0.96) 0%, rgba(5, 5, 10, 0.68) 32%, rgba(5, 5, 10, 0.1) 62%, rgba(5, 5, 10, 0) 100%)",
                        }}
                      >
                        <div
                          ref={innerDepthRef}
                          className="transition-transform duration-300 ease-out will-change-transform"
                        >
                          <p className="font-mono text-[10px] tracking-[0.28em] text-rose-200/80 uppercase">
                            Creator &middot; Portfolio
                          </p>

                          <h1 className="mt-2 font-serif text-[clamp(2.2rem,5.2vw,3rem)] leading-[0.98] font-light tracking-[-0.015em] text-white">
                            Bhavakanth
                            <span
                              className="liquid-name-sheen block bg-clip-text italic text-transparent"
                              style={{ backgroundImage: mode.nameGradient }}
                            >
                              as Bhavan
                            </span>
                          </h1>

                          <p className="mt-3 text-xs leading-relaxed font-light text-white/75 sm:text-[13px]">
                            Video Editor &middot; Content Creator &middot;{" "}
                            <span className="whitespace-nowrap">
                              Web Developer Trainee
                            </span>
                          </p>

                          <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
                            <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-white uppercase transition-transform duration-300 group-hover:translate-x-1.5">
                              <span>Open Card</span>
                              <ArrowRight className="h-3.5 w-3.5 text-[#ff5c7a]" />
                            </span>
                            <span className="font-mono text-[9px] tracking-[0.24em] text-white/45 uppercase">
                              Edition 26
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="battle-card-opened"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.96, filter: "blur(8px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-12 lg:gap-16"
            >
              {/* Expanding double diffraction shockwave on card open */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0.9, scale: 0.2 }}
                animate={{ opacity: 0, scale: 2.35 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
              >
                <div
                  className="h-[46vmax] w-[46vmax] rounded-full border-2 border-white/35"
                  style={{ boxShadow: `0 0 80px 18px ${mode.beamColor}` }}
                />
              </motion.div>
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0.7, scale: 0.15 }}
                animate={{ opacity: 0, scale: 1.8 }}
                transition={{ duration: 1.25, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
              >
                <div className="h-[38vmax] w-[38vmax] rounded-full border border-dashed border-white/30" />
              </motion.div>

              {/* LEFT: Portrait with 3D tilt, orbital ring & holo sheen */}
              <motion.div
                initial={{ opacity: 0, x: -40, scale: 0.92, rotateY: 16 }}
                animate={{ opacity: 1, x: 0, scale: 1, rotateY: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="relative mx-auto w-full max-w-[365px] md:col-span-5 md:max-w-none"
                style={{ perspective: "1400px" }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2"
                  style={{ perspective: "900px" }}
                >
                  <motion.div
                    animate={{ borderColor: mode.ringColor }}
                    transition={{ duration: 0.7 }}
                    className="orbit-ring-primary h-[490px] w-[490px] rounded-full border"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="lens-tick-ring h-[520px] w-[520px] rounded-full opacity-20" />
                </div>

                <div
                  ref={portraitTiltRef}
                  onPointerMove={handlePortraitMove}
                  onPointerLeave={handlePortraitLeave}
                  className="group relative rounded-[28px] p-[1.5px] transition-transform duration-300 ease-out will-change-transform"
                >
                  <motion.div
                    aria-hidden="true"
                    animate={{ background: mode.borderGradient }}
                    transition={{ duration: 0.7 }}
                    className="pointer-events-none absolute -inset-[4px] rounded-[32px] opacity-65 blur-[15px] transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ background: mode.borderGradient }}
                    transition={{ duration: 0.7 }}
                    className="pointer-events-none absolute inset-0 rounded-[28px] opacity-90"
                  />

                  <div className="portrait-ambient-sheen relative aspect-[3/4] w-full overflow-hidden rounded-[27px] border border-white/15 bg-[#0a0b12] shadow-[0_38px_95px_-18px_rgba(0,0,0,0.92)]">
                    <img
                      src="/media/bhavan-photo.jpg"
                      alt="Bhavakanth as Bhavan"
                      className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.2,0.85,0.2,1)] group-hover:scale-[1.05]"
                    />
                    <div
                      aria-hidden="true"
                      className="holo-foil pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-55"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3.5 rounded-[19px] border border-white/[0.16]"
                    />
                  </div>
                </div>
              </motion.div>

              {/* RIGHT: Identity + Live Stage + Mode Switcher + Action Pills */}
              <div className="flex flex-col items-center text-center md:col-span-7 md:items-start md:text-left">
                <motion.p
                  initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.28em] text-white/75 uppercase"
                >
                  <motion.span
                    animate={{ backgroundColor: mode.hex, width: [24, 38, 32] }}
                    transition={{ duration: 0.6 }}
                    className="h-px"
                  />
                  <span>{mode.shortTag}</span>
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.68, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 font-serif text-[clamp(2.9rem,6.8vw,5.4rem)] leading-[0.98] font-light tracking-[-0.025em] text-white"
                >
                  Bhavakanth
                  <span
                    className="liquid-name-sheen block bg-clip-text italic text-transparent"
                    style={{ backgroundImage: mode.nameGradient }}
                  >
                    as Bhavan
                  </span>
                </motion.h1>

                <motion.div
                  key={mode.id}
                  initial={{ scaleX: 0, opacity: 0.5 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-3 h-[1.5px] w-36 origin-left rounded-full md:w-52"
                  style={{
                    background: `linear-gradient(90deg, ${mode.hex}, rgba(255,255,255,0.6), transparent)`,
                    boxShadow: `0 0 12px ${mode.beamColor}`,
                  }}
                />

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                  className="mt-5 flex w-full max-w-xl items-center justify-between gap-4 rounded-2xl border border-white/[0.12] bg-white/[0.032] px-5 py-3.5 backdrop-blur-md"
                >
                  <p className="text-left text-xs leading-relaxed font-light text-white/75 sm:text-[13px]">
                    {mode.note}
                  </p>
                  <div className="shrink-0">
                    <LiveModeStage mode={mode} />
                  </div>
                </motion.div>

                <div className="mt-6 grid w-full grid-cols-1 gap-3.5 sm:grid-cols-3">
                  {MODES.map((item, idx) => {
                    const Icon = item.icon;
                    const isActive = idx === activeModeIdx;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setHeroMode(item.id);
                          portfolioSfx.playModeSwitch(idx);
                        }}
                        onMouseEnter={() => {
                          portfolioSfx.playHover(720 + idx * 90);
                        }}
                        initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{
                          duration: 0.58,
                          delay: 0.38 + idx * 0.09,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`spotlight-card group/tile relative flex flex-col overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-md transition-all duration-300 ${
                          isActive
                            ? "-translate-y-1.5 border-white/35 bg-white/[0.08] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)]"
                            : "border-white/[0.1] bg-white/[0.025] opacity-75 hover:opacity-100"
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="active-mode-glow"
                            transition={{ type: "spring", stiffness: 260, damping: 26 }}
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: `radial-gradient(circle at 20% 0%, ${item.softBg}, transparent 75%)`,
                            }}
                          />
                        )}

                        <div className="relative z-10 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-white/60">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: item.hex,
                                boxShadow: isActive ? `0 0 10px ${item.hex}` : "none",
                              }}
                            />
                            {item.index}
                          </span>
                          <Icon
                            className="h-3.5 w-3.5 transition-transform duration-300 group-hover/tile:scale-110"
                            style={{ color: isActive ? item.hex : "rgba(255,255,255,0.5)" }}
                          />
                        </div>

                        <div className="relative z-10 flex flex-1 flex-col justify-between">
                          <h2 className="mt-5 font-serif text-xl leading-[1.15] font-normal text-white sm:min-h-[2.9rem]">
                            {item.title}
                          </h2>
                          <p className="mt-2 font-mono text-[10px] tracking-[0.1em] text-white/50 uppercase">
                            {item.shortTag}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pulsing vertical scroll thread when Hero is opened */}
        {cardOpen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-20 left-1/2 hidden h-12 w-px -translate-x-1/2 overflow-hidden bg-white/10 md:block"
          >
            <div
              className="scroll-thread-pulse h-1/2 w-full"
              style={{ backgroundColor: mode.hex }}
            />
          </div>
        )}
      </section>

      {/* Scrolltide Velocity-Reactive Editorial Marquee */}
      {cardOpen && (
        <VelocityMarquee
          items={[
            "Video Editing",
            "DaVinci Resolve",
            "CapCut Velocity",
            "Motion Design",
            "Content Creation",
            "Frontend Craft",
            "WebGL Shaders",
            "Interactive Sound",
          ]}
          accentColor={mode.hex}
          velocityRef={velocityRef}
        />
      )}

      {/* CHAPTER 02: VIDEO EDITING & REEL DECK */}
      {cardOpen && <VideoEditingSection />}

      {/* CHAPTER 03: WEB DEVELOPER CODE LAB */}
      {cardOpen && <WebDevSection />}

      {/* CHAPTER 04: CONTACT & SOCIAL STAMPS */}
      {cardOpen && <ContactSection />}
    </div>
  );
}
