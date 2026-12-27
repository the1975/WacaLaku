"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Eye } from "lucide-react";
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

interface BundleCardProps {
  id: string;
  itemA: string;
  itemB: string;
  normalPrice: number;
  defaultDiscountPct: number;
  quietWindow: QuietWindow | null;
  badges: Array<{ label: string; accent?: boolean }>;
}

function BundleCard({
  id,
  itemA,
  itemB,
  normalPrice,
  defaultDiscountPct,
  quietWindow,
  badges,
}: BundleCardProps) {
  const [discount, setDiscount] = useState(defaultDiscountPct);
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDiscount(defaultDiscountPct);
  }, [defaultDiscountPct]);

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
      toast.success(`Promo ${itemA} + ${itemB} tersalin`);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Gagal menyalin otomatis.");
    }
  };

  return (
    <div className="bento-card flex flex-col justify-between p-4 lg:p-5">
      <div>
        <p className="text-sm font-semibold leading-snug text-[#181C24] sm:text-base">
          {itemA} + {itemB}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.label}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                badge.accent
                  ? "bg-brand-soft text-brand"
                  : "border border-slate-200/80 bg-slate-50 text-slate-600"
              )}
            >
              {badge.label}
            </span>
          ))}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor={`slider-${id}`} className="font-medium text-slate-500">
              Diskon
            </label>
            <span className="font-semibold text-[#181C24] tabular-nums">
              {discount}%
            </span>
          </div>
          <input
            id={`slider-${id}`}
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
          <div className="mt-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
            <span>5%</span>
            <span>15%</span>
            <span>25%</span>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-200/70 pt-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-lg font-bold tracking-tight text-[#181C24] tabular-nums">
            {formatRupiah(promoPrice)}
          </span>
          <span className="text-xs text-slate-400 line-through tabular-nums">
            {formatRupiah(normalPrice)}
          </span>
        </div>

        <div ref={previewRef} className="relative mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            aria-label="Pratinjau teks promo"
            title="Pratinjau teks promo"
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition",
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
              "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white transition duration-150",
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

          <AnimatePresence>
            {previewOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="absolute bottom-full left-0 right-0 z-30 mb-2 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-700 shadow-bento-dark backdrop-blur-xl"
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
  );
}

interface BundlingTabProps {
  bundling: BundlingSummary;
  quietWindow: QuietWindow | null;
}

export function BundlingTab({ bundling, quietWindow }: BundlingTabProps) {
  const [mode, setMode] = useState<BundleMode>(
    bundling.strengthen.length > 0 ? "strengthen" : "rescue"
  );

  const strengthenList = bundling.strengthen.slice(0, 6);
  const rescueList = bundling.rescue.slice(0, 6);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200/80 bg-white/[0.86] p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMode("strengthen")}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
              mode === "strengthen"
                ? "bg-graphite text-white shadow-sm"
                : "text-slate-600 hover:text-[#181C24]"
            )}
          >
            Penguat (MBA) · {strengthenList.length}
          </button>
          <button
            type="button"
            onClick={() => setMode("rescue")}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
              mode === "rescue"
                ? "bg-graphite text-white shadow-sm"
                : "text-slate-600 hover:text-[#181C24]"
            )}
          >
            Penyelamat · {rescueList.length}
          </button>
        </div>

        {quietWindow && (
          <span className="rounded-full border border-brand/20 bg-brand-soft/80 px-3 py-1 text-xs font-semibold text-brand tabular-nums">
            Target jam sepi {quietWindow.label}
          </span>
        )}
      </div>

      {mode === "strengthen" ? (
        strengthenList.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {strengthenList.map((item) => (
              <BundleCard
                key={`${item.antecedent}-${item.consequent}`}
                id={`mba-${item.antecedent}-${item.consequent}`}
                itemA={item.antecedent}
                itemB={item.consequent}
                normalPrice={item.normalPrice}
                defaultDiscountPct={item.defaultDiscountPct}
                quietWindow={quietWindow}
                badges={[
                  { label: `Lift ${item.lift.toFixed(2)}x`, accent: true },
                  { label: `Conf ${Math.round(item.confidence * 100)}%` },
                  { label: `${formatNumberId(item.pairCount)} struk` },
                ]}
              />
            ))}
          </div>
        ) : (
          <div className="bento-card p-6 text-center">
            <p className="text-sm font-semibold text-[#181C24]">
              Belum ada pasangan MBA yang memenuhi ambang minimum
            </p>
            <button
              type="button"
              onClick={() => setMode("rescue")}
              className="mt-3 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Lihat Bundling Penyelamat
            </button>
          </div>
        )
      ) : rescueList.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rescueList.map((item) => (
            <BundleCard
              key={`${item.anchorItem}-${item.slowItem}`}
              id={`rescue-${item.anchorItem}-${item.slowItem}`}
              itemA={item.anchorItem}
              itemB={item.slowItem}
              normalPrice={item.normalPrice}
              defaultDiscountPct={item.defaultDiscountPct}
              quietWindow={quietWindow}
              badges={[
                { label: item.slowQuadrant, accent: true },
                { label: `${formatNumberId(item.slowQty)} terjual` },
              ]}
            />
          ))}
        </div>
      ) : (
        <div className="bento-card p-6 text-center text-sm text-slate-600">
          Tidak ada kandidat menu lambat pada periode ini.
        </div>
      )}
    </div>
  );
}
