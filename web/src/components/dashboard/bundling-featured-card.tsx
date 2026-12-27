"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, Copy, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import type { BundlingSummary, QuietWindow } from "@/core";
import {
  calculatePromoPrice,
  formatRupiah,
  generatePromoCopy,
} from "@/core";
import { copyTextToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

interface BundlingFeaturedCardProps {
  bundling: BundlingSummary;
  quietWindow: QuietWindow | null;
  animateIntro: boolean;
  onOpenBundlingTab?: () => void;
}

export function BundlingFeaturedCard({
  bundling,
  quietWindow,
  animateIntro,
  onOpenBundlingTab,
}: BundlingFeaturedCardProps) {
  const topMba = bundling.strengthen[0] ?? null;
  const topRescue = bundling.rescue[0] ?? null;

  const [discount, setDiscount] = useState(
    topMba?.defaultDiscountPct ?? topRescue?.defaultDiscountPct ?? 15
  );
  const [copied, setCopied] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDiscount(
      topMba?.defaultDiscountPct ?? topRescue?.defaultDiscountPct ?? 15
    );
  }, [topMba?.defaultDiscountPct, topRescue?.defaultDiscountPct]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!infoOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
        setInfoOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [infoOpen]);

  const itemA = topMba?.antecedent ?? topRescue?.anchorItem ?? "";
  const itemB = topMba?.consequent ?? topRescue?.slowItem ?? "";
  const normalPrice = topMba?.normalPrice ?? topRescue?.normalPrice ?? 0;

  if (!itemA || !itemB) {
    return (
      <section className="bento-card p-4 md:bento-card-dark lg:p-6">
        <h2 className="text-sm font-semibold text-[#181C24] md:text-slate-50 lg:text-base">
          Top Bundling
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 md:text-slate-300">
          Belum ditemukan pasangan menu yang kuat pada periode ini.
        </p>
      </section>
    );
  }

  const promoPrice = calculatePromoPrice(normalPrice, discount);
  const sliderProgress = ((discount - 5) / (25 - 5)) * 100;

  const handleCopy = async () => {
    const text = generatePromoCopy({
      itemA,
      itemB,
      normalPrice,
      discountPct: discount,
      quietWindowLabel: quietWindow?.label ?? null,
    });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      toast.success("Teks promo berhasil disalin");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Gagal menyalin otomatis. Coba salin dari tab Bundling.");
    }
  };

  return (
    <>
      {/* Mobile < 768px: Kartu Kaca Putih Ringkas */}
      <motion.section
        initial={animateIntro ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.26,
          delay: animateIntro ? 0.14 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="bento-card p-4 md:hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#181C24]">Top Bundling</h2>
          {onOpenBundlingTab && (
            <button
              type="button"
              onClick={onOpenBundlingTab}
              aria-label="Buka tab Bundling"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-graphite"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mt-2 text-sm font-bold text-[#181C24]">
          {itemA} + {itemB}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {topMba ? (
            <>
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                Lift {topMba.lift.toFixed(2)}x
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                {Math.round(topMba.confidence * 100)}%
              </span>
            </>
          ) : (
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              Penyelamat
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-end justify-between gap-3 border-t border-slate-200/70 pt-3">
          <div>
            <p className="text-[11px] text-slate-400 line-through tabular-nums">
              {formatRupiah(normalPrice)}
            </p>
            <p className="text-base font-bold tracking-tight text-brand tabular-nums">
              {formatRupiah(promoPrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition duration-150",
              copied
                ? "bg-delta-posBright shadow-delta-pos"
                : "bg-brand hover:bg-brand-hover"
            )}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin Promo</span>
              </>
            )}
          </button>
        </div>
      </motion.section>

      {/* Tablet & Desktop >= 768px: Kartu Graphite Gelap + Slider */}
      <motion.section
        initial={animateIntro ? { opacity: 0, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.28,
          delay: animateIntro ? 0.1 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="bento-card-dark hidden h-full flex-col justify-between p-4 md:flex lg:p-6"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-50 lg:text-base">
              Rekomendasi Bundling
            </h2>
            <div ref={infoRef} className="relative">
              <button
                type="button"
                onClick={() => setInfoOpen((v) => !v)}
                onMouseEnter={() => setInfoOpen(true)}
                onMouseLeave={() => setInfoOpen(false)}
                aria-label="Penjelasan metrik bundling"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {infoOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full z-30 mt-1.5 w-60 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-600 shadow-bento-dark backdrop-blur-md"
                  >
                    {topMba ? (
                      <>
                        <p className="font-semibold text-[#181C24]">
                          Arti Angka Bundling
                        </p>
                        <p className="mt-1">
                          <strong className="text-[#181C24]">
                            Lift {topMba.lift.toFixed(2)}x:
                          </strong>{" "}
                          peluang keduanya dibeli bareng lebih tinggi dibanding acak.
                        </p>
                        <p className="mt-1">
                          <strong className="text-[#181C24]">
                            {Math.round(topMba.confidence * 100)}%:
                          </strong>{" "}
                          pembeli {topMba.antecedent} ikut membeli{" "}
                          {topMba.consequent}.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-[#181C24]">
                          Bundling Penyelamat
                        </p>
                        <p className="mt-1">
                          Pasangan otomatis antara menu ramai dan menu lambat untuk
                          mendorong perputaran stok.
                        </p>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-base font-semibold leading-snug text-white">
              {itemA} + {itemB}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {topMba ? (
                <>
                  <span className="rounded-full bg-brand-soft/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                    Lift {topMba.lift.toFixed(2)}x
                  </span>
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-graphite tabular-nums">
                    {Math.round(topMba.confidence * 100)}%
                  </span>
                </>
              ) : (
                <span className="rounded-full bg-brand-soft/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  Penyelamat
                </span>
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="featured-discount" className="font-medium text-slate-300">
                Diskon
              </label>
              <span className="font-semibold text-white tabular-nums">
                {discount}%
              </span>
            </div>
            <input
              id="featured-discount"
              type="range"
              min={5}
              max={25}
              step={1}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="wacalaku-slider mt-3 w-full"
              style={{
                background: `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${sliderProgress}%, rgba(255,255,255,0.16) ${sliderProgress}%, rgba(255,255,255,0.16) 100%)`,
              }}
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>5%</span>
              <span>15%</span>
              <span>25%</span>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm text-slate-400 line-through tabular-nums">
            {formatRupiah(normalPrice)}
          </p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-brand-light tabular-nums">
            {formatRupiah(promoPrice)}
          </p>

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition duration-150",
              copied
                ? "bg-delta-posBright shadow-delta-pos"
                : "bg-brand hover:bg-brand-hover"
            )}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Salin Promo</span>
              </>
            )}
          </button>
        </div>
      </motion.section>
    </>
  );
}
