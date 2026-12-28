"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Layers,
  Package,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AnalysisSummary,
  ComparisonSummary,
  MenuLifecycleAction,
  PromoChannelFormat,
  PromoStrategyMode,
} from "@/core";
import {
  buildStrategyReport,
  calculatePromoPrice,
  formatRupiah,
  generateStrategicPromoCopy,
} from "@/core";
import { copyTextToClipboard } from "@/lib/clipboard";
import { formatNumberId, formatShortRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

type StrategySubTab = "bundling" | "growth" | "stock";
type BundleMode = "strengthen" | "rescue";
type StockFilter = "semua" | "prioritas" | "evaluasi" | "hapus";

interface UnifiedBundleItem {
  id: string;
  bundleType: BundleMode;
  itemA: string;
  itemB: string;
  normalPrice: number;
  defaultDiscountPct: number;
  primaryBadge: string;
  secondaryBadge: string;
  subline: string;
  lift?: number;
  confidence?: number;
}

interface BundlingTabProps {
  summary: AnalysisSummary;
  comparison?: ComparisonSummary | null;
  grossMarginPct: number;
  onGrossMarginChange: (value: number) => void;
}

const LIFECYCLE_STYLES: Record<MenuLifecycleAction, string> = {
  prioritas_stok: "bg-brand-soft text-brand border border-brand/25",
  stok_terukur: "bg-slate-100 text-graphite border border-slate-200",
  kurangi_stok: "bg-amber-50 text-amber-800 border border-amber-200/80",
  uji_coba_14_hari: "bg-indigo-50 text-indigo-700 border border-indigo-200/70",
  kandidat_hapus: "bg-rose-50 text-delta-neg border border-rose-200/80",
};

const INDICATOR_DOT: Record<"sehat" | "perhatian" | "kritis", string> = {
  sehat: "bg-delta-pos",
  perhatian: "bg-amber-500",
  kritis: "bg-delta-neg",
};

export function BundlingTab({
  summary,
  comparison,
  grossMarginPct,
  onGrossMarginChange,
}: BundlingTabProps) {
  const { bundling, timePattern } = summary;
  const quietWindow = timePattern.quietWindow;

  const report = useMemo(
    () =>
      buildStrategyReport(summary, {
        grossMarginPct,
        forecastHorizonDays: 14,
        comparison,
      }),
    [summary, grossMarginPct, comparison]
  );

  const [subTab, setSubTab] = useState<StrategySubTab>("bundling");
  const [bundleMode, setBundleMode] = useState<BundleMode>(
    bundling.strengthen.length > 0 ? "strengthen" : "rescue"
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [discount, setDiscount] = useState(10);
  const [strategyMode, setStrategyMode] =
    useState<PromoStrategyMode>("all_day_upsell");
  const [channel, setChannel] = useState<PromoChannelFormat>("kasir");
  const [showTheoryDrawer, setShowTheoryDrawer] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("semua");
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const items = useMemo<UnifiedBundleItem[]>(() => {
    if (bundleMode === "strengthen") {
      return bundling.strengthen.slice(0, 6).map((b, idx) => ({
        id: `mba-${idx}-${b.antecedent}-${b.consequent}`,
        bundleType: "strengthen",
        itemA: b.antecedent,
        itemB: b.consequent,
        normalPrice: b.normalPrice,
        defaultDiscountPct: Math.min(10, b.defaultDiscountPct),
        primaryBadge: `Lift ${b.lift.toFixed(2)}x`,
        secondaryBadge: `${Math.round(b.confidence * 100)}%`,
        subline: `Lift ${b.lift.toFixed(2)}x · ${Math.round(b.confidence * 100)}% · ${formatNumberId(b.pairCount)} struk`,
        lift: b.lift,
        confidence: b.confidence,
      }));
    }

    return bundling.rescue.slice(0, 6).map((b, idx) => ({
      id: `rescue-${idx}-${b.anchorItem}-${b.slowItem}`,
      bundleType: "rescue",
      itemA: b.anchorItem,
      itemB: b.slowItem,
      normalPrice: b.normalPrice,
      defaultDiscountPct: b.defaultDiscountPct,
      primaryBadge: b.slowQuadrant,
      secondaryBadge: `${formatNumberId(b.slowQty)}x terjual`,
      subline: `${b.slowQuadrant} · ${formatNumberId(b.slowQty)} terjual`,
    }));
  }, [bundleMode, bundling]);

  const safeIndex = selectedIndex < items.length ? selectedIndex : 0;
  const activeItem = items[safeIndex] ?? null;
  const activeItemId = activeItem?.id ?? null;
  const activeDefaultDiscount = activeItem?.defaultDiscountPct ?? 10;

  useEffect(() => {
    setSelectedIndex(0);
    setStrategyMode(
      bundleMode === "strengthen" ? "all_day_upsell" : "rescue_addon"
    );
  }, [bundleMode, bundling]);

  useEffect(() => {
    if (activeItemId) {
      setDiscount(activeDefaultDiscount);
    }
  }, [activeItemId, activeDefaultDiscount]);

  const effectiveDiscount =
    strategyMode === "no_discount_highlight" ? 0 : discount;

  const activePromo = useMemo(() => {
    if (!activeItem) return null;
    const promoPrice = calculatePromoPrice(
      activeItem.normalPrice,
      effectiveDiscount
    );
    return generateStrategicPromoCopy({
      bundleType: activeItem.bundleType,
      primaryItem: activeItem.itemA,
      secondaryItem: activeItem.itemB,
      normalPrice: activeItem.normalPrice,
      discountPct: effectiveDiscount,
      promoPrice,
      grossMarginPct,
      strategyMode,
      channel,
      quietWindowLabel: quietWindow?.label ?? null,
      lift: activeItem.lift,
      confidence: activeItem.confidence,
    });
  }, [
    activeItem,
    effectiveDiscount,
    grossMarginPct,
    strategyMode,
    channel,
    quietWindow,
  ]);

  const handleCopyText = async (id: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      toast.success(`Teks ${label} tersalin`);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedId(null), 2000);
    } else {
      toast.error("Gagal menyalin otomatis.");
    }
  };

  const otherItems = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ idx }) => idx !== safeIndex);

  const filteredStockItems = useMemo(() => {
    const all = report.stockAndMenuPlan.items;
    if (stockFilter === "prioritas") {
      return all.filter(
        (m) =>
          m.lifecycleAction === "prioritas_stok" ||
          m.lifecycleAction === "stok_terukur"
      );
    }
    if (stockFilter === "evaluasi") {
      return all.filter(
        (m) =>
          m.lifecycleAction === "kurangi_stok" ||
          m.lifecycleAction === "uji_coba_14_hari"
      );
    }
    if (stockFilter === "hapus") {
      return all.filter((m) => m.lifecycleAction === "kandidat_hapus");
    }
    return all;
  }, [report.stockAndMenuPlan.items, stockFilter]);

  const sliderProgress = (discount / 25) * 100;
  const marginSliderProgress = ((grossMarginPct - 25) / (80 - 25)) * 100;

  const breakEvenBadgeClass = (level: string) => {
    if (level === "aman") return "delta-pill-pos-dark";
    if (level === "waspada")
      return "inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums";
    return "delta-pill-neg-dark";
  };

  return (
    <div className="space-y-4">
      {/* Banner Konsultan Ringkas + Kontrol Estimasi Margin Kotor */}
      <section className="bento-card p-4 md:p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                <Sparkles className="h-3 w-3" />
                {report.focusLabel}
              </span>
              {report.stockAndMenuPlan.pruneCandidates.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-delta-neg tabular-nums">
                  {report.stockAndMenuPlan.pruneCandidates.length} kandidat
                  stop/hapus menu
                </span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {report.executiveSummary}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 lg:col-span-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="gross-margin-slider"
                className="font-semibold text-[#181C24]"
              >
                Estimasi Margin Kotor
              </label>
              <span className="font-bold text-brand tabular-nums">
                {grossMarginPct}%
              </span>
            </div>
            <input
              id="gross-margin-slider"
              type="range"
              min={25}
              max={80}
              step={5}
              value={grossMarginPct}
              onChange={(e) => onGrossMarginChange(Number(e.target.value))}
              className="wacalaku-slider mt-2 w-full"
              style={{
                background: `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${marginSliderProgress}%, #CBD5E1 ${marginSliderProgress}%, #CBD5E1 100%)`,
              }}
            />
            <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
              Dipakai menghitung batas <em>Break-Even Volume Lift</em> (HPP asli
              tidak tercatat di CSV kasir).
            </p>
          </div>
        </div>
      </section>

      {/* Sub-Navigasi 3 Modul Strategi */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm sm:w-auto">
          {(
            [
              {
                id: "bundling",
                label: "Bundling & Promo",
                icon: Layers,
              },
              {
                id: "growth",
                label: "Stabilisasi & Tumbuh",
                icon: TrendingUp,
              },
              {
                id: "stock",
                label: `Stok ABC-XYZ (${report.stockAndMenuPlan.items.length})`,
                icon: Package,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition sm:flex-initial",
                  active
                    ? "bg-graphite text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#181C24]"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: BUNDLING, BREAK-EVEN & SALIN PROMO MULTI-STRATEGI      */}
      {/* ================================================================= */}
      {subTab === "bundling" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-slate-200/80 bg-white p-1">
              <button
                type="button"
                onClick={() => setBundleMode("strengthen")}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-semibold transition",
                  bundleMode === "strengthen"
                    ? "bg-graphite text-white"
                    : "text-slate-600 hover:text-[#181C24]"
                )}
              >
                Penguat ({bundling.strengthen.length})
              </button>
              <button
                type="button"
                onClick={() => setBundleMode("rescue")}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-semibold transition",
                  bundleMode === "rescue"
                    ? "bg-graphite text-white"
                    : "text-slate-600 hover:text-[#181C24]"
                )}
              >
                Penyelamat ({bundling.rescue.length})
              </button>
            </div>

            {quietWindow && (
              <span className="rounded-full bg-brand-soft px-3 py-1 text-[11px] font-semibold text-brand tabular-nums">
                Jendela Sepi: {quietWindow.label}
              </span>
            )}
          </div>

          {!activeItem || !activePromo ? (
            <div className="bento-card p-6 text-center">
              <p className="text-sm font-semibold text-[#181C24]">
                {bundleMode === "strengthen"
                  ? "Belum ada pasangan MBA memenuhi ambang minimum."
                  : "Tidak ada kandidat menu lambat pada periode ini."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Simulator Strategi Gelap */}
              <section className="bento-card-dark flex flex-col justify-between p-4 lg:col-span-6 lg:p-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                        {safeIndex === 0
                          ? "#1 Prioritas"
                          : `#${safeIndex + 1} Terpilih`}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 tabular-nums">
                        {activeItem.primaryBadge} · {activeItem.secondaryBadge}
                      </span>
                    </div>

                    <span
                      className={breakEvenBadgeClass(
                        activePromo.breakEven.riskLevel
                      )}
                    >
                      {activePromo.breakEven.requiredVolumeLiftPct === null
                        ? "Melebihi Margin!"
                        : activePromo.breakEven.requiredVolumeLiftPct === 0
                          ? "Margin Utuh 100%"
                          : `Min. +${activePromo.breakEven.requiredVolumeLiftPct}% Vol`}
                    </span>
                  </div>

                  <h2 className="text-base font-bold leading-snug text-white lg:text-lg">
                    {activeItem.itemA} + {activeItem.itemB}
                  </h2>

                  {/* Pilih Strategi Eksekusi (Bukan 1 Template Kaku) */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                      Strategi Eksekusi
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: "all_day_upsell", label: "Upsell Sepanjang Hari" },
                          {
                            id: "off_peak_happy_hour",
                            label: quietWindow
                              ? `Jam Santai (${quietWindow.label.replace(/:00/g, "")})`
                              : "Jam Santai / Sepi",
                          },
                          { id: "rescue_addon", label: "Tebus Hemat 14H" },
                          {
                            id: "no_discount_highlight",
                            label: "Tanpa Diskon",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStrategyMode(opt.id)}
                          className={cn(
                            "rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-semibold transition",
                            strategyMode === opt.id
                              ? "border-brand-light bg-brand/30 text-white"
                              : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Slider Diskon + Guardrail Break-Even */}
                  {strategyMode !== "no_discount_highlight" && (
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="active-bundle-slider"
                          className="text-slate-300"
                        >
                          Potongan Paket
                        </label>
                        <span className="font-semibold text-white tabular-nums">
                          {discount}%
                        </span>
                      </div>
                      <input
                        id="active-bundle-slider"
                        type="range"
                        min={0}
                        max={25}
                        step={1}
                        value={discount}
                        onChange={(e) => setDiscount(Number(e.target.value))}
                        className="wacalaku-slider mt-2 w-full"
                        style={{
                          background: `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${sliderProgress}%, rgba(255,255,255,0.16) ${sliderProgress}%, rgba(255,255,255,0.16) 100%)`,
                        }}
                      />
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                        {activePromo.breakEven.summary}
                      </p>
                    </div>
                  )}

                  {/* Format Salin & Pratinjau Langsung */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-300">
                        Format Teks
                      </span>
                      <div className="inline-flex rounded-lg bg-black/25 p-0.5">
                        {(
                          [
                            { id: "kasir", label: "Kasir" },
                            { id: "poster", label: "Poster" },
                            { id: "story", label: "Story WA/IG" },
                          ] as const
                        ).map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setChannel(ch.id)}
                            className={cn(
                              "rounded-md px-2 py-0.5 text-[10px] font-semibold transition",
                              channel === ch.id
                                ? "bg-brand text-white"
                                : "text-slate-400 hover:text-white"
                            )}
                          >
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-slate-100">
                      {activePromo.copyText}
                    </p>
                  </div>

                  {/* Progressive Disclosure: Alasan Teori & Risiko */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03]">
                    <button
                      type="button"
                      onClick={() => setShowTheoryDrawer((v) => !v)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-slate-200"
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
                        <span>
                          Teori ({activePromo.theoryLabel.split("(")[0].trim()})
                          &amp; {activePromo.risks.length} Risiko
                        </span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-slate-400 transition-transform",
                          showTheoryDrawer && "rotate-180"
                        )}
                      />
                    </button>
                    {showTheoryDrawer && (
                      <div className="space-y-2 border-t border-white/10 px-3 py-2.5 text-[11px] leading-relaxed text-slate-300">
                        <p>
                          <strong className="text-white">
                            {activePromo.theoryLabel}:
                          </strong>{" "}
                          {activePromo.rationale}
                        </p>
                        <ul className="list-disc space-y-1 pl-4 text-amber-200/90">
                          {activePromo.risks.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                  <div>
                    {effectiveDiscount > 0 && (
                      <p className="text-xs text-slate-400 line-through tabular-nums">
                        {formatRupiah(activeItem.normalPrice)}
                      </p>
                    )}
                    <p className="text-lg font-bold tracking-tight text-brand-light tabular-nums sm:text-xl">
                      {formatRupiah(
                        calculatePromoPrice(
                          activeItem.normalPrice,
                          effectiveDiscount
                        )
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        activeItem.id,
                        activePromo.copyText,
                        activePromo.headline
                      )
                    }
                    className={cn(
                      "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition",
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
                        <span>Salin Teks</span>
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Kolom Kanan: Pasangan Lainnya + Tabel Break-Even Ringkas */}
              <div className="space-y-4 lg:col-span-6">
                {otherItems.length > 0 && (
                  <section className="bento-card p-4 lg:p-5">
                    <h3 className="text-sm font-semibold text-[#181C24]">
                      Pilih Pasangan Lainnya
                    </h3>
                    <div className="mt-2 divide-y divide-slate-200/70">
                      {otherItems.map(({ item, idx }) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          className="-mx-2 flex w-[calc(100%+16px)] items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#181C24] sm:text-sm">
                              {item.itemA} + {item.itemB}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                              {item.subline}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-[#181C24] tabular-nums">
                            {formatRupiah(item.normalPrice)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="bento-card p-4 lg:p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#181C24]">
                      Tabel Guardrail Break-Even (Margin {grossMarginPct}%)
                    </h3>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Kenaikan volume minimal agar total laba kotor tidak turun
                    saat memberi diskon:
                  </p>
                  <div className="mt-3 grid grid-cols-5 gap-1.5 text-center tabular-nums">
                    {report.breakEvenTable.map((row) => (
                      <div
                        key={row.discountPct}
                        className={cn(
                          "rounded-xl border p-2",
                          row.riskLevel === "aman"
                            ? "border-emerald-200/80 bg-emerald-50/50"
                            : row.riskLevel === "waspada"
                              ? "border-amber-200/80 bg-amber-50/50"
                              : "border-rose-200/80 bg-rose-50/60"
                        )}
                      >
                        <p className="text-[10px] font-medium text-slate-500">
                          Diskon {row.discountPct}%
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-xs font-bold",
                            row.riskLevel === "aman"
                              ? "text-delta-pos"
                              : row.riskLevel === "waspada"
                                ? "text-amber-700"
                                : "text-delta-neg"
                          )}
                        >
                          {row.requiredVolumeLiftPct === null
                            ? "Rugi"
                            : `+${row.requiredVolumeLiftPct}%`}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: STABILISASI & PERTUMBUHAN (NON-DISKON & AKTIVASI)      */}
      {/* ================================================================= */}
      {subTab === "growth" && (
        <div className="space-y-4">
          {/* 5 Indikator Kesehatan Otomatis */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {report.indicators.map((ind) => (
              <div key={ind.id} className="bento-card p-3.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    {ind.label}
                  </span>
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      INDICATOR_DOT[ind.status]
                    )}
                    title={ind.status}
                  />
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#181C24] tabular-nums">
                  {ind.valueText}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  {ind.insight}
                </p>
              </div>
            ))}
          </section>

          {/* Kartu Rekomendasi Konsultan (Progressive Disclosure) */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {report.recommendations.map((rec) => {
              const isOpen = expandedRecId === rec.id;
              return (
                <article
                  key={rec.id}
                  className="bento-card flex flex-col justify-between p-4 md:p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            rec.category === "stabilisasi"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200/70"
                              : rec.category === "pertumbuhan"
                                ? "bg-emerald-50 text-delta-pos border border-emerald-200/70"
                                : "bg-slate-100 text-graphite border border-slate-200"
                          )}
                        >
                          {rec.category}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {rec.theoryName}
                        </span>
                      </div>

                      {rec.priority === "tinggi" && (
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Prioritas
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold text-[#181C24] md:text-base">
                      {rec.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {rec.dataEvidence}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      {rec.rationale}
                    </p>

                    {rec.simulatedMetric && (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-brand/20 bg-brand-soft/60 px-3 py-2">
                        <div>
                          <p className="text-[10px] font-semibold text-brand">
                            {rec.simulatedMetric.label}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {rec.simulatedMetric.note}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#181C24] tabular-nums">
                          {rec.simulatedMetric.value}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 border-t border-slate-200/70 pt-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRecId(isOpen ? null : rec.id)
                      }
                      className="flex w-full items-center justify-between text-xs font-semibold text-brand hover:text-brand-hover"
                    >
                      <span>
                        {isOpen
                          ? "Tutup panduan & risiko"
                          : `Lihat langkah eksekusi & ${rec.risks.length} risiko`}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>

                    {isOpen && (
                      <div className="mt-3 space-y-3 text-xs leading-relaxed">
                        <div>
                          <p className="font-semibold text-[#181C24]">
                            Cara Menerapkan
                          </p>
                          <ol className="mt-1 list-decimal space-y-1 pl-4 text-slate-600">
                            {rec.executionSteps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ol>
                        </div>

                        {rec.flexibleMoments && rec.flexibleMoments.length > 0 && (
                          <div className="rounded-xl bg-slate-50 p-2.5">
                            <p className="font-semibold text-[#181C24]">
                              Contoh Momen Fleksibel (Sesuaikan Lokasi &amp; Kalender)
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600">
                              {rec.flexibleMoments.map((m, i) => (
                                <li key={i}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5">
                          <p className="flex items-center gap-1 font-semibold text-amber-900">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Risiko yang Perlu Diperhatikan</span>
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-amber-900/90">
                            {rec.risks.map((risk, i) => (
                              <li key={i}>{risk}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: PANDUAN STOK ABC-XYZ & EVALUASI HAPUS MENU             */}
      {/* ================================================================= */}
      {subTab === "stock" && (
        <div className="space-y-4">
          {/* Ringkasan Kelompok Stok */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="bento-card p-3.5">
              <p className="text-[11px] text-slate-500">Prioritas Stok Penuh</p>
              <p className="mt-1 text-lg font-bold text-brand tabular-nums">
                {report.stockAndMenuPlan.priorityCount} menu
              </p>
              <p className="text-[10px] text-slate-400">
                Kelas A · jaga buffer
              </p>
            </div>
            <div className="bento-card p-3.5">
              <p className="text-[11px] text-slate-500">Stok Terukur</p>
              <p className="mt-1 text-lg font-bold text-[#181C24] tabular-nums">
                {report.stockAndMenuPlan.measuredCount} menu
              </p>
              <p className="text-[10px] text-slate-400">
                Kelas B · beda weekday/end
              </p>
            </div>
            <div className="bento-card p-3.5">
              <p className="text-[11px] text-slate-500">Kurangi / Uji 14H</p>
              <p className="mt-1 text-lg font-bold text-amber-700 tabular-nums">
                {report.stockAndMenuPlan.reduceCount +
                  report.stockAndMenuPlan.rescueCount}{" "}
                menu
              </p>
              <p className="text-[10px] text-slate-400">
                Prep minimal / MTO
              </p>
            </div>
            <div className="bento-card border-rose-200/80 p-3.5">
              <p className="text-[11px] text-slate-500">
                Kandidat Stop / Hapus
              </p>
              <p className="mt-1 text-lg font-bold text-delta-neg tabular-nums">
                {report.stockAndMenuPlan.pruneCandidates.length} menu
              </p>
              <p className="text-[10px] text-slate-400">
                Lambat &amp; tidak berkembang
              </p>
            </div>
          </div>

          {/* Filter & Daftar Menu ABC-XYZ */}
          <section className="bento-card p-4 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h3 className="text-sm font-semibold text-[#181C24] md:text-base">
                  Alokasi Prep Harian (ABC-XYZ) &amp; Siklus Menu
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Target prep porsi/hari dibedakan antara hari kerja vs akhir
                  pekan. Klik baris menu untuk lihat alasan &amp; risikonya.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "semua", label: "Semua" },
                    { id: "prioritas", label: "Prioritas & Terukur" },
                    { id: "evaluasi", label: "Kurangi / Uji 14H" },
                    {
                      id: "hapus",
                      label: `Kandidat Hapus (${report.stockAndMenuPlan.pruneCandidates.length})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStockFilter(f.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                      stockFilter === f.id
                        ? "bg-graphite text-white"
                        : "border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredStockItems.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                Tidak ada menu pada kategori filter ini.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-200/70">
                {filteredStockItems.map((item) => {
                  const isOpen = expandedMenu === item.menuName;
                  return (
                    <div key={item.menuName} className="py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMenu(isOpen ? null : item.menuName)
                        }
                        className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#181C24] sm:text-sm">
                              {item.menuName}
                            </span>
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums">
                              {item.abcXyzCode}
                            </span>
                            {item.hasHaloSignal && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Sinyal Halo Effect
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            {item.category} · {item.revenueSharePct}% omzet (
                            {formatShortRupiah(item.totalRevenue)}) · Tren{" "}
                            <span
                              className={cn(
                                "font-semibold",
                                item.trendPct > 0
                                  ? "text-delta-pos"
                                  : item.trendPct < 0
                                    ? "text-delta-neg"
                                    : "text-slate-500"
                              )}
                            >
                              {item.trendPct > 0 ? "+" : ""}
                              {item.trendPct}%
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 sm:gap-4">
                          <div className="text-right tabular-nums">
                            <p className="text-[10px] text-slate-400">
                              Prep Kerja / Akhir Pekan
                            </p>
                            <p className="text-xs font-bold text-[#181C24]">
                              {item.weekdayPrepTarget} /{" "}
                              {item.weekendPrepTarget} porsi
                            </p>
                          </div>

                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                              LIFECYCLE_STYLES[item.lifecycleAction]
                            )}
                          >
                            {item.actionLabel}
                          </span>

                          <ChevronDown
                            className={cn(
                              "h-4 w-4 text-slate-400 transition-transform",
                              isOpen && "rotate-180"
                            )}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 space-y-2 rounded-xl bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-600">
                          <p>
                            <strong className="text-[#181C24]">
                              Alasan &amp; Rekomendasi:
                            </strong>{" "}
                            {item.reason}
                          </p>
                          <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
                            <p className="font-semibold">
                              Hal yang Perlu Dicek Sebelum Eksekusi:
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                              {item.risks.map((r, idx) => (
                                <li key={idx}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
