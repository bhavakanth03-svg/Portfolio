"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  buildEnvelopeTargets,
  buildRoseTargets,
  GRID_COLS,
  GRID_ROWS,
  type AsciiCellTarget,
} from "@/lib/asciiScenes";

interface Particle {
  e: AsciiCellTarget;
  r: AsciiCellTarget;
  angle: number;
  radius: number;
  speed: number;
  seed: number;
  orbitColor: [number, number, number];
}

interface AmbientFieldParticle {
  nx: number;
  ny: number;
  depth: number;
  phase: number;
  speed: number;
  vx: number;
  vy: number;
  char: string;
  color: string;
  bucket: 0 | 1 | 2;
}

interface AsciiAnimaticCanvasProps {
  /** Shared mutable ref holding progress in [0..1] (avoids React re-renders during scroll). */
  progressRef: RefObject<number>;
  /** Incremented whenever user taps the opening canvas to fire a radial ember shockwave. */
  pulseTriggerRef?: RefObject<number>;
  /** Respect prefers-reduced-motion. */
  reducedMotion?: boolean;
  /** Optional className for container sizing. */
  className?: string;
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 4);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hashSeed(i: number, mult: number): number {
  const s = Math.sin(i * mult) * 43758.5453123;
  return s - Math.floor(s);
}

function createPairedParticles(): Particle[] {
  const env = buildEnvelopeTargets(GRID_COLS, GRID_ROWS);
  const rose = buildRoseTargets(GRID_COLS, GRID_ROWS);
  const count = Math.max(env.length, rose.length);

  const roseOrdered = [...rose].sort(
    (a, b) =>
      hashSeed(a.col * 12.9898 + a.row * 78.233, 1) -
      hashSeed(b.col * 12.9898 + b.row * 78.233, 1)
  );
  const envOrdered = [...env].sort(
    (a, b) =>
      hashSeed(a.col * 39.3468 + a.row * 11.135, 1) -
      hashSeed(b.col * 39.3468 + b.row * 11.135, 1)
  );

  const cx = GRID_COLS / 2;
  const cy = GRID_ROWS / 2;
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const e = envOrdered[i % envOrdered.length];
    const r = roseOrdered[i % roseOrdered.length];
    const seed = hashSeed(i, 91.7);
    const baseAngle = Math.atan2((e.row - cy) * 1.8, e.col - cx);
    const radius = 6 + seed * 30;
    const warmPick: [number, number, number] =
      seed > 0.66
        ? [255, 202, 134]
        : seed > 0.33
          ? [255, 86, 118]
          : [255, 146, 148];

    particles.push({
      e,
      r,
      angle: baseAngle,
      radius,
      speed: 1.3 + seed * 2.1,
      seed,
      orbitColor: warmPick,
    });
  }
  return particles;
}

function createViewportField(count: number): AmbientFieldParticle[][] {
  const palette = ["#ff587a", "#ffaec6", "#bad4f4", "#e2e8f4", "#cea0d6"];
  const chars = [".", "·", ":", "+", "*", "°", "-"];
  const buckets: AmbientFieldParticle[][] = [[], [], []];

  for (let i = 0; i < count; i++) {
    const nx = hashSeed(i + 1, 17.31);
    const ny = hashSeed(i + 1, 41.77);
    const depth = 0.25 + hashSeed(i + 1, 63.13) * 0.75;
    const bucket: 0 | 1 | 2 = depth < 0.5 ? 0 : depth < 0.78 ? 1 : 2;
    const color = palette[Math.floor(hashSeed(i + 1, 29.9) * palette.length)];
    const char = chars[Math.floor(hashSeed(i + 1, 53.7) * chars.length)];

    buckets[bucket].push({
      nx,
      ny,
      depth,
      phase: hashSeed(i + 1, 71.1) * Math.PI * 2,
      speed: 0.6 + hashSeed(i + 1, 83.3) * 1.45,
      vx: (hashSeed(i + 1, 13.7) - 0.5) * 0.006 * depth,
      vy: (-0.004 - hashSeed(i + 1, 37.9) * 0.011) * depth,
      char,
      color,
      bucket,
    });
  }
  return buckets;
}

