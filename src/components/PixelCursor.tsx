"use client";

import { useEffect, useRef } from "react";
import { portfolioSfx } from "@/lib/sfx";

interface TrailPixel {
  el: HTMLSpanElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const PIXEL_COLORS = ["#ff2e55", "#ff8fa3", "#59c2ff", "#ffd0d8"];

/**
 * Custom crisp pixel-art cursor with fading pixel trail, magnetic halo ring,
 * and stereo-panned click spark bursts on desktop fine-pointer devices.
 */
export function PixelCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const trailContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isFinePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    if (!isFinePointer) return;

    const cursorEl = cursorRef.current;
    const auraEl = auraRef.current;
    const trailRoot = trailContainerRef.current;
    if (!cursorEl || !auraEl || !trailRoot) return;

    document.documentElement.classList.add("has-pixel-cursor");

    let mouseX = -100;
    let mouseY = -100;
    let renderX = -100;
    let renderY = -100;
    let auraX = -100;
    let auraY = -100;
    let visible = false;
    let pressed = false;
    let hoveringInteractive = false;
    let lastSpawnX = -100;
    let lastSpawnY = -100;
    let colorIdx = 0;

    const pixels: TrailPixel[] = [];
    const maxPixels = 28;

    const spawnPixel = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number
    ) => {
      if (document.documentElement.dataset.reducedMotion === "true") return;
      if (pixels.length >= maxPixels) {
        const old = pixels.shift();
        old?.el.remove();
      }

      const el = document.createElement("span");
      const color = PIXEL_COLORS[colorIdx % PIXEL_COLORS.length];
      colorIdx += 1;

      el.style.position = "fixed";
      el.style.left = "0";
      el.style.top = "0";
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.backgroundColor = color;
      el.style.boxShadow = `0 0 8px ${color}`;
      el.style.pointerEvents = "none";
      el.style.willChange = "transform, opacity";
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      trailRoot.appendChild(el);
      pixels.push({ el, x, y, vx, vy, life: maxLife, maxLife });
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      renderX = mouseX;
      renderY = mouseY;
      // Snap arrow tip instantly to OS hotspot so clicks NEVER visually miss what you point at
      cursorEl.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) scale(${pressed ? 0.88 : 1})`;

      if (!visible) {
        auraX = mouseX;
        auraY = mouseY;
        visible = true;
        cursorEl.style.opacity = "1";
        auraEl.style.opacity = "1";
      }

      const target = e.target instanceof Element ? e.target : null;
      hoveringInteractive = Boolean(
        target?.closest('button, a, [role="button"], input, textarea, [data-cursor="glow"]')
      );

      const dist = Math.hypot(mouseX - lastSpawnX, mouseY - lastSpawnY);
      if (dist > 15) {
        lastSpawnX = mouseX;
        lastSpawnY = mouseY;
        spawnPixel(
          mouseX + 6 + (Math.random() - 0.5) * 6,
          mouseY + 8 + (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 0.65,
          -0.38 - Math.random() * 0.6,
          Math.random() > 0.45 ? 4 : 6,
          0.52
        );
      }
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pressed = true;
      portfolioSfx.unlock();
      const pan = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      portfolioSfx.playCursorClickSpark(pan * 0.65);

      if (document.documentElement.dataset.reducedMotion !== "true") {
        const ring = document.createElement("span");
        ring.style.position = "fixed";
        ring.style.left = `${e.clientX}px`;
        ring.style.top = `${e.clientY}px`;
        ring.style.width = "10px";
        ring.style.height = "10px";
        ring.style.borderRadius = "9999px";
        ring.style.border = "1.5px solid #ff2e55";
        ring.style.boxShadow = "0 0 14px rgba(255,46,85,0.85)";
        ring.style.pointerEvents = "none";
        ring.style.transform = "translate(-50%, -50%) scale(0.5)";
        ring.style.opacity = "0.95";
        ring.style.transition =
          "transform 0.46s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.46s ease-out";
        trailRoot.appendChild(ring);
        requestAnimationFrame(() => {
          ring.style.transform = "translate(-50%, -50%) scale(4.5)";
          ring.style.opacity = "0";
        });
        window.setTimeout(() => ring.remove(), 490);
      }

      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.25;
        const speed = 1.8 + Math.random() * 1.6;
        spawnPixel(
          e.clientX,
          e.clientY,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          4,
          0.48
        );
      }
    };

    const handleUp = () => {
      pressed = false;
    };

    const handleLeave = () => {
      visible = false;
      cursorEl.style.opacity = "0";
      auraEl.style.opacity = "0";
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    window.addEventListener("blur", handleLeave);
    document.addEventListener("mouseleave", handleLeave);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      auraX += (mouseX - auraX) * 0.2;
      auraY += (mouseY - auraY) * 0.2;

      cursorEl.style.transform = `translate3d(${Math.round(renderX)}px, ${Math.round(renderY)}px, 0) scale(${pressed ? 0.88 : 1})`;

      const auraScale = pressed ? 0.72 : hoveringInteractive ? 1.55 : 1;
      auraEl.style.transform = `translate3d(${Math.round(auraX)}px, ${Math.round(auraY)}px, 0) translate(-50%, -50%) scale(${auraScale})`;
      auraEl.style.borderColor = hoveringInteractive
        ? "rgba(89, 194, 255, 0.7)"
        : "rgba(255, 46, 85, 0.35)";

      for (let i = pixels.length - 1; i >= 0; i--) {
        const p = pixels[i];
        p.life -= dt;
        if (p.life <= 0) {
          p.el.remove();
          pixels.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        const t = p.life / p.maxLife;
        p.el.style.opacity = (t * 0.88).toFixed(3);
        p.el.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0) scale(${(0.35 + t * 0.65).toFixed(2)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove("has-pixel-cursor");
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("blur", handleLeave);
      document.removeEventListener("mouseleave", handleLeave);
      for (const p of pixels) p.el.remove();
      pixels.length = 0;
    };
  }, []);

  return (
    <>
      <div
        ref={trailContainerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9997] overflow-hidden"
      />
      {/* Trailing magnetic ring */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9998] h-8 w-8 rounded-full border border-rose-500/35 opacity-0 transition-[opacity,border-color] duration-200 will-change-transform"
        style={{
          boxShadow: "0 0 18px rgba(255,46,85,0.22)",
        }}
      />
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] origin-top-left opacity-0 transition-opacity duration-150 will-change-transform"
        style={{
          filter:
            "drop-shadow(0 0 6px rgba(255, 46, 85, 0.58)) drop-shadow(0 2px 3px rgba(0, 0, 0, 0.78))",
        }}
      >
        <svg
          width="22"
          height="30"
          viewBox="0 0 11 15"
          shapeRendering="crispEdges"
          xmlns="http://www.w3.org/2000/svg"
        >
          {[
            "B          ",
            "BB         ",
            "BWB        ",
            "BWWB       ",
            "BWRWB      ",
            "BWRRWB     ",
            "BWRPRWB    ",
            "BWWWWWBB   ",
            "BWWWWWWWWB ",
            "BWWWWBBBBBB",
            "BWWBWB     ",
            "BWB BWB    ",
            "BB  BWB    ",
            "B    BWB   ",
            "      BB   ",
          ].flatMap((row, y) =>
            row.split("").map((cell, x) => {
              if (cell === " ") return null;
              const fill =
                cell === "B"
                  ? "#05060b"
                  : cell === "W"
                    ? "#f8fafc"
                    : cell === "R"
                      ? "#ff2e55"
                      : "#ff9eb0";
              return (
                <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
              );
            })
          )}
        </svg>
      </div>
    </>
  );
}
