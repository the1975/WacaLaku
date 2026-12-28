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
import { CardCrosshairs } from "./card-crosshairs";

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
      <section className="bento-card relative p-4 md:p-6">
        <CardCrosshairs />
        <h2 className="text-sm font-semibold tracking-[-0.015em] text-[#141519] md:text-base">
          Top Bundling
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#71717A]">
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
      className="bento-card relative p-4 md:p-6"
    >
      <CardCrosshairs />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
        {/* Kiri: Label, Badge, & Nama Paket */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between gap-2 lg:justify-start">
            <h2 className="text-sm font-semibold tracking-[-0.015em] text-[#141519] md:text-base">
              Top Bundling
            </h2>

            <div className="flex items-center gap-1.5">
              <div className="hidden items-center gap-1.5 md:flex">
                {topMba ? (
                  <>
                    <span className="rounded-[2px] border border-brand/45 bg-brand-soft px-2 py-0.5 font-mono-tech text-[11px] font-medium text-brand tabular-nums">
                      Lift {topMba.lift.toFixed(2)}x
                    </span>
                    <span className="rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-2 py-0.5 font-mono-tech text-[11px] font-medium text-[#52525B] tabular-nums">
                      {Math.round(topMba.confidence * 100)}%
                    </span>
                  </>
                ) : (
                  <span className="rounded-[2px] border border-brand/45 bg-brand-soft px-2 py-0.5 font-mono-tech text-[11px] font-medium text-brand">
                    Penyelamat
                  </span>
                )}
              </div>

              {onOpenBundlingTab && (
                <button
                  type="button"
                  onClick={onOpenBundlingTab}
                  aria-label="Buka tab Bundling"
                  className="rounded-[2px] p-1 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#141519] md:hidden"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 md:block">
            <p className="text-sm font-semibold tracking-[-0.015em] text-[#141519] md:text-lg md:font-bold">
              {itemA} + {itemB}
            </p>

            {/* Badge mobile sejajar / wrap rapi */}
            <div className="flex flex-wrap items-center gap-1.5 md:hidden">
              {topMba ? (
                <>
                  <span className="rounded-[2px] border border-brand/45 bg-brand-soft px-2 py-0.5 font-mono-tech text-[10.5px] font-medium text-brand tabular-nums">
                    Lift {topMba.lift.toFixed(2)}x
                  </span>
                  <span className="rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-2 py-0.5 font-mono-tech text-[10.5px] font-medium text-[#52525B] tabular-nums">
                    {Math.round(topMba.confidence * 100)}%
                  </span>
                </>
              ) : (
                <span className="rounded-[2px] border border-brand/45 bg-brand-soft px-2 py-0.5 font-mono-tech text-[10.5px] font-medium text-brand">
                  Penyelamat
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tengah: Slider Diskon (Tablet & Desktop) */}
        <div className="hidden md:block lg:col-span-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="featured-discount" className="font-medium text-[#71717A]">
              Diskon
            </label>
            <span className="font-mono-tech font-semibold text-[#141519] tabular-nums">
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
              background: `linear-gradient(to right, #7C3AED 0%, #7C3AED ${sliderProgress}%, #E4E4E7 ${sliderProgress}%, #E4E4E7 100%)`,
            }}
          />
          <div className="mt-1.5 flex items-center justify-between font-mono-tech text-[10.5px] text-[#A1A1AA] tabular-nums">
            <span>5%</span>
            <span>15%</span>
            <span>25%</span>
          </div>
        </div>

        {/* Kanan: Harga & Aksi */}
        <div className="flex items-end justify-between gap-3 border-t border-[#E4E4E7] pt-3 md:items-center md:pt-4 lg:col-span-4 lg:flex-col lg:items-end lg:gap-2.5 lg:border-t-0 lg:pt-0">
          <div className="flex flex-col md:flex-row md:items-baseline md:gap-2.5">
            <p className="font-mono-tech text-xs text-[#A1A1AA] line-through tabular-nums md:text-sm">
              {formatRupiah(normalPrice)}
            </p>
            <p className="font-mono-tech text-base font-bold tracking-tight text-brand tabular-nums md:text-xl">
              {formatRupiah(promoPrice)}
            </p>
          </div>

          <div ref={previewRef} className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              aria-label="Pratinjau teks promo"
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-[2px] border transition md:inline-flex",
                previewOpen
                  ? "border-brand/50 bg-brand-soft text-brand"
                  : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#141519]/30 hover:text-[#141519]"
              )}
            >
              <Eye className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-[2px] px-4 text-xs font-medium text-white transition duration-150 md:text-sm",
                copied
                  ? "bg-delta-posBright"
                  : "bg-[#141519] hover:bg-[#27272A]"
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
                  className="absolute bottom-full right-0 z-30 mb-2 w-72 rounded-[4px] border border-[#E4E4E7] bg-white p-3 text-xs leading-relaxed text-[#3F3F46] shadow-bento-dark"
                >
                  <p className="mb-1 font-mono-tech text-[10px] font-medium uppercase text-[#71717A]">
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
