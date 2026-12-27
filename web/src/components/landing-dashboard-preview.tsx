"use client";

import { ArrowUpRight } from "lucide-react";

const MINI_BARS = [
  { h: 28, quiet: false },
  { h: 52, quiet: false },
  { h: 86, quiet: false },
  { h: 74, quiet: false },
  { h: 60, quiet: false },
  { h: 80, quiet: false },
  { h: 42, quiet: true },
  { h: 32, quiet: true },
  { h: 30, quiet: true },
  { h: 44, quiet: true },
  { h: 72, quiet: false },
  { h: 92, quiet: false },
  { h: 64, quiet: false },
  { h: 46, quiet: false },
];

export function LandingDashboardPreview({
  onTryDemo,
}: {
  onTryDemo: () => void;
}) {
  return (
    <section aria-label="Pratinjau dashboard WacaLaku" className="mt-8 w-full sm:mt-10">
      <div className="bento-card overflow-hidden p-3 text-left sm:p-4 lg:p-5">
        {/* Mini Window Bar */}
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              <span className="h-2 w-2 rounded-full bg-slate-300" />
            </div>
            <span className="text-[11px] font-semibold text-slate-600">
              Pratinjau Dashboard
            </span>
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
              Okt 2026
            </span>
          </div>

          <button
            type="button"
            onClick={onTryDemo}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand transition hover:text-brand-hover"
          >
            <span>Buka Demo</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>

        {/* Mini 4 KPI */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <p className="text-[10px] text-slate-500">Total Omzet</p>
            <p className="mt-0.5 text-sm font-bold text-[#181C24] tabular-nums sm:text-base">
              Rp 68,1 Jt
            </p>
            <span className="delta-pill-pos mt-1">+10,0%</span>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <p className="text-[10px] text-slate-500">Total Struk</p>
            <p className="mt-0.5 text-sm font-bold text-[#181C24] tabular-nums sm:text-base">
              1.557
            </p>
            <span className="delta-pill-pos mt-1">+18,2%</span>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <p className="text-[10px] text-slate-500">Rata-rata</p>
            <p className="mt-0.5 text-sm font-bold text-[#181C24] tabular-nums sm:text-base">
              Rp 43.757
            </p>
            <span className="delta-pill-neg mt-1">-6,9%</span>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <p className="text-[10px] text-slate-500">Item/Struk</p>
            <p className="mt-0.5 text-sm font-bold text-[#181C24] tabular-nums sm:text-base">
              1,86
            </p>
            <span className="delta-pill-neg mt-1">-0,14</span>
          </div>
        </div>

        {/* Mini Chart + Mini Dark Bundling */}
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:col-span-7">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#181C24]">
                Pola Jam Ramai &amp; Sepi
              </span>
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                Sepi 14–17
              </span>
            </div>
            <div className="mt-3 flex h-24 items-end justify-between gap-1 rounded-lg bg-slate-50/70 px-2 pb-1.5 pt-2 sm:h-28">
              {MINI_BARS.map((bar, idx) => (
                <div
                  key={idx}
                  className="flex h-full flex-1 items-end justify-center"
                >
                  <span
                    style={{ height: `${bar.h}%` }}
                    className={
                      bar.quiet
                        ? "w-full max-w-[12px] rounded-t bg-brand-bar"
                        : "w-full max-w-[12px] rounded-t bg-graphite"
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-graphite p-3 text-slate-50 sm:col-span-5">
            <p className="text-[11px] font-semibold text-slate-300">
              Rekomendasi Bundling
            </p>
            <p className="mt-1.5 text-xs font-semibold text-white sm:text-sm">
              Toast Kaya + Matcha Latte
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                Lift 3.68x
              </span>
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-graphite">
                50%
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-[11px] text-slate-400 line-through tabular-nums">
                Rp 52.000
              </span>
              <span className="text-sm font-bold text-brand-light tabular-nums sm:text-base">
                Rp 44.200
              </span>
            </div>
            <div className="mt-2.5 rounded-lg bg-brand py-1.5 text-center text-[11px] font-semibold text-white">
              Salin Promo · Diskon 15%
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
