"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useInView, useScroll, useTransform } from "motion/react";
import {
  Braces,
  Cpu,
  Layers,
  RotateCcw,
  Terminal,
  Zap,
} from "lucide-react";
import { useExperience } from "@/components/PortfolioExperience";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import { VelocityMarquee } from "@/components/VelocityMarquee";
import { portfolioSfx } from "@/lib/sfx";

const TYPED_LINES = [
  "Still a trainee — learning React, TypeScript, and the living craft of modern web languages.",
  "Rooted in strong foundations of HTML, CSS, and JavaScript, turning quiet ideas into fluid interfaces.",
  "Guided by an intentional AI workflow — prototyping faster, refining deeper, and building with heart.",
] as const;

const SKILL_GROUPS = [
  {
    id: "roots",
    index: "01",
    title: "Strong Foundations",
    subtitle: "Where I stand solid today",
    accent: "#59c2ff",
    softBg: "rgba(89, 194, 255, 0.22)",
    icon: Braces,
    items: [
      { name: "HTML5", pct: 90 },
      { name: "CSS3 & Tailwind", pct: 86 },
      { name: "JavaScript", pct: 82 },
    ],
  },
  {
    id: "learning",
    index: "02",
    title: "Currently Mastering",
    subtitle: "Building deeper every day",
    accent: "#a78bfa",
    softBg: "rgba(167, 139, 250, 0.22)",
    icon: Layers,
    items: [
      { name: "React & Next.js", pct: 68 },
      { name: "TypeScript", pct: 62 },
      { name: "GSAP & Motion", pct: 74 },
    ],
  },
  {
    id: "workflow",
    index: "03",
    title: "AI-Assisted Workflow",
    subtitle: "Speed meets creative taste",
    accent: "#ff5c8a",
    softBg: "rgba(255, 92, 138, 0.22)",
    icon: Cpu,
    items: [
      { name: "Rapid Scaffolding", pct: 88 },
      { name: "Iterative Polish", pct: 85 },
      { name: "Creative Direction", pct: 92 },
    ],
  },
] as const;

interface TerminalEntry {
  cmd: string;
  output: string;
  accent?: string;
}

function ConstellationBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const pointer = { x: -999, y: -999 };
    const palette = ["#59c2ff", "#a78bfa", "#ff5c8a", "#e2e8f0"];

    interface Node {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
    }

    let nodes: Node[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(24, Math.min(54, Math.round((w * h) / 24000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1.4 + (i % 3) * 0.65,
        color: palette[i % palette.length],
      }));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -999;
      pointer.y = -999;
    };

    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, w, h);
      const reduced = document.documentElement.dataset.reducedMotion === "true";

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reduced) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 135) {
            ctx.strokeStyle = `rgba(128, 196, 255, ${(1 - d / 135) * 0.14})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        const dp = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (dp < 165) {
          ctx.strokeStyle = `rgba(255, 92, 138, ${(1 - dp / 165) * 0.36})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }

        ctx.fillStyle = a.color;
        ctx.globalAlpha = dp < 165 ? 0.95 : 0.55;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}

