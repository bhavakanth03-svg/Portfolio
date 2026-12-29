"use client";

import { useEffect, useRef } from "react";

export type ShaderMood = "editor" | "creator" | "dev" | "contact" | "matrix" | "sunset";

interface PaletteRGB {
  c1: [number, number, number];
  c2: [number, number, number];
  c3: [number, number, number];
  speed: number;
}

const PALETTES: Record<ShaderMood, PaletteRGB> = {
  editor: {
    c1: [1.0, 0.18, 0.35],
    c2: [0.46, 0.16, 0.66],
    c3: [0.18, 0.34, 0.85],
    speed: 0.22,
  },
  creator: {
    c1: [1.0, 0.64, 0.36],
    c2: [1.0, 0.26, 0.48],
    c3: [0.58, 0.24, 0.56],
    speed: 0.26,
  },
  dev: {
    c1: [0.22, 0.74, 0.98],
    c2: [0.55, 0.42, 0.98],
    c3: [1.0, 0.28, 0.55],
    speed: 0.24,
  },
  contact: {
    c1: [0.14, 0.83, 0.42],
    c2: [0.22, 0.74, 0.98],
    c3: [1.0, 0.18, 0.38],
    speed: 0.2,
  },
  matrix: {
    c1: [0.06, 0.96, 0.48],
    c2: [0.08, 0.62, 0.42],
    c3: [0.04, 0.26, 0.34],
    speed: 0.34,
  },
  sunset: {
    c1: [1.0, 0.38, 0.24],
    c2: [0.96, 0.18, 0.56],
    c3: [0.36, 0.22, 0.78],
    speed: 0.25,
  },
};

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Domain-warped FBM liquid caustic aurora + cursor luminescence + anti-banding dither.
const FRAG_SRC = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_vel;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_intensity;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv - 0.5;
  p.x *= u_res.x / max(1.0, u_res.y);

  vec2 m = (u_mouse - 0.5);
  m.x *= u_res.x / max(1.0, u_res.y);

  float t = u_time;
  float speedWarp = clamp(u_vel * 0.14, 0.0, 0.45);

  vec2 q = vec2(
    fbm(p * 1.45 + vec2(0.0, t * 0.18) - m * 0.3),
    fbm(p * 1.45 + vec2(5.2, 1.3 - t * 0.15) + m * 0.25)
  );

  vec2 r = vec2(
    fbm(p * 1.9 + 2.2 * q + vec2(1.7 + speedWarp, 9.2 + t * 0.11)),
    fbm(p * 1.9 + 2.2 * q + vec2(8.3, 2.8 - t * 0.13))
  );

  float f = fbm(p * 1.35 + 1.85 * r);

  // Sharp caustic silk veins along domain-warp ridges
  float caustic = pow(clamp(1.0 - abs(r.x - r.y) * 2.1, 0.0, 1.0), 4.2);

  vec3 base = vec3(0.018, 0.02, 0.036);
  vec3 col = mix(base, u_c1 * 0.34, smoothstep(0.18, 0.85, f));
  col = mix(col, u_c2 * 0.36, smoothstep(0.25, 0.92, length(q) * 0.72));
  col += u_c3 * caustic * (0.28 + speedWarp * 0.35);

  // Soft mouse-tracked luminous aurora pool
  float md = length(p - m);
  col += mix(u_c1, u_c3, 0.5) * exp(-md * md * 4.4) * 0.24;

  // Center calm vignette so foreground typography always reads razor-sharp
  float vig = smoothstep(1.25, 0.15, length(p * vec2(0.85, 1.05)));
  col *= (0.45 + vig * 0.78) * u_intensity;

  // Anti-banding dither
  col += (hash(gl_FragCoord.xy + t) - 0.5) * 0.008;

  gl_FragColor = vec4(col, 1.0);
}
`;

interface WebGLAuroraProps {
  mood: ShaderMood;
  intensity?: number;
  reducedMotion?: boolean;
  velocityRef?: React.RefObject<number>;
  className?: string;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Pure raw WebGL domain-warped caustic aurora shader (zero Three.js bundle cost).
 * Morphs seamlessly across moods, cursor movement, and scroll velocity.
 */
export function WebGLAurora({
  mood,
  intensity = 1,
  reducedMotion = false,
  velocityRef,
  className = "",
}: WebGLAuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef<ShaderMood>(mood);
  const intensityRef = useRef(intensity);
  const reducedRef = useRef(reducedMotion);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }

    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uVel = gl.getUniformLocation(prog, "u_vel");
    const uC1 = gl.getUniformLocation(prog, "u_c1");
    const uC2 = gl.getUniformLocation(prog, "u_c2");
    const uC3 = gl.getUniformLocation(prog, "u_c3");
    const uIntensity = gl.getUniformLocation(prog, "u_intensity");

    const resize = () => {
      // Half-res shader looks silky organic & guarantees 60 FPS everywhere
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.55;
      const w = Math.max(160, Math.round(window.innerWidth * scale));
      const h = Math.max(120, Math.round(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.tx = e.clientX / Math.max(1, window.innerWidth);
      mouse.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let hidden = document.hidden;
    const onVis = () => {
      hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    const initP = PALETTES[moodRef.current];
    const c1: [number, number, number] = [...initP.c1];
    const c2: [number, number, number] = [...initP.c2];
    const c3: [number, number, number] = [...initP.c3];
    let curSpeed = initP.speed;
    let clock = 0;
    let smoothVel = 0;
    let lastNow = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (!hidden) {
        const targetP = PALETTES[moodRef.current];
        const k = 1 - Math.exp(-dt * 2.8);
        for (let i = 0; i < 3; i++) {
          c1[i] += (targetP.c1[i] - c1[i]) * k;
          c2[i] += (targetP.c2[i] - c2[i]) * k;
          c3[i] += (targetP.c3[i] - c3[i]) * k;
        }
        curSpeed += (targetP.speed - curSpeed) * k;

        const targetVel = Math.abs(velocityRef?.current ?? 0);
        smoothVel += (targetVel - smoothVel) * (1 - Math.exp(-dt * 6));

        if (!reducedRef.current) {
          clock += dt * (curSpeed + Math.min(0.9, smoothVel * 0.015));
        }

        const mk = 1 - Math.exp(-dt * 4.5);
        mouse.x += (mouse.tx - mouse.x) * mk;
        mouse.y += (mouse.ty - mouse.y) * mk;

        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, clock);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.uniform1f(uVel, smoothVel);
        gl.uniform3f(uC1, c1[0], c1[1], c1[2]);
        gl.uniform3f(uC2, c2[0], c2[1], c2[2]);
        gl.uniform3f(uC3, c3[0], c3[1], c3[2]);
        gl.uniform1f(uIntensity, intensityRef.current);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [velocityRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
