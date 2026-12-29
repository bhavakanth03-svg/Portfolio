"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Code2,
  Copy,
  Film,
  Mail,
  MessageCircle,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  Waves,
  ZapOff,
} from "lucide-react";
import { INSTAGRAM_PROFILE_URL } from "@/data/reels";
import { portfolioSfx } from "@/lib/sfx";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import { useExperience, type HeroModeId } from "@/components/PortfolioExperience";
import type { ShaderMood } from "@/components/WebGLAurora";

interface PaletteCommand {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: typeof Sparkles;
  accent: string;
  run: () => void;
}

interface CommandPaletteProps {
  onReplayIntro: () => void;
  onEnsureCardOpen: () => void;
  onFoldCard: () => void;
}

export function CommandPalette({
  onReplayIntro,
  onEnsureCardOpen,
  onFoldCard,
}: CommandPaletteProps) {
  const {
    paletteOpen,
    setPaletteOpen,
    setHeroMode,
    setShaderOverride,
    reducedMotion,
    toggleReducedMotion,
    toast,
    triggerParty,
  } = useExperience();
  const { scrollTo } = useSmoothScroll();

  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [paletteOpen]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const go = (selector: string, label: string) => () => {
      onEnsureCardOpen();
      setPaletteOpen(false);
      window.setTimeout(() => scrollTo(selector), 120);
      toast(`Jumping to ${label}`, "#59c2ff");
    };

    const pickMode = (mode: HeroModeId, idx: number, title: string) => () => {
      onEnsureCardOpen();
      setHeroMode(mode);
      setShaderOverride(null);
      portfolioSfx.playModeSwitch(idx);
      setPaletteOpen(false);
      window.setTimeout(() => scrollTo("#hero"), 100);
      toast(`Mode: ${title}`, idx === 0 ? "#ff2e55" : idx === 1 ? "#ffad75" : "#59c2ff");
    };

    const pickShader = (mood: ShaderMood | null, idx: number, label: string, hex: string) => () => {
      setShaderOverride(mood);
      portfolioSfx.playPresetPing(idx);
      setPaletteOpen(false);
      toast(`Shader: ${label}`, hex);
    };

    return [
      { id: "nav-hero", group: "Navigate", label: "Identity / Battle Card", hint: "1", icon: Sparkles, accent: "#ff2e55", run: go("#hero", "Identity") },
      { id: "nav-reels", group: "Navigate", label: "Video Editing Reel Deck", hint: "2", icon: Film, accent: "#ffad75", run: go("#video-editing", "Reel Deck") },
      { id: "nav-web", group: "Navigate", label: "Web Developer Code Lab", hint: "3", icon: Code2, accent: "#59c2ff", run: go("#web-developer", "Code Lab") },
      { id: "nav-contact", group: "Navigate", label: "Contact & QR Stamps", hint: "4", icon: Mail, accent: "#25d366", run: go("#contact", "Contact") },

      { id: "mode-editor", group: "Hero Mode", label: "Switch to Video Editor", icon: Film, accent: "#ff2e55", run: pickMode("editor", 0, "Video Editor") },
      { id: "mode-creator", group: "Hero Mode", label: "Switch to Content Creator", icon: Sparkles, accent: "#ffad75", run: pickMode("creator", 1, "Content Creator") },
      { id: "mode-dev", group: "Hero Mode", label: "Switch to Web Developer Trainee", icon: Code2, accent: "#59c2ff", run: pickMode("dev", 2, "Web Dev Trainee") },

      { id: "sh-auto", group: "Shader Mood", label: "Auto Chapter Aurora", icon: Palette, accent: "#f8fafc", run: pickShader(null, 0, "Auto Aurora", "#f8fafc") },
      { id: "sh-matrix", group: "Shader Mood", label: "Matrix Emerald Pulse", icon: Palette, accent: "#10b981", run: pickShader("matrix", 2, "Matrix", "#10b981") },
      { id: "sh-sunset", group: "Shader Mood", label: "Sunset Vapor Drift", icon: Palette, accent: "#fb7185", run: pickShader("sunset", 4, "Sunset", "#fb7185") },

      {
        id: "sfx-toggle",
        group: "Controls",
        label: "Toggle Sound Effects",
        hint: "M",
        icon: Volume2,
        accent: "#59c2ff",
        run: () => {
          const muted = portfolioSfx.toggleMute();
          setPaletteOpen(false);
          toast(muted ? "Sound muted" : "Sound enabled", muted ? "#94a3b8" : "#59c2ff");
        },
      },
      {
        id: "ambient-toggle",
        group: "Controls",
        label: "Toggle Ambient Cinema Drone",
        hint: "A",
        icon: Waves,
        accent: "#a78bfa",
        run: () => {
          const on = portfolioSfx.toggleAmbient();
          setPaletteOpen(false);
          toast(on ? "Ambient drone active" : "Ambient drone paused", "#a78bfa");
        },
      },
      {
        id: "motion-toggle",
        group: "Controls",
        label: reducedMotion ? "Enable Full Animations" : "Enable Reduced Motion",
        icon: ZapOff,
        accent: "#facc15",
        run: () => {
          toggleReducedMotion();
          setPaletteOpen(false);
          toast(reducedMotion ? "Full motion restored" : "Reduced motion on", "#facc15");
        },
      },
      {
        id: "party",
        group: "Controls",
        label: "Trigger Confetti Spark Burst",
        icon: Sparkles,
        accent: "#ff2e55",
        run: () => {
          setPaletteOpen(false);
          triggerParty();
          toast("Spark burst fired!", "#ff2e55");
        },
      },
      {
        id: "fold-card",
        group: "Controls",
        label: "Fold Back to Battle Card",
        icon: RotateCcw,
        accent: "#cbd5e1",
        run: () => {
          setPaletteOpen(false);
          onFoldCard();
        },
      },
      {
        id: "replay",
        group: "Controls",
        label: "Replay ASCII Envelope Intro",
        hint: "R",
        icon: RotateCcw,
        accent: "#ff2e55",
        run: () => {
          setPaletteOpen(false);
          onReplayIntro();
        },
      },

      {
        id: "copy-email",
        group: "Quick Actions",
        label: "Copy Email (bhavakanth1047@gmail.com)",
        icon: Copy,
        accent: "#59c2ff",
        run: () => {
          void navigator.clipboard?.writeText("bhavakanth1047@gmail.com");
          portfolioSfx.playCopyTick();
          setPaletteOpen(false);
          toast("Email copied!", "#25d366");
        },
      },
      {
        id: "copy-phone",
        group: "Quick Actions",
        label: "Copy Mobile (+91 6380650379)",
        icon: Copy,
        accent: "#25d366",
        run: () => {
          void navigator.clipboard?.writeText("+91 6380650379");
          portfolioSfx.playCopyTick();
          setPaletteOpen(false);
          toast("Mobile copied!", "#25d366");
        },
      },
      {
        id: "open-ig",
        group: "Quick Actions",
        label: "Open @know_bhavan.21 on Instagram",
        icon: ArrowUpRight,
        accent: "#ff2e55",
        run: () => {
          window.open(INSTAGRAM_PROFILE_URL, "_blank", "noopener,noreferrer");
          setPaletteOpen(false);
        },
      },
      {
        id: "open-wa",
        group: "Quick Actions",
        label: "Open WhatsApp Chat",
        icon: MessageCircle,
        accent: "#25d366",
        run: () => {
          window.open(
            `https://wa.me/916380650379?text=${encodeURIComponent(
              "Hi Bhavan! I just explored your portfolio and would love to connect."
            )}`,
            "_blank",
            "noopener,noreferrer"
          );
          setPaletteOpen(false);
        },
      },
    ];
  }, [
    onEnsureCardOpen,
    onFoldCard,
    onReplayIntro,
    reducedMotion,
    scrollTo,
    setHeroMode,
    setPaletteOpen,
    setShaderOverride,
    toast,
    toggleReducedMotion,
    triggerParty,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!paletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPaletteOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
        portfolioSfx.playHover(760);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
        portfolioSfx.playHover(660);
      } else if (e.key === "Enter" && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, filtered, selectedIdx, setPaletteOpen]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {paletteOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setPaletteOpen(false)}
          className="fixed inset-0 z-[150] flex items-start justify-center bg-[#03040a]/78 px-4 pt-[12vh] backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-[#0a0c16]/95 shadow-[0_40px_110px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4">
              <Search className="h-4 w-4 shrink-0 text-white/45" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to chapter, switch shader, toggle audio..."
                className="w-full bg-transparent text-sm text-white placeholder-white/35 outline-none"
              />
              <kbd className="rounded-md border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-white/45">
                ESC
              </kbd>
            </div>

            <div className="max-h-[54vh] overflow-y-auto p-2.5">
              {filtered.length === 0 ? (
                <p className="py-10 text-center font-mono text-xs text-white/45">
                  No matching commands for &ldquo;{query}&rdquo;
                </p>
              ) : (
                filtered.map((cmd, idx) => {
                  const Icon = cmd.icon;
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={cmd.run}
                      className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-white/[0.1] text-white"
                          : "text-white/75 hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"
                          style={{ color: cmd.accent }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-[13px] font-medium">
                            {cmd.label}
                          </span>
                          <span className="block font-mono text-[9.5px] tracking-[0.14em] text-white/40 uppercase">
                            {cmd.group}
                          </span>
                        </span>
                      </span>
                      {cmd.hint && (
                        <kbd className="rounded-md border border-white/12 bg-black/40 px-2 py-0.5 font-mono text-[9.5px] text-white/50">
                          {cmd.hint}
                        </kbd>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