function TinyAnimeMascot() {
  const [excited, setExcited] = useState(false);

  const triggerChirp = () => {
    setExcited(true);
    portfolioSfx.playMascotChirp();
    window.setTimeout(() => setExcited(false), 620);
  };

  return (
    <motion.button
      type="button"
      onClick={triggerChirp}
      onMouseEnter={triggerChirp}
      animate={
        excited
          ? { y: [0, -12, 0], rotate: [0, -6, 6, 0], scale: [1, 1.12, 1] }
          : { y: [0, -5, 0] }
      }
      transition={
        excited
          ? { duration: 0.55, ease: "easeOut" }
          : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
      }
      aria-label="Play cute coding mascot sound"
      className="group relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-sky-300/25 bg-[#090d1a]/80 p-1.5 shadow-[0_0_32px_rgba(89,194,255,0.22)] backdrop-blur-md focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:h-24 sm:w-24 sm:p-2"
    >
      <motion.span
        aria-hidden="true"
        animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        className="absolute -top-2.5 -right-2 font-mono text-[11px] text-rose-300 drop-shadow-[0_0_8px_#ff2e55]"
      >
        ✦
      </motion.span>
      <motion.span
        aria-hidden="true"
        animate={{ y: [0, -4, 0], opacity: [0.3, 0.9, 0.3] }}
        transition={{ duration: 2.6, repeat: Infinity, delay: 0.5 }}
        className="absolute -top-2 -left-2 font-mono text-[9px] text-sky-300"
      >
        &lt;/&gt;
      </motion.span>

      <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
        <path d="M17 38 C17 18, 63 18, 63 38" fill="none" stroke="#59c2ff" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M21 38 C20 22, 60 22, 59 38 C59 42, 54 34, 48 33 C42 32, 39 39, 34 34 C29 30, 23 36, 21 38 Z" fill="#151828" />
        <ellipse cx="40" cy="44" rx="17" ry="15" fill="#fde2cc" />
        <path d="M23 36 Q30 28 36 39 Q41 30 47 38 Q52 29 57 37 Q54 24 40 24 Q26 24 23 36 Z" fill="#151828" />
        <motion.g
          animate={{ scaleY: excited ? 0.25 : [1, 1, 1, 0.12, 1] }}
          transition={
            excited
              ? { duration: 0.2 }
              : { duration: 4.5, repeat: Infinity, times: [0, 0.88, 0.92, 0.95, 1] }
          }
          style={{ transformOrigin: "40px 44px" }}
        >
          <ellipse cx="33" cy="44" rx="2.8" ry="3.6" fill="#0f172a" />
          <circle cx="32.2" cy="42.8" r="1.1" fill="#ffffff" />
          <ellipse cx="47" cy="44" rx="2.8" ry="3.6" fill="#0f172a" />
          <circle cx="46.2" cy="42.8" r="1.1" fill="#ffffff" />
        </motion.g>
        <ellipse cx="29" cy="48.5" rx="2.8" ry="1.3" fill="#ff7597" opacity="0.55" />
        <ellipse cx="51" cy="48.5" rx="2.8" ry="1.3" fill="#ff7597" opacity="0.55" />
        <path
          d={excited ? "M35.5 50.5 Q40 55 44.5 50.5" : "M36.5 50.5 Q40 53.5 43.5 50.5"}
          fill="none"
          stroke="#47282b"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect x="13" y="37" width="8" height="14" rx="4" fill="#0f172a" stroke="#59c2ff" strokeWidth="1.6" />
        <rect x="59" y="37" width="8" height="14" rx="4" fill="#0f172a" stroke="#59c2ff" strokeWidth="1.6" />
        <rect x="24" y="61" width="32" height="11" rx="3" fill="#111827" stroke="#a78bfa" strokeWidth="1.4" />
        <circle cx="40" cy="66.5" r="2" fill={excited ? "#ff2e55" : "#59c2ff"} />
      </svg>
    </motion.button>
  );
}

