"use client";

import { useEffect, useRef } from "react";

interface ParametricWaveProps {
  className?: string;
  lineCount?: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getStrandColor(u: number, density: number): string {
  // Kiri (~30%): abu gelap tajam (#1A1B20) -> Tengah: ungu-slate -> Kanan: ungu elektrik (#7C3AED)
  let r: number;
  let g: number;
  let b: number;

  if (u < 0.28) {
    const k = u / 0.28;
    r = Math.round(lerp(24, 58, k));
    g = Math.round(lerp(25, 50, k));
    b = Math.round(lerp(30, 88, k));
  } else if (u < 0.56) {
    const k = (u - 0.28) / 0.28;
    r = Math.round(lerp(58, 118, k));
    g = Math.round(lerp(50, 62, k));
    b = Math.round(lerp(88, 224, k));
  } else {
    const k = (u - 0.56) / 0.44;
    r = Math.round(lerp(118, 138, k));
    g = Math.round(lerp(62, 86, k));
    b = Math.round(lerp(224, 242, k));
  }

  // Sedikit lebih tegas saat garis merapat di area lipatan (optical moiré)
  const alpha = Math.min(0.88, 0.52 + density * 0.28);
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

    const drawFrame = (now: number) => {
      if (width < 2 || height < 2) return;

      // Aliran vertikal pelan (atas-bawah), tidak berputar
      const flow = prefersReducedMotion ? 0 : (now - startTime) * 0.00022;
      const breathe = prefersReducedMotion ? 0 : Math.sin(flow * 1.4) * 0.018;

      ctx.clearRect(0, 0, width, height);

      // Pendaran ungu sangat tipis di lipatan tengah
      const glowX = width * 0.62;
      const glowY = height * (0.48 + Math.sin(flow) * 0.03);
      const glowR = Math.max(width * 0.62, 80);
      const radial = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
      radial.addColorStop(0, "rgba(124, 58, 237, 0.08)");
      radial.addColorStop(0.55, "rgba(124, 58, 237, 0.02)");
      radial.addColorStop(1, "rgba(124, 58, 237, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      const steps = 60;
      const bleed = 18;
      const totalH = height + bleed * 2;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = width < 220 ? 0.72 : 0.85;

      for (let i = 0; i < lineCount; i++) {
        const u = lineCount === 1 ? 0.5 : i / (lineCount - 1);
        const edgeFade = Math.sin(Math.PI * u);

        // Kepadatan rata-rata untuk ketajaman warna garis
        const densityApprox = Math.sin(Math.PI * u) * 0.65;
        ctx.strokeStyle = getStrandColor(u, densityApprox);
        ctx.beginPath();

        for (let s = 0; s <= steps; s++) {
          const frac = s / steps;
          const y = -bleed + frac * totalH;
          const v = y / height;

          // 1. Batas kiri (abu gelap) & kanan (ungu) mengalir vertikal, utuh di dalam kolom
          const leftNorm =
            0.185 -
            0.085 * Math.sin(v * Math.PI * 2.35 - 0.15 - flow * 0.9) -
            0.045 * Math.cos(v * Math.PI * 1.15 - 1.55) +
            breathe;

          const rightNorm =
            0.885 +
            0.055 * Math.sin(v * Math.PI * 2.55 - 0.95 - flow * 0.85) -
            0.03 * Math.cos(v * Math.PI * 1.25 - 0.4) -
            breathe * 0.6;

          // 2. Lipatan 3D paralel (monotone warp -> garis merapat & meregang, TIDAK saling silang)
          const ridge1Center =
            0.52 + 0.25 * Math.sin(v * Math.PI * 2.05 - 0.85 - flow * 1.1);
          const d1 = u - ridge1Center;
          const warp1 = -0.56 * d1 * Math.exp(-(d1 * d1) / (2 * 0.175 * 0.175));

          const ridge2Center =
            0.46 - 0.22 * Math.cos(v * Math.PI * 1.65 + 0.4 - flow * 0.75);
          const d2 = u - ridge2Center;
          const warp2 = -0.26 * d2 * Math.exp(-(d2 * d2) / (2 * 0.22 * 0.22));

          // Alunan vertikal halus mengikuti lekuk permukaan
          const surfaceLift =
            0.022 * Math.sin(v * Math.PI * 3.1 - flow * 1.2 + u * 1.6) * edgeFade;

          const uWarped = Math.max(
            0,
            Math.min(1, u + (warp1 + warp2) * edgeFade + surfaceLift)
          );

          const x = width * (leftNorm + uWarped * (rightNorm - leftNorm));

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
      if (!document.hidden && now - lastDraw >= 34) {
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

      const dpr = Math.min(window.devicePixelRatio || 1, isFinePointer ? 2 : 1.75);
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

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [lineCount]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none relative h-full w-full overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
