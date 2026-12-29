"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Sparkles } from "lucide-react";
import { portfolioSfx, type AudioMood } from "@/lib/sfx";
import type { ShaderMood } from "@/components/WebGLAurora";

export type HeroModeId = "editor" | "creator" | "dev";
export type ChapterId = "hero" | "video-editing" | "web-developer" | "contact";

interface ExperienceContextValue {
  heroMode: HeroModeId;
  setHeroMode: (mode: HeroModeId) => void;
  shaderOverride: ShaderMood | null;
  setShaderOverride: (mood: ShaderMood | null) => void;
  activeShaderMood: ShaderMood;
  activeChapter: ChapterId;
  setActiveChapter: (id: ChapterId) => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  toggleReducedMotion: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  toast: (message: string, accent?: string) => void;
  partyTrigger: number;
  triggerParty: () => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error("useExperience must be used inside ExperienceProvider");
  }
  return ctx;
}

interface ToastState {
  id: number;
  message: string;
  accent: string;
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [heroMode, setHeroModeState] = useState<HeroModeId>("editor");
  const [shaderOverride, setShaderOverrideState] = useState<ShaderMood | null>(null);
  const [activeChapter, setActiveChapter] = useState<ChapterId>("hero");
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [paletteOpen, setPaletteOpenState] = useState(false);
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const [partyTrigger, setPartyTrigger] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = (val: boolean) => {
      setReducedMotionState(val);
      document.documentElement.dataset.reducedMotion = String(val);
    };
    apply(mq.matches);
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setReducedMotion = useCallback((val: boolean) => {
    setReducedMotionState(val);
    document.documentElement.dataset.reducedMotion = String(val);
    portfolioSfx.playToggleSwitch(!val);
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotionState((prev) => {
      const next = !prev;
      document.documentElement.dataset.reducedMotion = String(next);
      portfolioSfx.playToggleSwitch(!next);
      return next;
    });
  }, []);

  const setHeroMode = useCallback((mode: HeroModeId) => {
    setHeroModeState(mode);
  }, []);

  const setShaderOverride = useCallback((mood: ShaderMood | null) => {
    setShaderOverrideState(mood);
  }, []);

  const setPaletteOpen = useCallback((open: boolean) => {
    setPaletteOpenState(open);
    if (open) portfolioSfx.playPaletteOpen();
    else portfolioSfx.playModal(false);
  }, []);

  const activeShaderMood: ShaderMood = useMemo(() => {
    if (shaderOverride) return shaderOverride;
    if (activeChapter === "web-developer") return "dev";
    if (activeChapter === "contact") return "contact";
    if (activeChapter === "video-editing") return "editor";
    return heroMode;
  }, [shaderOverride, activeChapter, heroMode]);

  // Keep ambient audio drone chord harmoniously synced to visual mood!
  useEffect(() => {
    const map: Record<ShaderMood, AudioMood> = {
      editor: "editor",
      creator: "creator",
      dev: "dev",
      contact: "contact",
      matrix: "matrix",
      sunset: "creator",
    };
    portfolioSfx.setMood(map[activeShaderMood]);
  }, [activeShaderMood]);

  const toast = useCallback((message: string, accent = "#ff2e55") => {
    const id = Date.now();
    setToastState({ id, message, accent });
    window.setTimeout(() => {
      setToastState((prev) => (prev?.id === id ? null : prev));
    }, 2400);
  }, []);

  const triggerParty = useCallback(() => {
    setPartyTrigger((n) => n + 1);
    portfolioSfx.playCelebrationBurst();
  }, []);

  const value = useMemo(
    () => ({
      heroMode,
      setHeroMode,
      shaderOverride,
      setShaderOverride,
      activeShaderMood,
      activeChapter,
      setActiveChapter,
      reducedMotion,
      setReducedMotion,
      toggleReducedMotion,
      paletteOpen,
      setPaletteOpen,
      toast,
      partyTrigger,
      triggerParty,
    }),
    [
      heroMode,
      setHeroMode,
      shaderOverride,
      setShaderOverride,
      activeShaderMood,
      activeChapter,
      reducedMotion,
      setReducedMotion,
      toggleReducedMotion,
      paletteOpen,
      setPaletteOpen,
      toast,
      partyTrigger,
      triggerParty,
    ]
  );

  return (
    <ExperienceContext.Provider value={value}>
      {children}

      {/* Floating cinema toast notification */}
      <div className="pointer-events-none fixed top-6 left-1/2 z-[160] -translate-x-1/2">
        <AnimatePresence>
          {toastState && (
            <motion.div
              key={toastState.id}
              initial={{ opacity: 0, y: -14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-[#0b0c15]/88 px-4 py-2 font-mono text-[10.5px] tracking-[0.14em] text-white uppercase shadow-[0_18px_42px_rgba(0,0,0,0.65)] backdrop-blur-xl"
            >
              {toastState.accent === "#25d366" ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" style={{ color: toastState.accent }} />
              )}
              <span>{toastState.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ExperienceContext.Provider>
  );
}
