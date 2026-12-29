"use client";

import { useEffect, useRef } from "react";

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: "rect" | "circle" | "star";
}

const COLORS = ["#ff2e55", "#ffad75", "#59c2ff", "#25d366", "#a78bfa", "#ffffff"];

/** Global lightweight canvas celebration burst fired on form submit or terminal `party`. */
export function PartyBurst({ trigger }: { trigger: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const rafRef = useRef(0);

  useEffect(() => {
    if (trigger <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const origins = [
      { x: w * 0.25, y: h * 0.65 },
      { x: w * 0.5, y: h * 0.5 },
      { x: w * 0.75, y: h * 0.65 },
    ];

    origins.forEach((origin) => {
      for (let i = 0; i < 38; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 10;
        const shapes: BurstParticle["shape"][] = ["rect", "circle", "star"];
        particlesRef.current.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          size: 4 + Math.random() * 5.5,
          life: 1.5 + Math.random() * 0.9,
          maxLife: 2.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: shapes[i % shapes.length],
        });
      }
    });

    if (rafRef.current) return;

    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const arr = particlesRef.current;
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        p.life -= dt;
        if (p.life <= 0) {
          arr.splice(i, 1);
          continue;
        }
        p.vy += 12 * dt;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.8));
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "rect") {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        } else {
          ctx.fillRect(-p.size * 0.6, -1.5, p.size * 1.2, 3);
          ctx.fillRect(-1.5, -p.size * 0.6, 3, p.size * 1.2);
        }
        ctx.restore();
      }

      if (arr.length > 0) {
        rafRef.current = requestAnimationFrame(render);
      } else {
        rafRef.current = 0;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafRef.current = requestAnimationFrame(render);
  }, [trigger]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[170] h-full w-full"
    />
  );
}
