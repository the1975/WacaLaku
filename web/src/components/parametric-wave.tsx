"use client";

import { useEffect, useRef } from "react";

interface ParametricWaveProps {
  className?: string;
  lineCount?: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getStrandColor(u: number, alpha: number): string {
  // Charcoal (#18181B) -> Cool Slate (#4C446B) -> Electric Violet (#7C3AED)
  let r: number;
  let g: number;
  let b: number;

  if (u < 0.4) {
    const k = u / 0.4;
    r = Math.round(lerp(22, 68, k));
    g = Math.round(lerp(23, 58, k));
    b = Math.round(lerp(28, 108, k));
  } else {
    const k = (u - 0.4) / 0.6;
    r = Math.round(lerp(68, 128, k));
    g = Math.round(lerp(58, 72, k));
    b = Math.round(lerp(108, 238, k));
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function ParametricWave({
  className = "",
  lineCount = 52,
}: ParametricWaveProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let startTime = performance.now();

    const pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      active: false,
      strength: 0,
    };

    const drawFrame = (now: number) => {
      if (width < 2 || height < 2) return;

      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.00045;

      // Smooth pointer interpolation
      const targetStrength = pointer.active ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * 0.08;
      pointer.x += (pointer.targetX - pointer.x) * 0.1;
      pointer.y += (pointer.targetY - pointer.y) * 0.1;

      ctx.clearRect(0, 0, width, height);

      // Subtle violet optical glow at the sculpted center pinch
      const glowX = width * 0.54 + Math.sin(t * 0.9) * width * 0.03;
      const glowY = height * 0.47;
      const glowRadius = Math.max(width * 0.72, 110);
      const radial = ctx.createRadialGradient(
        glowX,
        glowY,
        0,
        glowX,
        glowY,
        glowRadius
      );
      radial.addColorStop(0, "rgba(124, 58, 237, 0.09)");
      radial.addColorStop(0.55, "rgba(124, 58, 237, 0.025)");
      radial.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      const steps = Math.max(64, Math.min(120, Math.round(height / 8)));
      const bleed = 24;
      const totalH = height + bleed * 2;
      const centerX = width * 0.52;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = width < 180 ? 0.75 : 0.85;

      for (let i = 0; i < lineCount; i++) {
        const u = lineCount === 1 ? 0.5 : i / (lineCount - 1);
        const centeredU = u - 0.5;
        const alpha = 0.38 + 0.36 * Math.sin(u * Math.PI);

        ctx.strokeStyle = getStrandColor(u, alpha);
        ctx.beginPath();

        for (let s = 0; s <= steps; s++) {
          const frac = s / steps;
          const y = -bleed + frac * totalH;
          const v = y / height;

          // Primary sculptural S-curve spine
          const spine =
            Math.sin(v * Math.PI * 2.15 - 0.55 + t * 0.85) * (width * 0.14) +
            Math.cos(v * Math.PI * 1.1 + t * 0.45) * (width * 0.07);

          // Moiré waist pinch near the center (v ~ 0.47) and secondary flow near v ~ 0.78
          const pinchMain = Math.exp(-Math.pow((v - 0.47) / 0.21, 2));
          const pinchLower = Math.exp(-Math.pow((v - 0.79) / 0.18, 2));

          // Ribbon width modulation creates organic 3D volume & fold
          const widthMod =
            0.76 +
            0.22 * Math.sin(v * Math.PI * 2.25 + 0.65 + t * 0.4) -
            0.3 * pinchMain * Math.sin(u * Math.PI);

          const fold =
            Math.sin(u * Math.PI * 1.55 - 0.45 + v * 2.35 + t * 0.65) *
              (width * 0.175) *
              pinchMain +
            Math.cos(u * Math.PI * 1.25 + v * 2.6 - t * 0.5) *
              (width * 0.09) *
              pinchLower;

          // Fine harmonic ripple across each strand
          const harmonic =
            Math.sin(v * Math.PI * 3.15 + u * 2.35 + t * 0.95) * (width * 0.075);

          let x =
            centerX +
            spine +
            centeredU * (width * 0.78) * widthMod +
            fold +
            harmonic;

          // Gentle interactive pointer warp
          if (pointer.strength > 0.005) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const radius = Math.max(width * 0.75, 130);
            const influence = Math.exp(-distSq / (radius * radius));
            x += (dx >= 0 ? 1 : -1) * influence * 14 * pointer.strength;
          }

          if (s === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      drawFrame(now);
      if (!prefersReducedMotion && width >= 2 && height >= 2) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;

      if (width < 2 || height < 2) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        return;
      }

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      drawFrame(performance.now());

      if (!prefersReducedMotion && rafId === null) {
        startTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new ResizeObserver(syncSize);
    observer.observe(container);
    syncSize();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.targetX = e.clientX - rect.left;
      pointer.targetY = e.clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      observer.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [lineCount]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
