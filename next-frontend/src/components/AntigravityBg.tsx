"use client";

import { useEffect, useMemo, useRef } from "react";

type ThemeMode = "dark" | "light";

type Props = {
  mode: ThemeMode;
  paletteOverride?: string[];
  variant?: "particles" | "dots";
  dotsOptions?: {
    size?: number;
    spacing?: number;
    showLines?: boolean;
  };
};

export function AntigravityBg({ mode, paletteOverride, variant = "particles", dotsOptions }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const cursorRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, hasCursor: false });

  const palette = useMemo(() => {
    if (Array.isArray(paletteOverride) && paletteOverride.length > 0) {
      return paletteOverride;
    }
    if (mode === "dark") {
      return ["#7C3AED", "#22D3EE", "#F472B6", "#60A5FA", "#A78BFA", "#34D399"];
    }
    return ["#2563EB", "#7C3AED", "#EC4899", "#60A5FA", "#A78BFA", "#22C55E"];
  }, [mode, paletteOverride]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduceMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let parentRect: DOMRect | null = null;
    let ro: ResizeObserver | null = null;

    const particleCount = window.innerWidth < 640 ? 90 : 170;
    const particles = new Array(particleCount).fill(0).map((_, i) => {
      const seed = (i + 1) * 99991;
      const rx = Math.sin(seed) * 10000;
      const ry = Math.sin(seed * 1.7) * 10000;
      const rs = Math.sin(seed * 2.3) * 10000;
      const x = (rx - Math.floor(rx)) * 1;
      const y = (ry - Math.floor(ry)) * 1;
      const sizeBase = (rs - Math.floor(rs)) * 1.6 + 0.6;
      const cIdx = Math.floor(((rs - Math.floor(rs)) * 997) % palette.length);
      return { x, y, r: sizeBase, c: palette[cIdx] ?? palette[0], phase: (i % 17) * 0.4, depth: 0.15 + ((x + y) % 1) * 0.85 };
    });

    const dotsSize = Math.max(1, Math.min(8, dotsOptions?.size ?? 3));
    const dotsSpacing = Math.max(18, Math.min(90, dotsOptions?.spacing ?? 35));
    const dotsShowLines = dotsOptions?.showLines ?? true;
    const radialLines = new Array(window.innerWidth < 640 ? 110 : 200).fill(0).map((_, i) => {
      const angle = (i / 200) * Math.PI * 2 + Math.sin(i * 9.17) * 0.02;
      const r1 = 40 + (Math.sin(i * 3.1) + 1) * 10;
      const r2 = r1 + 12 + (Math.cos(i * 2.7) + 1) * 4;
      return { angle, r1, r2 };
    });

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const parent = canvas.parentElement;
      parentRect = parent?.getBoundingClientRect() ?? null;
      w = Math.max(1, Math.floor(parentRect?.width ?? window.innerWidth));
      h = Math.max(window.innerHeight, Math.floor(parentRect?.height ?? window.innerHeight));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      // Map pointer to canvas-local coordinates so parallax remains correct
      // even when canvas/container exceeds viewport height.
      const rx = parentRect?.left ?? 0;
      const ry = parentRect?.top ?? 0;
      cursorRef.current.tx = e.clientX - rx;
      cursorRef.current.ty = e.clientY - ry;
      cursorRef.current.hasCursor = true;
    };

    resize();
    window.addEventListener("resize", resize);
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => resize());
      if (canvas.parentElement) ro.observe(canvas.parentElement);
    }
    window.addEventListener("pointermove", onMove, { passive: true });

    const tick = (t: number) => {
      // Smooth cursor.
      const c = cursorRef.current;
      const ease = 0.08;
      c.x = c.hasCursor ? c.x + (c.tx - c.x) * ease : w * 0.5;
      c.y = c.hasCursor ? c.y + (c.ty - c.y) * ease : h * 0.25;

      // Clear: transparent canvas so body background still shows.
      ctx.clearRect(0, 0, w, h);

      const nx = (c.x / Math.max(1, w)) - 0.5; // -0.5..0.5
      const ny = (c.y / Math.max(1, h)) - 0.5;
      const maxShift = 28;

      if (variant === "dots") {
        const gridHalfX = 30;
        const gridHalfZ = 30;
        const centerX = w * 0.5;
        const centerY = h * 0.6;
        const camShiftX = nx * 90;
        const camShiftY = ny * 40;
        const color = palette[0] ?? "#ff8820";

        for (let gx = -gridHalfX; gx <= gridHalfX; gx++) {
          for (let gz = -gridHalfZ; gz <= gridHalfZ; gz++) {
            const x = centerX + gx * dotsSpacing + camShiftX * 0.45;
            const z = centerY + gz * dotsSpacing * 0.72 + camShiftY * 0.25;
            const yWave = Math.sin(gz * 0.18 + gx * 0.12 + t * 0.002) * 5;
            const y = z + yWave;
            const edgeFade = 1 - Math.min(1, Math.abs(x - centerX) / (w * 0.68) + Math.abs(y - centerY) / (h * 0.76));
            const alpha = Math.max(0.06, 0.18 + edgeFade * 0.55);
            ctx.beginPath();
            ctx.fillStyle = color;
            ctx.globalAlpha = alpha;
            ctx.arc(x, y, dotsSize * (0.8 + edgeFade * 0.3), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (dotsShowLines) {
          const rot = t * 0.00075;
          ctx.strokeStyle = palette[1] ?? color;
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.75;
          for (let i = 0; i < radialLines.length; i++) {
            const seg = radialLines[i];
            const a = seg.angle + rot;
            const x1 = centerX + Math.cos(a) * seg.r1;
            const y1 = centerY - 65 + Math.sin(a) * seg.r1;
            const x2 = centerX + Math.cos(a) * seg.r2;
            const y2 = centerY - 65 + Math.sin(a) * seg.r2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      } else {
        // Legacy particle mode.
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const baseX = p.x * w;
          const baseY = p.y * h;
          const drift = Math.sin(t * 0.001 + p.phase) * 4;
          const shiftX = nx * maxShift * p.depth + drift * 0.15;
          const shiftY = ny * maxShift * p.depth - drift * 0.08;
          const x = baseX + shiftX;
          const y = baseY + shiftY;
          const edgeFade = 1 - Math.min(1, Math.abs(x - w / 2) / (w * 0.65) + Math.abs(y - h / 2) / (h * 0.65));
          const alpha = (0.28 + p.depth * 0.45) * Math.max(0, edgeFade);
          ctx.beginPath();
          ctx.fillStyle = p.c;
          ctx.globalAlpha = alpha;
          ctx.arc(x, y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      if (ro) ro.disconnect();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [mode, palette, variant, dotsOptions?.size, dotsOptions?.spacing, dotsOptions?.showLines]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 -z-10"
      aria-hidden
    />
  );
}

