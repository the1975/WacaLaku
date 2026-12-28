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
  // Kiri: abu gelap (#18181B) -> Tengah: slate-ungu -> Kanan: ungu elektrik (#7C3AED)
  let r: number;
  let g: number;
  let b: number;

  if (u < 0.35) {
    const k = u / 0.35;
    r = Math.round(lerp(24, 72, k));
    g = Math.round(lerp(24, 62, k));
    b = Math.round(lerp(27, 118, k));
  } else {
    const k = (u - 0.35) / 0.65;
    r = Math.round(lerp(72, 132, k));
    g = Math.round(lerp(62, 74, k));
    b = Math.round(lerp(118, 240, k));
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function ParametricWave({
  className = "",
  lineCount = 38,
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
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    let startTime = performance.now();
    let lastDraw = 0;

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

      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.00035;

      if (isFinePointer) {
        const targetStrength = pointer.active ? 1 : 0;
        pointer.strength += (targetStrength - pointer.strength) * 0.08;
        pointer.x += (pointer.targetX - pointer.x) * 0.1;
        pointer.y += (pointer.targetY - pointer.y) * 0.1;
      }

      ctx.clearRect(0, 0, width, height);

      // Pendaran ungu super halus di titik lipatan tengah
      const glowX = width * 0.56;
      const glowY = height * 0.48;
      const glowRadius = Math.max(width * 0.78, 110);
      const radial = ctx.createRadialGradient(
        glowX,
        glowY,
        0,
        glowX,
        glowY,
        glowRadius
      );
      radial.addColorStop(0, "rgba(124, 58, 237, 0.10)");
      radial.addColorStop(0.55, "rgba(124, 58, 237, 0.03)");
      radial.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      const steps = 48;
      const bleed = 20;
      const totalH = height + bleed * 2;
      const centerX = width * 0.52;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = width < 200 ? 0.7 : 0.82;

      for (let i = 0; i < lineCount; i++) {
        const u = lineCount === 1 ? 0.5 : i / (lineCount - 1);
        const centeredU = u - 0.5;
        const alpha = 0.34 + 0.38 * Math.sin(u * Math.PI);

        ctx.strokeStyle = getStrandColor(u, alpha);
        ctx.beginPath();

        for (let s = 0; s <= steps; s++) {
          const frac = s / steps;
          const y = -bleed + frac * totalH;
          const v = y / height;

          // Lengkungan S-curve besar yang mengalir lega dari atas ke bawah
          const spine =
            Math.sin(v * Math.PI * 1.95 - 0.35 + t * 0.8) * (width * 0.17) +
            Math.cos(v * Math.PI * 1.05 + t * 0.4) * (width * 0.06);

          // Lipatan moiré organik di area tengah & bawah
          const pinchMid = Math.exp(-Math.pow((v - 0.48) / 0.24, 2));
          const pinchLow = Math.exp(-Math.pow((v - 0.78) / 0.2, 2));

          // Lebar pita dibuat lebih penuh agar mengisi ruang kanan dengan lega
          const spread =
            width *
            0.9 *
            (0.84 +
              0.16 * Math.sin(v * Math.PI * 2.1 + 0.5 + t * 0.35) -
              0.24 * pinchMid * Math.sin(u * Math.PI));

          const fold =
            Math.sin(u * Math.PI * 1.45 - 0.4 + v * 2.2 + t * 0.6) *
              (width * 0.16) *
              pinchMid +
            Math.cos(u * Math.PI * 1.2 + v * 2.4 - t * 0.45) *
              (width * 0.085) *
              pinchLow;

          const ripple =
            Math.sin(v * Math.PI * 2.8 + u * 2.1 + t * 0.85) * (width * 0.06);

          let x = centerX + spine + centeredU * spread + fold + ripple;

          if (isFinePointer && pointer.strength > 0.005) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const radius = Math.max(width * 0.75, 130);
            const influence = Math.exp(-distSq / (radius * radius));
            x += (dx >= 0 ? 1 : -1) * influence * 12 * pointer.strength;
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
      // Batasi ke ~30fps agar main thread tetap ringan (bebas INP lag)
      if (now - lastDraw >= 32) {
        lastDraw = now;
        drawFrame(now);
      }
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

      const maxDpr = isFinePointer ? 2 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      lastDraw = performance.now();
      drawFrame(lastDraw);

      if (!prefersReducedMotion && rafId === null) {
        startTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new ResizeObserver(syncSize);
    observer.observe(container);
    syncSize();

    const handlePointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      const rect = container.getBoundingClientRect();
      pointer.targetX = e.clientX - rect.left;
      pointer.targetY = e.clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    if (isFinePointer) {
      container.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });
      container.addEventListener("pointerleave", handlePointerLeave, {
        passive: true,
      });
    }

    return () => {
      observer.disconnect();
      if (isFinePointer) {
        container.removeEventListener("pointermove", handlePointerMove);
        container.removeEventListener("pointerleave", handlePointerLeave);
      }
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