export function WebDevSection() {
  const { setShaderOverride, triggerParty, toast } = useExperience();
  const { scrollTo, velocityRef } = useSmoothScroll();

  const sectionRef = useRef<HTMLElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const manifestoRef = useRef<HTMLDivElement>(null);
  const skillsRef = useRef<HTMLDivElement>(null);

  const isTerminalInView = useInView(terminalRef, { amount: 0.2, once: true });
  const isManifestoInView = useInView(manifestoRef, { amount: 0.25, once: true });
  const isSkillsInView = useInView(skillsRef, { amount: 0.1, once: true });

  const { scrollYProgress: quoteScroll } = useScroll({
    target: manifestoRef,
    offset: ["start end", "center 58%"],
  });
  const quoteY = useTransform(quoteScroll, [0, 1], [34, 0]);
  const quoteOpacity = useTransform(quoteScroll, [0, 0.45, 1], [0.25, 0.9, 1]);
  const underlineScale = useTransform(quoteScroll, [0.2, 0.95], [0, 1]);

  const [typedLines, setTypedLines] = useState<string[]>(["", "", ""]);
  const [cursorLine, setCursorLine] = useState(0);
  const [runNonce, setRunNonce] = useState(0);
  const [cmdInput, setCmdInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState<TerminalEntry[]>([]);
  const manifestoSoundFiredRef = useRef(false);

  useEffect(() => {
    if (!isTerminalInView) return;

    const prefersReduced =
      document.documentElement.dataset.reducedMotion === "true" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setTypedLines([...TYPED_LINES]);
      setCursorLine(2);
      return;
    }

    setTypedLines(["", "", ""]);
    setCursorLine(0);

    let lineIdx = 0;
    let charIdx = 0;
    let cancelled = false;
    let timer = 0;

    const step = () => {
      if (cancelled) return;
      if (lineIdx >= TYPED_LINES.length) {
        setCursorLine(2);
        return;
      }

      const full = TYPED_LINES[lineIdx];
      const currentLine = lineIdx;
      charIdx += 1;
      const nextSlice = full.slice(0, charIdx);
      const ch = full[charIdx - 1];

      setCursorLine(currentLine);
      setTypedLines((prev) => {
        const copy = [...prev];
        copy[currentLine] = nextSlice;
        return copy;
      });

      if (ch && ch !== " " && charIdx % 3 === 0) {
        portfolioSfx.playKeyTick();
      }

      if (charIdx >= full.length) {
        lineIdx += 1;
        charIdx = 0;
        timer = window.setTimeout(step, 140);
      } else {
        timer = window.setTimeout(step, ch === "," || ch === "—" ? 42 : 8);
      }
    };

    timer = window.setTimeout(step, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isTerminalInView, runNonce]);

  useEffect(() => {
    if (isManifestoInView && !manifestoSoundFiredRef.current) {
      manifestoSoundFiredRef.current = true;
      portfolioSfx.playManifestoImpact();
    }
  }, [isManifestoInView]);

  const handleReplayTyping = useCallback(() => {
    portfolioSfx.playModeSwitch(2);
    setRunNonce((n) => n + 1);
  }, []);

  const handleCommand = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const raw = cmdInput.trim();
      if (!raw) return;
      const cmd = raw.toLowerCase();
      setCmdInput("");
      portfolioSfx.playTerminalEnter();

      let output = "";
      let accent = "#59c2ff";

      if (cmd === "help") {
        output =
          "Commands: about · skills · reels · contact · sound · ambient · matrix · sunset · aurora · party · clear";
      } else if (cmd === "about") {
        output = "Bhavakanth (Bhavan) — Video Editor, Content Creator & Web Developer Trainee crafting living motion.";
        accent = "#ffad75";
      } else if (cmd === "skills") {
        output = "Core: HTML5, CSS3, JS · Growing: React, Next.js, TypeScript, GSAP, Motion · Edge: AI Workflow & Taste.";
      } else if (cmd === "reels") {
        output = "Warping to @know_bhavan.21 Video Editing Reel Deck...";
        accent = "#ff2e55";
        scrollTo("#video-editing");
      } else if (cmd === "contact") {
        output = "Warping to Contact & Scannable QR Stamps...";
        accent = "#25d366";
        scrollTo("#contact");
      } else if (cmd === "sound") {
        const muted = portfolioSfx.toggleMute();
        output = muted ? "Audio engine muted." : "Audio engine live & active.";
        accent = muted ? "#94a3b8" : "#59c2ff";
      } else if (cmd === "ambient") {
        const on = portfolioSfx.toggleAmbient();
        output = on ? "Ambient cinema drone ignited." : "Ambient drone paused.";
        accent = "#a78bfa";
      } else if (cmd === "matrix") {
        setShaderOverride("matrix");
        portfolioSfx.playPresetPing(4);
        output = "WebGL2 aurora shader locked to MATRIX mode.";
        accent = "#10b981";
        toast("Shader: Matrix", "#10b981");
      } else if (cmd === "sunset") {
        setShaderOverride("sunset");
        portfolioSfx.playPresetPing(3);
        output = "WebGL2 aurora shader locked to SUNSET mode.";
        accent = "#fb7185";
        toast("Shader: Sunset", "#fb7185");
      } else if (cmd === "aurora") {
        setShaderOverride(null);
        portfolioSfx.playPresetPing(0);
        output = "WebGL2 aurora shader restored to AUTO chapter sync.";
      } else if (cmd === "party") {
        triggerParty();
        output = "✦ Celebration burst dispatched! Enjoy the sparks.";
        accent = "#ff2e55";
      } else if (cmd === "clear") {
        setCmdHistory([]);
        return;
      } else {
        output = `Unknown command "${raw}". Try "help" or "party".`;
        accent = "#fb7185";
        portfolioSfx.playErrorBuzz();
      }

      setCmdHistory((prev) => [...prev.slice(-3), { cmd: raw, output, accent }]);
    },
    [cmdInput, scrollTo, setShaderOverride, toast, triggerParty]
  );

  const handleSpotMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--sx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--sy", `${e.clientY - rect.top}px`);
  };

  return (
    <>
      <section
        id="web-developer"
        ref={sectionRef}
        className="relative z-20 w-full overflow-x-clip border-t border-white/[0.08] bg-[#04060d]/82 px-5 pt-20 pb-14 text-white backdrop-blur-[2px] sm:px-10 sm:pt-24 sm:pb-16 lg:px-14"
      >
        <ConstellationBackdrop />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="aurora-orb-indigo absolute -top-[14%] -left-[10%] h-[62vmax] w-[62vmax] rounded-full opacity-75 blur-3xl" />
          <div className="aurora-orb-rose absolute -right-[14%] -bottom-[14%] h-[58vmax] w-[58vmax] rounded-full opacity-50 blur-3xl" />
          <div className="caustic-beam absolute -top-[20%] left-[38%] h-[140%] w-[22vw] opacity-30 blur-2xl" />
          <div className="grain-overlay absolute inset-0" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl">
          {/* Header + Tiny Anime Coding Mascot */}
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-2.5 font-mono text-[10px] tracking-[0.28em] text-sky-300/85 uppercase sm:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#59c2ff] shadow-[0_0_10px_#59c2ff]" />
                Chapter 03 &middot; Web Developer Trainee
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.3rem,5.6vw,4.6rem)] leading-[1.02] font-light tracking-[-0.02em] text-white">
                Code shaped with{" "}
                <span
                  className="liquid-name-sheen bg-clip-text italic text-transparent"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg, #59c2ff, #e0f2fe, #a78bfa, #ff5c8a, #59c2ff)",
                  }}
                >
                  living motion
                </span>
              </h2>
            </div>

            <TinyAnimeMascot />
          </div>

          {/* LIVE INTERACTIVE TERMINAL WINDOW */}
          <motion.div
            ref={terminalRef}
            initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-8 overflow-hidden rounded-3xl border border-white/15 bg-[#080c17]/86 shadow-[0_36px_90px_-20px_rgba(0,0,0,0.92)] backdrop-blur-xl"
          >
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{
                background: "linear-gradient(90deg, #59c2ff, #a78bfa, #ff5c8a, #59c2ff)",
              }}
            />

            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]/85" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/85" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]/85" />
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] tracking-[0.06em] text-white/55">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <span className="hidden sm:inline">bhavan@portfolio ~ /web-dev</span>
                  <span className="sm:hidden">~/web-dev</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleReplayTyping}
                onMouseEnter={() => portfolioSfx.playHover(900)}
                aria-label="Replay typing animation"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-white/75 uppercase transition-colors hover:border-sky-300/50 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Replay
              </button>
            </div>

            <div className="space-y-3 p-6 font-mono text-sm leading-relaxed sm:p-8 sm:text-[15px]">
              {TYPED_LINES.map((full, idx) => {
                const shown = typedLines[idx] ?? "";
                const showCursor = cursorLine === idx && !cmdInput;
                const lineColor =
                  idx === 0 ? "text-sky-100" : idx === 1 ? "text-white/85" : "text-rose-100/90";
                return (
                  <div key={idx} className="flex min-h-[1.7em] items-start gap-3">
                    <span
                      className="mt-0.5 shrink-0 text-[12px] select-none"
                      style={{ color: idx === 0 ? "#59c2ff" : idx === 1 ? "#a78bfa" : "#ff5c8a" }}
                    >
                      0{idx + 1} &gt;
                    </span>
                    <p className={`font-light ${lineColor}`}>
                      <span aria-hidden="true">
                        {shown}
                        {showCursor && (
                          <span className="ml-1 inline-block h-[1.1em] w-[8px] animate-pulse bg-[#59c2ff] align-middle shadow-[0_0_12px_#59c2ff]" />
                        )}
                      </span>
                      <span className="sr-only">{full}</span>
                    </p>
                  </div>
                );
              })}

              {/* Interactive command history */}
              {cmdHistory.length > 0 && (
                <div className="space-y-2 border-t border-white/[0.08] pt-3 text-[12.5px]">
                  {cmdHistory.map((entry, i) => (
                    <div key={`${entry.cmd}-${i}`} className="space-y-0.5">
                      <p className="text-white/55">
                        <span className="text-emerald-400">guest@bhavan $</span> {entry.cmd}
                      </p>
                      <p className="pl-4 font-light" style={{ color: entry.accent }}>
                        {entry.output}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Live command input */}
              <form
                onSubmit={handleCommand}
                className="flex items-center gap-2 border-t border-white/[0.08] pt-3"
              >
                <span className="shrink-0 text-[12px] text-emerald-400 select-none">
                  guest@bhavan $
                </span>
                <input
                  id="terminal-command-input"
                  name="terminalCommand"
                  type="text"
                  value={cmdInput}
                  onChange={(e) => {
                    setCmdInput(e.target.value);
                    portfolioSfx.playKeyTick();
                  }}
                  placeholder='type "help", "matrix", or "party"...'
                  aria-label="Interactive portfolio terminal"
                  className="w-full bg-transparent text-[13px] text-white placeholder-white/30 outline-none"
                />
              </form>
            </div>
          </motion.div>

          {/* MANIFESTO QUOTE */}
          <div
            ref={manifestoRef}
            className="relative my-14 flex flex-col items-center justify-center overflow-x-clip px-2 py-8 text-center sm:my-16 sm:py-10"
          >
            {isManifestoInView && (
              <>
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0.72, scale: 0.25 }}
                  animate={{ opacity: 0, scale: 1.85 }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-300/60 shadow-[0_0_48px_rgba(89,194,255,0.45)]"
                />
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0.5, scale: 0.2 }}
                  animate={{ opacity: 0, scale: 1.45 }}
                  transition={{ duration: 1.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-rose-300/50"
                />
              </>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-48 w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(89,194,255,0.2)_0%,rgba(255,46,85,0.12)_45%,transparent_75%)] blur-3xl"
            />

            <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-white/60 uppercase">
              <Zap className="h-3.5 w-3.5 text-[#59c2ff]" />
              The Rule I Build By
            </span>

            <motion.blockquote
              style={{ y: quoteY, opacity: quoteOpacity }}
              className="relative mt-5 max-w-5xl will-change-transform"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -left-2 font-serif text-6xl text-sky-300/35 sm:-left-10 sm:text-8xl"
              >
                &ldquo;
              </span>

              <p className="text-balance font-serif text-[clamp(2rem,5.2vw,4.35rem)] leading-[1.08] font-light tracking-[-0.02em] text-white">
                Trust my{" "}
                <span className="relative inline-block">
                  <span
                    className="liquid-name-sheen bg-clip-text font-normal italic text-transparent"
                    style={{
                      backgroundImage:
                        "linear-gradient(90deg, #ff2e55, #ffd0d8, #59c2ff, #ff2e55)",
                    }}
                  >
                    work
                  </span>
                  <motion.span
                    aria-hidden="true"
                    style={{ scaleX: underlineScale }}
                    className="absolute inset-x-0 -bottom-1 h-[3px] origin-left rounded-full bg-gradient-to-r from-[#ff2e55] via-white to-[#59c2ff] shadow-[0_0_16px_rgba(89,194,255,0.9)]"
                  />
                </span>{" "}
                <span className="text-white/55 italic">&mdash;</span>{" "}
                <span className="block text-white/90">
                  not my experience, nor my certificates.
                </span>
              </p>
            </motion.blockquote>
          </div>

          {/* 3-COLUMN SPOTLIGHT BORDER CRAFT MATRIX */}
          <div ref={skillsRef} className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {SKILL_GROUPS.map((group, gIdx) => {
              const Icon = group.icon;
              return (
                <motion.div
                  key={group.id}
                  onPointerMove={handleSpotMove}
                  initial={{ opacity: 0, y: 22 }}
                  animate={isSkillsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
                  transition={{
                    duration: 0.6,
                    delay: gIdx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ ["--spot-color" as string]: group.accent }}
                  onMouseEnter={() => portfolioSfx.playHover(640 + gIdx * 140)}
                  className="spotlight-card group/skill relative overflow-hidden rounded-3xl border border-white/[0.11] bg-white/[0.028] p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:bg-white/[0.055]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-45 transition-opacity duration-300 group-hover/skill:opacity-95"
                    style={{
                      background: `radial-gradient(circle at 12% 0%, ${group.softBg}, transparent 68%)`,
                    }}
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: group.accent,
                          boxShadow: `0 0 10px ${group.accent}`,
                        }}
                      />
                      {group.index}
                    </span>
                    <Icon
                      className="h-4 w-4 transition-transform duration-300 group-hover/skill:scale-110"
                      style={{ color: group.accent }}
                    />
                  </div>

                  <h3 className="relative z-10 mt-5 font-serif text-2xl font-normal text-white">
                    {group.title}
                  </h3>
                  <p className="relative z-10 mt-1 font-mono text-[10px] tracking-[0.12em] text-white/50 uppercase">
                    {group.subtitle}
                  </p>

                  <div className="relative z-10 mt-6 space-y-4">
                    {group.items.map((item, iIdx) => (
                      <div key={item.name}>
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-white/85">{item.name}</span>
                          <span style={{ color: group.accent }}>{item.pct}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: isSkillsInView ? item.pct / 100 : 0 }}
                            transition={{
                              duration: 0.9,
                              delay: 0.14 + gIdx * 0.08 + iIdx * 0.07,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full w-full origin-left rounded-full"
                            style={{
                              background: `linear-gradient(90deg, ${group.accent}, #ffffff)`,
                              boxShadow: `0 0 12px ${group.accent}`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <VelocityMarquee
        items={[
          "React 19",
          "Next.js 16",
          "TypeScript",
          "GSAP ScrollTrigger",
          "Motion Physics",
          "WebGL Shaders",
          "Spatial Web Audio",
          "Supabase",
        ]}
        accentColor="#25d366"
        reverse
        velocityRef={velocityRef}
      />
    </>
  );
}