export function AsciiAnimaticCanvas({
  progressRef,
  pulseTriggerRef,
  reducedMotion = false,
  className = "",
}: AsciiAnimaticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[] | null>(null);
  const fieldBucketsRef = useRef<AmbientFieldParticle[][] | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const pointerRef = useRef({
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    rawX: -9999,
    rawY: -9999,
    active: false,
  });
  const drawNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    drawNowRef.current?.();
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    if (!particlesRef.current) {
      particlesRef.current = createPairedParticles();
    }
    const particles = particlesRef.current;

    let cachedW = 0;
    let cachedH = 0;
    let totalField = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      cachedW = rect.width;
      cachedH = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(cachedW * dpr);
      canvas.height = Math.round(cachedH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(
        115,
        Math.min(290, Math.round((cachedW * cachedH) / 4000))
      );
      if (!fieldBucketsRef.current || Math.abs(totalField - targetCount) > 35) {
        fieldBucketsRef.current = createViewportField(targetCount);
        totalField = targetCount;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
      pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
      pointerRef.current.rawX = e.clientX;
      pointerRef.current.rawY = e.clientY;
      pointerRef.current.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    let smoothP = Math.max(0, Math.min(1, progressRef.current ?? 0));
    let rafId = 0;
    let lastTimestamp = performance.now();
    let clock = 0;
    let lastPulseSeen = pulseTriggerRef?.current ?? 0;
    let shockwaveRadius = 0;
    let shockwaveAlpha = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      clock += dt;

      const width = cachedW;
      const height = cachedH;
      if (width <= 0 || height <= 0) {
        if (!reducedMotionRef.current) rafId = requestAnimationFrame(renderFrame);
        return;
      }

      // Detect tap/click ember pulse shockwave
      const curPulse = pulseTriggerRef?.current ?? 0;
      if (curPulse !== lastPulseSeen) {
        lastPulseSeen = curPulse;
        shockwaveRadius = 8;
        shockwaveAlpha = 1;
      }
      if (shockwaveAlpha > 0.01) {
        shockwaveRadius += dt * Math.max(width, height) * 0.85;
        shockwaveAlpha = Math.max(0, shockwaveAlpha - dt * 1.45);
      }

      const targetP = Math.max(0, Math.min(1, progressRef.current ?? 0));
      if (reducedMotionRef.current || Math.abs(targetP - smoothP) < 0.0015) {
        smoothP = targetP;
      } else {
        const k = 1 - Math.exp(-dt * 14);
        smoothP = lerp(smoothP, targetP, k);
      }
      const p = smoothP;

      pointerRef.current.x = lerp(pointerRef.current.x, pointerRef.current.tx, 0.08);
      pointerRef.current.y = lerp(pointerRef.current.y, pointerRef.current.ty, 0.08);

      ctx.globalAlpha = 1;
      ctx.fillStyle = "#06070c";
      ctx.fillRect(0, 0, width, height);

      const isPortrait = height > width * 1.1;
      const padX = isPortrait ? Math.max(8, width * 0.02) : Math.max(14, width * 0.035);
      const padY = isPortrait ? Math.max(24, height * 0.08) : Math.max(16, height * 0.045);
      const availW = width - padX * 2;
      const availH = height - padY * 2;

      const glyphRatio = 0.58;
      const cellW = Math.min(availW / GRID_COLS, (availH / GRID_ROWS) * glyphRatio);
      const cellH = cellW / glyphRatio;
      const stageW = cellW * GRID_COLS;
      const stageH = cellH * GRID_ROWS;
      const originX = (width - stageW) / 2 + pointerRef.current.x * 12;
      const originY = (height - stageH) / 2 + pointerRef.current.y * 8;
      const centerX = originX + stageW / 2;
      const centerY = originY + stageH * 0.46;

      const toVortex = p <= 0.16 ? 0 : easeInOutCubic((p - 0.16) / 0.3);
      const fromVortex = p <= 0.46 ? 0 : easeOutQuart((p - 0.46) / 0.32);
      const burstStrength =
        p > 0.16 && p < 0.76 ? Math.sin(((p - 0.16) / 0.6) * Math.PI) : 0;
      const roseStrength = Math.max(0, Math.min(1, (p - 0.52) / 0.24));

      // Wide dusk nebula radial washes
      const wingLeft = ctx.createRadialGradient(
        width * 0.15,
        height * 0.38,
        0,
        width * 0.15,
        height * 0.38,
        Math.max(width, height) * 0.46
      );
      wingLeft.addColorStop(0, "rgba(74, 34, 68, 0.26)");
      wingLeft.addColorStop(1, "rgba(6, 7, 12, 0)");
      ctx.fillStyle = wingLeft;
      ctx.fillRect(0, 0, width, height);

      const wingRight = ctx.createRadialGradient(
        width * 0.85,
        height * 0.62,
        0,
        width * 0.85,
        height * 0.62,
        Math.max(width, height) * 0.46
      );
      wingRight.addColorStop(0, "rgba(38, 62, 108, 0.24)");
      wingRight.addColorStop(1, "rgba(6, 7, 12, 0)");
      ctx.fillStyle = wingRight;
      ctx.fillRect(0, 0, width, height);

      const centerHalo = ctx.createRadialGradient(
        centerX,
        centerY - stageH * 0.08 * roseStrength,
        stageW * 0.04,
        centerX,
        centerY,
        Math.max(stageW, stageH) * 0.56
      );
      if (burstStrength > 0.18) {
        centerHalo.addColorStop(0, `rgba(255, 112, 88, ${(0.22 * burstStrength).toFixed(3)})`);
        centerHalo.addColorStop(0.45, `rgba(182, 42, 82, ${(0.14 * burstStrength).toFixed(3)})`);
        centerHalo.addColorStop(1, "rgba(6, 7, 12, 0)");
      } else {
        centerHalo.addColorStop(0, `rgba(255, 46, 85, ${(0.12 + roseStrength * 0.1).toFixed(3)})`);
        centerHalo.addColorStop(0.48, "rgba(88, 32, 68, 0.08)");
        centerHalo.addColorStop(1, "rgba(6, 7, 12, 0)");
      }
      ctx.fillStyle = centerHalo;
      ctx.fillRect(0, 0, width, height);

      // Subtle glowing pulse ring when user clicks envelope
      if (shockwaveAlpha > 0.02) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, shockwaveRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 46, 85, ${(shockwaveAlpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 1. Ambient full-viewport ASCII particles
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const baseFieldFont = Math.max(9, Math.min(14, Math.min(width, height) * 0.016));
      const tierSizes = [baseFieldFont * 0.8, baseFieldFont, baseFieldFont * 1.25];
      const buckets = fieldBucketsRef.current ?? [];

      for (let bIdx = 0; bIdx < buckets.length; bIdx++) {
        const list = buckets[bIdx];
        ctx.font = `500 ${tierSizes[bIdx].toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
        for (let i = 0; i < list.length; i++) {
          const fp = list[i];
          const driftX = reducedMotionRef.current ? 0 : fp.vx * clock;
          const driftY = reducedMotionRef.current ? 0 : fp.vy * clock;
          const scrollShiftY = p * 0.16 * fp.depth;

          const wx = (((fp.nx + driftX) % 1) + 1) % 1;
          const wy = (((fp.ny + driftY - scrollShiftY) % 1) + 1) % 1;
          const px = wx * width + pointerRef.current.x * 22 * fp.depth;
          const py = wy * height + pointerRef.current.y * 16 * fp.depth;

          const dCenter = Math.hypot(
            (px - centerX) / (stageW * 0.45),
            (py - centerY) / (stageH * 0.45)
          );
          const centerDim = dCenter < 0.88 ? 0.35 + (dCenter / 0.88) * 0.65 : 1;

          const twinkle = reducedMotionRef.current
            ? 0.55
            : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(clock * fp.speed + fp.phase));
          ctx.globalAlpha = twinkle * (0.28 + fp.depth * 0.45) * centerDim;
          ctx.fillStyle = fp.color;
          ctx.fillText(fp.char, px, py);
        }
      }

      // 2. Sweeping horizontal scanlines during Rose bloom
      if (roseStrength > 0.2) {
        ctx.globalAlpha = 1;
        const streakAlpha = roseStrength * 0.18;
        for (let i = 0; i < 6; i++) {
          const lineY =
            height *
            (0.16 + ((i * 0.13 + (reducedMotionRef.current ? 0 : clock * 0.024)) % 0.68));
          const grad = ctx.createLinearGradient(0, lineY, width, lineY);
          grad.addColorStop(0, "rgba(180, 210, 255, 0)");
          grad.addColorStop(0.28, `rgba(180, 210, 255, ${(streakAlpha * 0.6).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(255, 96, 130, ${(streakAlpha * 1.25).toFixed(3)})`);
          grad.addColorStop(0.72, `rgba(180, 210, 255, ${(streakAlpha * 0.6).toFixed(3)})`);
          grad.addColorStop(1, "rgba(180, 210, 255, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, lineY, width, 1);
        }
      }

      // 3. Interactive cursor repulsion radius for tactile Scrolltide ember physics
      const curX = pointerRef.current.rawX;
      const curY = pointerRef.current.rawY;
      const repelRadius = Math.max(68, Math.min(125, stageW * 0.15));
      const useRepel = pointerRef.current.active && !reducedMotionRef.current;

      const fontSize = Math.max(6.2, cellH * 0.94);
      ctx.font = `500 ${fontSize.toFixed(1)}px "JetBrains Mono", ui-monospace, Menlo, monospace`;

      const orbitUnit = Math.min(stageW, stageH) * 0.0185;
      const swirlSpinBase = reducedMotionRef.current ? 0 : clock * (0.28 + burstStrength * 0.42);

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const envX = originX + pt.e.col * cellW;
        const envY = originY + pt.e.row * cellH;
        const roseX = originX + pt.r.col * cellW;
        const roseY = originY + pt.r.row * cellH;

        let x: number;
        let y: number;
        let r: number;
        let g: number;
        let b: number;
        let alpha: number;
        let ch: string;

        if (toVortex === 0) {
          x = envX;
          y = envY;
          r = pt.e.r;
          g = pt.e.g;
          b = pt.e.b;
          alpha = pt.e.alpha;
          ch = pt.e.char;

          if (pt.e.group === "seal" && !reducedMotionRef.current) {
            const pulse = 0.85 + 0.15 * Math.sin(clock * 4.4);
            alpha = Math.min(1, alpha * pulse + 0.15);
          }
        } else if (p <= 0.46) {
          const theta = pt.angle + toVortex * 3.4 + swirlSpinBase * pt.speed;
          const radScale = 0.48 + Math.sin(pt.seed * Math.PI) * 0.85;
          const orbitPx = pt.radius * radScale * orbitUnit;
          const vortX = centerX + Math.cos(theta) * orbitPx * 1.15;
          const vortY = centerY + Math.sin(theta) * orbitPx * 0.94;

          x = lerp(envX, vortX, toVortex);
          y = lerp(envY, vortY, toVortex);
          r = Math.round(lerp(pt.e.r, pt.orbitColor[0], toVortex));
          g = Math.round(lerp(pt.e.g, pt.orbitColor[1], toVortex));
          b = Math.round(lerp(pt.e.b, pt.orbitColor[2], toVortex));
          alpha = lerp(pt.e.alpha, 0.82 + pt.seed * 0.18, toVortex);
          ch =
            toVortex > 0.42
              ? pt.seed > 0.65
                ? "*"
                : pt.seed > 0.3
                  ? ":"
                  : "."
              : pt.e.char;
        } else {
          const theta = pt.angle + 3.4 + swirlSpinBase * pt.speed;
          const radScale = 0.48 + Math.sin(pt.seed * Math.PI) * 0.85;
          const orbitPx = pt.radius * radScale * orbitUnit;
          const vortX = centerX + Math.cos(theta) * orbitPx * 1.15;
          const vortY = centerY + Math.sin(theta) * orbitPx * 0.94;

          const localSettle = easeOutQuart(
            Math.max(0, Math.min(1, (fromVortex - pt.seed * 0.14) / 0.86))
          );
          x = lerp(vortX, roseX, localSettle);
          y = lerp(vortY, roseY, localSettle);
          r = Math.round(lerp(pt.orbitColor[0], pt.r.r, localSettle));
          g = Math.round(lerp(pt.orbitColor[1], pt.r.g, localSettle));
          b = Math.round(lerp(pt.orbitColor[2], pt.r.b, localSettle));
          alpha = lerp(0.84, pt.r.alpha, localSettle);
          ch = localSettle > 0.5 ? pt.r.char : pt.seed > 0.5 ? "*" : "+";

          if (localSettle > 0.9 && !reducedMotionRef.current) {
            const wave = Math.sin(clock * 2.1 + pt.r.row * 0.28 + pt.r.col * 0.14);
            if (pt.r.group === "petal") {
              const boost = wave * 14;
              r = Math.max(0, Math.min(255, Math.round(r + boost)));
              g = Math.max(0, Math.min(255, Math.round(g + boost * 0.35)));
              b = Math.max(0, Math.min(255, Math.round(b + boost * 0.45)));
              y += Math.sin(clock * 1.35) * 1.4;
            } else {
              alpha = Math.min(1, Math.max(0.35, alpha + wave * 0.07));
              y += Math.sin(clock * 1.35) * 1.0;
            }
          }
        }

        // Tactile cursor ripple (gentle on text so "KNOW ME" always stays legible)
        if (useRepel) {
          const dx = x - curX;
          const dy = y - curY;
          const dist = Math.hypot(dx, dy);
          if (dist < repelRadius && dist > 1) {
            const force = (1 - dist / repelRadius) * (pt.e.group === "text" && toVortex === 0 ? 4 : 18);
            x += (dx / dist) * force;
            y += (dy / dist) * force;
            r = Math.min(255, Math.round(r + (1 - dist / repelRadius) * 40));
            b = Math.min(255, Math.round(b + (1 - dist / repelRadius) * 35));
          }
        }

        // Radial shockwave push when clicking the canvas
        if (shockwaveAlpha > 0.02) {
          const dx = x - centerX;
          const dy = y - centerY;
          const d = Math.hypot(dx, dy);
          const ringDelta = Math.abs(d - shockwaveRadius);
          if (ringDelta < 42 && d > 1) {
            const k = (1 - ringDelta / 42) * shockwaveAlpha * 14;
            x += (dx / d) * k;
            y += (dy / d) * k;
            r = Math.min(255, Math.round(r + 60 * shockwaveAlpha));
          }
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillText(ch, x, y);

        if (toVortex === 0 && (pt.e.group === "seal" || pt.e.group === "text")) {
          ctx.globalAlpha = alpha * 0.42;
          ctx.fillText(ch, x + 0.55, y - 0.55);
        }
      }

      ctx.globalAlpha = 1;

      if (!reducedMotionRef.current) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    drawNowRef.current = () => {
      renderFrame(performance.now());
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      drawNowRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [progressRef, pulseTriggerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive scroll-driven ASCII envelope morphing into a glowing 3D rose"
      className={`block h-full w-full ${className}`}
    />
  );
}
