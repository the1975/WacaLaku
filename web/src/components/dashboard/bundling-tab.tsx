"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Eye, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import type { BundlingSummary, QuietWindow } from "@/core";
import {
  calculatePromoPrice,
  formatRupiah,
  generatePromoCopy,
} from "@/core";
import { copyTextToClipboard } from "@/lib/clipboard";
import { formatNumberId } from "@/lib/format";
import { cn } from "@/lib/utils";

type BundleMode = "strengthen" | "rescue";

interface UnifiedBundleItem {
  id: string;
  itemA: string;
  itemB: string;
  normalPrice: number;
  defaultDiscountPct: number;
  primaryBadge: string;
  secondaryBadge: string;
  subline: string;
  helpText: string;
}

interface BundlingTabProps {
  bundling: BundlingSummary;
  quietWindow: QuietWindow | null;
}

export function BundlingTab({ bundling, quietWindow }: BundlingTabProps) {
  const [mode, setMode] = useState<BundleMode>(
    bundling.strengthen.length > 0 ? "strengthen" : "rescue"
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [discount, setDiscount] = useState(15);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const items = useMemo<UnifiedBundleItem[]>(() => {
    if (mode === "strengthen") {
      return bundling.strengthen.slice(0, 6).map((b, idx) => ({
        id: `mba-${idx}-${b.antecedent}-${b.consequent}`,
        itemA: b.antecedent,
        itemB: b.consequent,
        normalPrice: b.normalPrice,
        defaultDiscountPct: b.defaultDiscountPct,
        primaryBadge: `Lift ${b.lift.toFixed(2)}x`,
        secondaryBadge: `${Math.round(b.confidence * 100)}%`,
        subline: `Lift ${b.lift.toFixed(2)}x · ${Math.round(b.confidence * 100)}%`,
        helpText: `Lift ${b.lift.toFixed(2)}x menandakan peluang beli bareng lebih tinggi dibanding acak, dengan ${Math.round(
          b.confidence * 100
        )}% pembeli ${b.antecedent} ikut membeli ${b.consequent} (${formatNumberId(
          b.pairCount
        )} struk).`,
      }));
    }

    return bundling.rescue.slice(0, 6).map((b, idx) => ({
      id: `rescue-${idx}-${b.anchorItem}-${b.slowItem}`,
      itemA: b.anchorItem,
      itemB: b.slowItem,
      normalPrice: b.normalPrice,
      defaultDiscountPct: b.defaultDiscountPct,
      primaryBadge: b.slowQuadrant,
      secondaryBadge: `${formatNumberId(b.slowQty)}x terjual`,
      subline: `${b.slowQuadrant} · ${formatNumberId(b.slowQty)} terjual`,
      helpText: `Menu ramai (${b.anchorItem}) dipasangkan dengan menu ${b.slowQuadrant.toLowerCase()} (${b.slowItem}) agar perputaran stok lebih cepat.`,
    }));
  }, [mode, bundling]);

  const safeIndex = selectedIndex < items.length ? selectedIndex : 0;
  const activeItem = items[safeIndex] ?? null;

  useEffect(() => {
    setSelectedIndex(0);
  }, [mode, bundling]);

  useEffect(() => {
    if (activeItem) {
      setDiscount(activeItem.defaultDiscountPct);
    }
    setPreviewOpen(false);
  }, [activeItem?.id, activeItem?.defaultDiscountPct]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!previewOpen && !infoOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (previewRef.current && !previewRef.current.contains(target)) {
        setPreviewOpen(false);
      }
      if (infoRef.current && !infoRef.current.contains(target)) {
        setInfoOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [previewOpen, infoOpen]);

  const handleCopyItem = async (
    item: UnifiedBundleItem,
    discountPct: number
  ) => {
    const text = generatePromoCopy({
      itemA: item.itemA,
      itemB: item.itemB,
      normalPrice: item.normalPrice,
      discountPct,
      quietWindowLabel: quietWindow?.label ?? null,
    });

    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(item.id);
      toast.success(`Promo ${item.itemA} + ${item.itemB} tersalin`);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedId(null), 2000);
    } else {
      toast.error("Gagal menyalin otomatis.");
    }
  };

  const quietChipLabel = quietWindow
    ? `Sepi ${quietWindow.label.replace(/:00/g, "").replace("-", "–")}`
    : null;

  const otherItems = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ idx }) => idx !== safeIndex);

  const sliderProgress = ((discount - 5) / (25 - 5)) * 100;

  return (
    <div className="space-y-3.5 md:space-y-4">
      {/* Bar Kontrol Ringkas */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-slate-200/80 bg-white/[0.86] p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMode("strengthen")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              mode === "strengthen"
                ? "bg-graphite text-white shadow-sm"
                : "text-slate-600 hover:text-[#181C24]"
            )}
          >
            Penguat
          </button>
          <button
            type="button"
            onClick={() => setMode("rescue")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              mode === "rescue"
                ? "bg-graphite text-white shadow-sm"
                : "text-slate-600 hover:text-[#181C24]"
            )}
          >
            Penyelamat
          </button>
        </div>

        {quietChipLabel && (
          <span className="rounded-full bg-brand-soft px-3 py-1.5 text-[11px] font-semibold text-brand tabular-nums sm:text-xs">
            {quietChipLabel}
          </span>
        )}
      </div>

      {!activeItem ? (
        <div className="bento-card p-6 text-center">
          <p className="text-sm font-semibold text-[#181C24]">
            {mode === "strengthen"
              ? "Belum ada pasangan MBA memenuhi ambang minimum"
              : "Tidak ada kandidat menu lambat pada periode ini"}
          </p>
          {mode === "strengthen" && bundling.rescue.length > 0 && (
            <button
              type="button"
              onClick={() => setMode("rescue")}
              className="mt-3 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Lihat Penyelamat
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-5">
          {/* Simulator Utama Gelap (#1 Terkuat / Terpilih) */}
          <section className="bento-card-dark flex flex-col justify-between p-4 lg:col-span-5 lg:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  {safeIndex === 0 ? "#1 Terkuat" : `#${safeIndex + 1} Terpilih`}
                </span>

                <div ref={infoRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setInfoOpen((v) => !v)}
                    aria-label="Penjelasan metrik"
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
                        {activeItem.helpText}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <h2 className="mt-3 text-base font-bold leading-snug text-white lg:text-lg">
                {activeItem.itemA} + {activeItem.itemB}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-brand/25 px-2.5 py-0.5 text-[11px] font-semibold text-brand-light tabular-nums">
                  {activeItem.primaryBadge}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 tabular-nums">
                  {activeItem.secondaryBadge}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="active-bundle-slider" className="text-slate-300">
                    Diskon
                  </label>
                  <span className="font-semibold text-white tabular-nums">
                    {discount}%
                  </span>
                </div>
                <input
                  id="active-bundle-slider"
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="wacalaku-slider mt-2.5 w-full"
                  style={{
                    background: `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${sliderProgress}%, rgba(255,255,255,0.16) ${sliderProgress}%, rgba(255,255,255,0.16) 100%)`,
                  }}
                />
                <div className="mt-1.5 flex justify-between text-[10px] text-slate-400 tabular-nums">
                  <span>5%</span>
                  <span>15%</span>
                  <span>25%</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-xs text-slate-400 line-through tabular-nums">
                  {formatRupiah(activeItem.normalPrice)}
                </p>
                <p className="text-lg font-bold tracking-tight text-brand-light tabular-nums sm:text-xl">
                  {formatRupiah(
                    calculatePromoPrice(activeItem.normalPrice, discount)
                  )}
                </p>
              </div>

              <div ref={previewRef} className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen((v) => !v)}
                  aria-label="Pratinjau teks promo"
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-xl border transition",
                    previewOpen
                      ? "border-brand-light bg-brand/25 text-white"
                      : "border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/15"
                  )}
                >
                  <Eye className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyItem(activeItem, discount)}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white transition duration-150",
                    copiedId === activeItem.id
                      ? "bg-delta-posBright shadow-delta-pos"
                      : "bg-brand hover:bg-brand-hover"
                  )}
                >
                  {copiedId === activeItem.id ? (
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

                <AnimatePresence>
                  {previewOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute bottom-full right-0 z-30 mb-2 w-64 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-700 shadow-bento-dark backdrop-blur-xl"
                    >
                      <p className="mb-1 text-[11px] font-semibold text-slate-400">
                        Pratinjau Pesan WA / IG
                      </p>
                      <p>
                        {generatePromoCopy({
                          itemA: activeItem.itemA,
                          itemB: activeItem.itemB,
                          normalPrice: activeItem.normalPrice,
                          discountPct: discount,
                          quietWindowLabel: quietWindow?.label ?? null,
                        })}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </section>

          {/* Daftar Pasangan Lainnya (tanpa slider berulang) */}
          {otherItems.length > 0 && (
            <section className="bento-card p-4 lg:col-span-7 lg:p-6">
              <h3 className="text-sm font-semibold text-[#181C24]">
                Pasangan Lainnya
              </h3>

              <div className="mt-2 divide-y divide-slate-200/70">
                {otherItems.map(({ item, idx }) => {
                  const promo = calculatePromoPrice(
                    item.normalPrice,
                    item.defaultDiscountPct
                  );
                  const isCopied = copiedId === item.id;

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedIndex(idx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedIndex(idx);
                        }
                      }}
                      className="flex cursor-pointer items-center justify-between gap-3 py-3 transition hover:bg-slate-50/70 -mx-2 rounded-xl px-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#181C24] sm:text-sm">
                          {item.itemA} + {item.itemB}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {item.subline}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-xs font-bold text-[#181C24] tabular-nums sm:text-sm">
                          {formatRupiah(promo)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleCopyItem(item, item.defaultDiscountPct);
                          }}
                          aria-label={`Salin promo ${item.itemA} + ${item.itemB}`}
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-lg border transition",
                            isCopied
                              ? "border-delta-posBright bg-delta-posBright text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-brand/40 hover:text-brand"
                          )}
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
