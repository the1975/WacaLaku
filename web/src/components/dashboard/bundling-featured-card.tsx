"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, Copy, Eye } from "lucide-react";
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
  const [previewOpen, setPreviewOpen] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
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
    if (!previewOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (previewRef.current && !previewRef.current.contains(e.target as Node)) {
        setPreviewOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [previewOpen]);

  const itemA = topMba?.antecedent ?? topRescue?.anchorItem ?? "";
  const itemB = topMba?.consequent ?? topRescue?.slowItem ?? "";
  const normalPrice = topMba?.normalPrice ?? topRescue?.normalPrice ?? 0;

  if (!itemA || !itemB) {
    return (
      <section className="bento-card p-4 md:p-6">
        <h2 className="text-sm font-semibold text-[#181C24] md:text-base">
          Top Bundling
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Belum ditemukan pasangan menu yang kuat pada periode ini.
        </p>
      </section>
    );
  }

  const promoPrice = calculatePromoPrice(normalPrice, discount);
  const sliderProgress = ((discount - 5) / (25 - 5)) * 100;
  const promoText = generatePromoCopy({
    itemA,
    itemB,
    normalPrice,
    discountPct: discount,
    quietWindowLabel: quietWindow?.label ?? null,
  });

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(promoText);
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
    <motion.section
      initial={animateIntro ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: animateIntro ? 0.16 : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="bento-card p-4 md:p-6"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
        {/* Kiri: Label, Badge, & Nama Paket */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between gap-2 lg:justify-start">
            <h2 className="text-sm font-semibold text-[#181C24] md:text-base">
              Top Bundling
            </h2>

            {/* Mobile: panah ke tab Bundling; Tablet/Desktop: badge sejajar */}
            <div className="flex items-center gap-1.5">
              <div className="hidden items-center gap-1.5 md:flex">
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

              {onOpenBundlingTab && (
                <button
                  type="button"
                  onClick={onOpenBundlingTab}
                  aria-label="Buka tab Bundling"
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-graphite md:hidden"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-2 text-sm font-bold text-[#181C24] md:text-lg">
            {itemA} + {itemB}
          </p>

          {/* Badge mobile di bawah nama paket */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 md:hidden">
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
        </div>

        {/* Tengah: Slider Diskon (Tampil di Tablet & Desktop) */}
        <div className="hidden md:block lg:col-span-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="featured-discount" className="font-medium text-slate-500">
              Diskon
            </label>
            <span className="font-semibold text-[#181C24] tabular-nums">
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
            className="wacalaku-slider mt-2.5 w-full"
            style={{
              background: `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${sliderProgress}%, #E2E8F0 ${sliderProgress}%, #E2E8F0 100%)`,
            }}
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span>5%</span>
            <span>15%</span>
            <span>25%</span>
          </div>
        </div>

        {/* Kanan: Harga & Aksi */}
        <div className="flex items-end justify-between gap-3 border-t border-slate-200/70 pt-3 md:items-center md:pt-4 lg:col-span-4 lg:flex-col lg:items-end lg:gap-2.5 lg:border-t-0 lg:pt-0">
          <div className="flex flex-col md:flex-row md:items-baseline md:gap-2.5">
            <p className="text-xs text-slate-400 line-through tabular-nums md:text-sm">
              {formatRupiah(normalPrice)}
            </p>
            <p className="text-base font-bold tracking-tight text-brand tabular-nums md:text-xl">
              {formatRupiah(promoPrice)}
            </p>
          </div>

          <div ref={previewRef} className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              aria-label="Pratinjau teks promo"
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-xl border transition md:inline-flex",
                previewOpen
                  ? "border-brand/40 bg-brand-soft text-brand"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-graphite"
              )}
            >
              <Eye className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition duration-150 md:text-sm",
                copied
                  ? "bg-delta-posBright shadow-delta-pos"
                  : "bg-brand hover:bg-brand-hover"
              )}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  <span>Salin Promo</span>
                </>
              )}
            </button>

            <AnimatePresence>
              {previewOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute bottom-full right-0 z-30 mb-2 w-72 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-700 shadow-bento-dark backdrop-blur-xl"
                >
                  <p className="mb-1 text-[11px] font-semibold text-slate-400">
                    Pratinjau Pesan WA / IG
                  </p>
                  <p>{promoText}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
