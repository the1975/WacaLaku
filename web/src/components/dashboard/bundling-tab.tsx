"use client";

import { CardCrosshairs } from "./card-crosshairs";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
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
  getPlainStockProfile,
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

const SHORT_LIFECYCLE_LABEL: Record<MenuLifecycleAction, string> = {
  prioritas_stok: "Stok Penuh",
  stok_terukur: "Terukur",
  kurangi_stok: "Kurangi",
  uji_coba_14_hari: "Uji 14H",
  kandidat_hapus: "Hapus?",
};

const INDICATOR_DOT: Record<"sehat" | "perhatian" | "kritis", string> = {
  sehat: "bg-delta-pos",
  perhatian: "bg-amber-500",
  kritis: "bg-delta-neg",
};

function cleanDisplayCopy(text: string): string {
  return text.replace(/^Skrip Kasir \([^)]+\):\s*/i, "");
}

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
  const [showMarginHelp, setShowMarginHelp] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("semua");
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const simulatorRef = useRef<HTMLElement>(null);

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

  const jumpToStock = (filter: StockFilter) => {
    setStockFilter(filter);
    setSubTab("stock");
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
  const evalCount =
    report.stockAndMenuPlan.reduceCount + report.stockAndMenuPlan.rescueCount;

  const breakEvenBadgeClass = (level: string) => {
    if (level === "aman") return "delta-pill-pos-dark";
    if (level === "waspada")
      return "inline-flex items-center rounded-[2px] border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 tabular-nums";
    return "delta-pill-neg-dark";
  };

  const breakEvenStatusLabel = (level: string) => {
    if (level === "aman") return "Aman";
    if (level === "waspada") return "Waspada";
    if (level === "berisiko") return "Berat";
    return "Rugi";
  };

  const shortFocusBadge =
    report.focusMode === "stabilisasi"
      ? "Fokus: Stabilisasi"
      : report.focusMode === "pertumbuhan"
        ? "Fokus: Naikkan ABV"
        : "Fokus: Seimbang";

  return (
    <div className="space-y-3.5 pb-6 md:space-y-4 md:pb-0">
      {/* Strip Ringkasan Padat (Tanpa Tembok Teks) + Slider Margin 1 Baris */}
      <section className="relative bento-card p-3.5 md:p-4">
      <CardCrosshairs />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-[2px] bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            <Sparkles className="h-3 w-3" />
            {shortFocusBadge}
          </span>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500">Margin Kotor</span>
            <span className="font-bold text-brand tabular-nums">
              {grossMarginPct}%
            </span>
            <button
              type="button"
              onClick={() => setShowMarginHelp((v) => !v)}
              aria-label="Penjelasan estimasi margin kotor"
              className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-graphite"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <input
          aria-label="Estimasi Margin Kotor"
          type="range"
          min={25}
          max={80}
          step={5}
          value={grossMarginPct}
          onChange={(e) => onGrossMarginChange(Number(e.target.value))}
          className="wacalaku-slider mt-2.5 w-full"
          style={{
            background: `linear-gradient(to right, #7C3AED 0%, #7C3AED ${marginSliderProgress}%, #CBD5E1 ${marginSliderProgress}%, #CBD5E1 100%)`,
          }}
        />

        {showMarginHelp && (
          <p className="mt-2 rounded-[2px] bg-slate-50 px-2.5 py-1.5 text-[11px] leading-snug text-slate-500">
            HPP bahan tidak tercatat di CSV kasir. Geser estimasi margin untuk
            menghitung batas aman diskon (<em>Break-Even Volume Lift</em>).
          </p>
        )}

        {/* 3 Metrik Cepat yang Bisa Diklik */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => jumpToStock("prioritas")}
            className="rounded-[3px] border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-brand/30 hover:bg-brand-soft/30"
          >
            <p className="text-[10px] font-medium text-slate-500">Stok Penuh</p>
            <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums">
              {report.stockAndMenuPlan.priorityCount} menu
            </p>
          </button>

          <button
            type="button"
            onClick={() => jumpToStock("evaluasi")}
            className="rounded-[3px] border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-amber-300 hover:bg-amber-50/50"
          >
            <p className="text-[10px] font-medium text-slate-500">Evaluasi</p>
            <p className="mt-0.5 text-sm font-bold text-amber-700 tabular-nums">
              {evalCount} menu
            </p>
          </button>

          <button
            type="button"
            onClick={() => jumpToStock("hapus")}
            className={cn(
              "rounded-[3px] border px-2.5 py-2 text-left transition",
              report.stockAndMenuPlan.pruneCandidates.length > 0
                ? "border-rose-200/80 bg-rose-50/60 hover:bg-rose-50"
                : "border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/70"
            )}
          >
            <p className="text-[10px] font-medium text-slate-500">Hapus?</p>
            <p
              className={cn(
                "mt-0.5 text-sm font-bold tabular-nums",
                report.stockAndMenuPlan.pruneCandidates.length > 0
                  ? "text-delta-neg"
                  : "text-[#141519]"
              )}
            >
              {report.stockAndMenuPlan.pruneCandidates.length} menu
            </p>
          </button>
        </div>
      </section>

      {/* Sub-Navigasi 3 Kolom Pas 1 Layar HP (Tanpa Scroll Horizontal) */}
      <div className="grid grid-cols-3 gap-1 rounded-[3px] border border-slate-200/80 bg-white p-1 shadow-sm sm:inline-grid sm:w-auto">
        {(
          [
            { id: "bundling", label: "Bundling", icon: Layers },
            { id: "growth", label: "Tumbuh", icon: TrendingUp },
            { id: "stock", label: "Stok", icon: Package },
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
                "flex items-center justify-center gap-1.5 rounded-[3px] px-3 py-2 text-xs font-semibold transition sm:px-4",
                active
                  ? "bg-graphite text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-[#141519]"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: BUNDLING, BREAK-EVEN & SALIN PROMO                     */}
      {/* ================================================================= */}
      {subTab === "bundling" && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-[2px] border border-slate-200/80 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setBundleMode("strengthen")}
                className={cn(
                  "rounded-[2px] px-3 py-1 text-[11px] font-semibold transition sm:text-xs",
                  bundleMode === "strengthen"
                    ? "bg-graphite text-white"
                    : "text-slate-600 hover:text-[#141519]"
                )}
              >
                Penguat ({bundling.strengthen.length})
              </button>
              <button
                type="button"
                onClick={() => setBundleMode("rescue")}
                className={cn(
                  "rounded-[2px] px-3 py-1 text-[11px] font-semibold transition sm:text-xs",
                  bundleMode === "rescue"
                    ? "bg-graphite text-white"
                    : "text-slate-600 hover:text-[#141519]"
                )}
              >
                Penyelamat ({bundling.rescue.length})
              </button>
            </div>

            {quietWindow && (
              <span className="rounded-[2px] bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand tabular-nums">
                Sepi {quietWindow.label.replace(/:00/g, "")}
              </span>
            )}
          </div>

          {!activeItem || !activePromo ? (
            <div className="relative bento-card p-6 text-center">
      <CardCrosshairs />
              <p className="text-sm font-semibold text-[#141519]">
                {bundleMode === "strengthen"
                  ? "Belum ada pasangan MBA memenuhi ambang minimum."
                  : "Tidak ada kandidat menu lambat pada periode ini."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-4">
              {/* Simulator Gelap Ringkas */}
              <section
                ref={simulatorRef}
                className="relative bento-card-dark flex scroll-mt-20 flex-col justify-between p-4 lg:col-span-6 lg:p-5"
              >
      <CardCrosshairs />
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="shrink-0 rounded-[2px] bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {safeIndex === 0 ? "#1" : `#${safeIndex + 1}`}
                      </span>
                      <span className="truncate rounded-[2px] bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200 tabular-nums">
                        {activeItem.primaryBadge} · {activeItem.secondaryBadge}
                      </span>
                    </div>

                    <span
                      className={breakEvenBadgeClass(
                        activePromo.breakEven.riskLevel
                      )}
                    >
                      {activePromo.breakEven.requiredVolumeLiftPct === null
                        ? "Rugi!"
                        : activePromo.breakEven.requiredVolumeLiftPct === 0
                          ? "Margin Utuh"
                          : `Min. +${activePromo.breakEven.requiredVolumeLiftPct}% Vol`}
                    </span>
                  </div>

                  <h2 className="text-base font-bold leading-snug text-white lg:text-lg">
                    {activeItem.itemA} + {activeItem.itemB}
                  </h2>

                  {/* 4 Opsi Strategi */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "all_day_upsell", label: "Sepanjang Hari" },
                        {
                          id: "off_peak_happy_hour",
                          label: quietWindow
                            ? `Jam Santai (${quietWindow.label.replace(/:00/g, "")})`
                            : "Jam Santai",
                        },
                        { id: "rescue_addon", label: "Tebus Hemat 14H" },
                        { id: "no_discount_highlight", label: "Tanpa Diskon" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStrategyMode(opt.id)}
                        className={cn(
                          "rounded-[3px] border px-2.5 py-1.5 text-left text-[11px] font-semibold transition",
                          strategyMode === opt.id
                            ? "border-brand-light bg-brand/30 text-white"
                            : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Slider Diskon Padat */}
                  {strategyMode !== "no_discount_highlight" && (
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="active-bundle-slider"
                          className="text-slate-300"
                        >
                          Diskon Paket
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
                          background: `linear-gradient(to right, #7C3AED 0%, #7C3AED ${sliderProgress}%, rgba(255,255,255,0.16) ${sliderProgress}%, rgba(255,255,255,0.16) 100%)`,
                        }}
                      />
                      <p className="mt-1.5 text-[11px] text-slate-300 tabular-nums">
                        {activePromo.breakEven.requiredVolumeLiftPct === null
                          ? `Diskon ${discount}% melampaui margin ${grossMarginPct}% — berisiko rugi.`
                          : `Balik modal laba: minimal +${activePromo.breakEven.requiredVolumeLiftPct}% volume (margin ${grossMarginPct}%).`}
                      </p>
                    </div>
                  )}

                  {/* Pratinjau Teks Bersih Tanpa Prefix Kaku */}
                  <div className="rounded-[3px] border border-white/10 bg-white/[0.05] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        Teks Siap Pakai
                      </span>
                      <div className="inline-flex rounded-[2px] bg-black/25 p-0.5">
                        {(
                          [
                            { id: "kasir", label: "Kasir" },
                            { id: "poster", label: "Poster" },
                            { id: "story", label: "Story" },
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
                      {cleanDisplayCopy(activePromo.copyText)}
                    </p>
                  </div>

                  {/* Accordion 1 Baris: Alasan Teori & Risiko */}
                  <div className="rounded-[3px] border border-white/10 bg-white/[0.03]">
                    <button
                      type="button"
                      onClick={() => setShowTheoryDrawer((v) => !v)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-slate-200"
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
                        <span>
                          Alasan Teori &amp; {activePromo.risks.length} Risiko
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

                <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/10 pt-3.5">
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
                        cleanDisplayCopy(activePromo.copyText),
                        activePromo.headline
                      )
                    }
                    className={cn(
                      "inline-flex h-9 items-center justify-center gap-1.5 rounded-[3px] px-4 text-xs font-semibold text-white transition",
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

              {/* Kolom Kanan: Pasangan Lainnya + Batas Diskon Aman */}
              <div className="space-y-3.5 lg:col-span-6">
                {otherItems.length > 0 && (
                  <section className="relative bento-card p-4 lg:p-5">
      <CardCrosshairs />
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#141519]">
                          Pilih Pasangan Lainnya
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Ketuk pasangan untuk ubah rekomendasi di simulator atas
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      {otherItems.map(({ item, idx }) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedIndex(idx);
                            simulatorRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "nearest",
                            });
                            toast.success(
                              `Simulator diganti ke ${item.itemA} + ${item.itemB}`
                            );
                          }}
                          className="group flex w-full items-center justify-between gap-3 rounded-[3px] border border-slate-200/80 bg-slate-50/50 px-3 py-2.5 text-left transition hover:border-brand/40 hover:bg-brand-soft/30 active:scale-[0.99]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#141519] group-hover:text-brand sm:text-sm">
                              {item.itemA} + {item.itemB}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                              {item.subline}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-xs font-bold text-[#141519] tabular-nums">
                              {formatRupiah(item.normalPrice)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-[2px] border border-brand/25 bg-white px-2 py-1 text-[10px] font-semibold text-brand shadow-sm transition group-hover:bg-brand group-hover:text-white">
                              <span>Pilih</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="relative bento-card p-4 lg:p-5">
      <CardCrosshairs />
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#141519]">
                      Batas Diskon Aman
                    </h3>
                    <span className="text-[11px] font-semibold text-brand tabular-nums">
                      Margin {grossMarginPct}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Kenaikan volume minimal agar laba kotor tidak turun.
                  </p>

                  {/* Mobile: Daftar Horizontal Rapi (Anti Meluber) */}
                  <div className="mt-3 divide-y divide-slate-200/70 sm:hidden">
                    {report.breakEvenTable.map((row) => (
                      <div
                        key={row.discountPct}
                        className="flex items-center justify-between py-2 text-xs tabular-nums"
                      >
                        <span className="font-medium text-slate-600">
                          Diskon {row.discountPct}%
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#141519]">
                            {row.requiredVolumeLiftPct === null
                              ? "Rugi"
                              : `Min. +${row.requiredVolumeLiftPct}% vol`}
                          </span>
                          <span
                            className={cn(
                              "rounded-[2px] px-2 py-0.5 text-[10px] font-semibold",
                              row.riskLevel === "aman"
                                ? "bg-emerald-50 text-delta-pos"
                                : row.riskLevel === "waspada"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-rose-50 text-delta-neg"
                            )}
                          >
                            {breakEvenStatusLabel(row.riskLevel)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tablet/Desktop: Grid 5 Kolom */}
                  <div className="mt-3 hidden grid-cols-5 gap-2 text-center tabular-nums sm:grid">
                    {report.breakEvenTable.map((row) => (
                      <div
                        key={row.discountPct}
                        className={cn(
                          "rounded-[3px] border p-2",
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
      {/* SUB-TAB 2: STABILISASI & PERTUMBUHAN (RINGKAS & SCANNABLE)        */}
      {/* ================================================================= */}
      {subTab === "growth" && (
        <div className="space-y-3.5">
          {/* 5 Indikator Kesehatan Ringkas */}
          <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {report.indicators.map((ind) => (
              <div key={ind.id} className="relative bento-card p-3">
      <CardCrosshairs />
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium text-slate-500">
                    {ind.label}
                  </span>
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-[2px]",
                      INDICATOR_DOT[ind.status]
                    )}
                    title={ind.status}
                  />
                </div>
                <p className="mt-1 text-sm font-bold text-[#141519] tabular-nums">
                  {ind.valueText}
                </p>
              </div>
            ))}
          </section>

          {/* Kartu Rekomendasi Konsultan Ringkas (Alasan & Langkah di Accordion) */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {report.recommendations.map((rec) => {
              const isOpen = expandedRecId === rec.id;
              return (
                <article
                  key={rec.id}
                  className="relative bento-card flex flex-col justify-between p-4"
                >
      <CardCrosshairs />
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={cn(
                          "rounded-[2px] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          rec.category === "stabilisasi"
                            ? "border border-indigo-200/70 bg-indigo-50 text-indigo-700"
                            : rec.category === "pertumbuhan"
                              ? "border border-emerald-200/70 bg-emerald-50 text-delta-pos"
                              : "border border-slate-200 bg-slate-100 text-graphite"
                        )}
                      >
                        {rec.category}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        {rec.theoryName.split("(")[0].trim()}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-[#141519]">
                      {rec.title}
                    </h3>

                    {rec.simulatedMetric ? (
                      <div className="mt-2.5 flex items-center justify-between rounded-[3px] border border-brand/20 bg-brand-soft/50 px-3 py-2">
                        <span className="text-[11px] font-medium text-brand">
                          {rec.simulatedMetric.label}
                        </span>
                        <span className="text-xs font-bold text-[#141519] tabular-nums sm:text-sm">
                          {rec.simulatedMetric.value}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        {rec.dataEvidence}
                      </p>
                    )}

                    {/* Chip Ringkas Menu Paling Disarankan Sistem */}
                    {rec.recommendedMenus.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-slate-400">
                          Disarankan:
                        </span>
                        {rec.recommendedMenus.map((m) => (
                          <span
                            key={m.name}
                            className="inline-flex items-center rounded-[2px] border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-[#141519]"
                          >
                            {m.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 border-t border-slate-200/70 pt-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedRecId(isOpen ? null : rec.id)}
                      className="flex w-full items-center justify-between text-xs font-semibold text-brand hover:text-brand-hover"
                    >
                      <span>
                        {isOpen
                          ? "Tutup detail"
                          : `Manfaat, kondisi cocok & ${rec.risks.length} risiko`}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>

                    {isOpen && (
                      <div className="mt-2.5 space-y-2.5 text-xs leading-relaxed">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="rounded-[3px] border border-emerald-200/70 bg-emerald-50/50 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-delta-pos">
                              Manfaat Teori Ini
                            </p>
                            <p className="mt-1 text-[11px] text-slate-700">
                              {rec.benefit}
                            </p>
                          </div>

                          <div className="rounded-[3px] border border-indigo-200/70 bg-indigo-50/40 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-brand">
                              Cocok Saat Kondisi
                            </p>
                            <p className="mt-1 text-[11px] text-slate-700">
                              {rec.bestCondition}
                            </p>
                          </div>
                        </div>

                        {rec.recommendedMenus.length > 0 && (
                          <div className="rounded-[3px] border border-slate-200/80 bg-slate-50/80 p-2.5">
                            <p className="text-[11px] font-semibold text-[#141519]">
                              Menu Paling Disarankan Sistem (Dari Data Kamu)
                            </p>
                            <div className="mt-1.5 space-y-1">
                              {rec.recommendedMenus.map((m) => (
                                <div
                                  key={m.name}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="font-semibold text-[#141519]">
                                    {m.name}
                                  </span>
                                  <span className="rounded-[2px] bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 shadow-sm">
                                    {m.role}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <p className="text-slate-600">
                          <strong className="text-[#141519]">
                            Kenapa {rec.theoryName}:
                          </strong>{" "}
                          {rec.rationale}
                        </p>

                        <div>
                          <p className="font-semibold text-[#141519]">
                            Cara Menerapkan
                          </p>
                          <ol className="mt-1 list-decimal space-y-1 pl-4 text-slate-600">
                            {rec.executionSteps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ol>
                        </div>

                        {rec.flexibleMoments &&
                          rec.flexibleMoments.length > 0 && (
                            <div className="rounded-[3px] bg-slate-50 p-2.5">
                              <p className="font-semibold text-[#141519]">
                                Contoh Momen (Sesuaikan Lokasi)
                              </p>
                              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600">
                                {rec.flexibleMoments.map((m, i) => (
                                  <li key={i}>{m}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                        <div className="rounded-[3px] border border-amber-200/80 bg-amber-50/70 p-2.5">
                          <p className="flex items-center gap-1 font-semibold text-amber-900">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Risiko</span>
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
      {/* SUB-TAB 3: STOK ABC-XYZ & EVALUASI MENU (BERSIH 2 BARIS DI HP)    */}
      {/* ================================================================= */}
      {subTab === "stock" && (
        <section className="relative bento-card p-4 md:p-5">
      <CardCrosshairs />
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-semibold text-[#141519] md:text-base">
                Target Prep &amp; Siklus Menu
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Ketuk menu untuk melihat alasan stok &amp; risikonya.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "semua", label: "Semua" },
                  { id: "prioritas", label: "Prioritas" },
                  { id: "evaluasi", label: "Evaluasi" },
                  {
                    id: "hapus",
                    label: `Hapus (${report.stockAndMenuPlan.pruneCandidates.length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStockFilter(f.id)}
                  className={cn(
                    "rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition",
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
            <p className="mt-4 rounded-[3px] bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              Tidak ada menu pada kategori filter ini.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-200/70">
              {filteredStockItems.map((item) => {
                const isOpen = expandedMenu === item.menuName;
                const samePrep =
                  item.weekdayPrepTarget === item.weekendPrepTarget;

                return (
                  <div key={item.menuName} className="py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMenu(isOpen ? null : item.menuName)
                      }
                      className="block w-full text-left"
                    >
                      {/* Baris 1: Nama Menu Utuh + Badge Status + Chevron */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#141519]">
                            {item.menuName}
                          </span>
                          {item.hasHaloSignal && (
                            <span className="shrink-0 rounded-[2px] border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                              Penarik Rombongan
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex rounded-[2px] px-2 py-0.5 text-[10px] font-semibold",
                              LIFECYCLE_STYLES[item.lifecycleAction]
                            )}
                          >
                            {SHORT_LIFECYCLE_LABEL[item.lifecycleAction]}
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 text-slate-400 transition-transform",
                              isOpen && "rotate-180"
                            )}
                          />
                        </div>
                      </div>

                      {/* Baris 2: Meta Ringkas + Target Prep Harian */}
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                        <div className="flex min-w-0 items-center gap-1.5 text-slate-500">
                          <span className="truncate">{item.category}</span>
                          <span>·</span>
                          <span>{item.revenueSharePct.toFixed(1)}% omzet</span>
                          {item.trendPct !== 0 && (
                            <>
                              <span>·</span>
                              <span
                                className={cn(
                                  "font-semibold",
                                  item.trendPct > 0
                                    ? "text-delta-pos"
                                    : "text-delta-neg"
                                )}
                              >
                                {item.trendPct > 0 ? "+" : ""}
                                {item.trendPct}%
                              </span>
                            </>
                          )}
                        </div>

                        <span className="shrink-0 rounded-[2px] bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#141519]">
                          {samePrep
                            ? `Prep ~${item.weekdayPrepTarget}/hr`
                            : `Sen–Jum ${item.weekdayPrepTarget} · Sab–Min ${item.weekendPrepTarget}`}
                        </span>
                      </div>
                    </button>

                    {/* Laci Detail (Teori ABC-XYZ, Alasan & Risiko) */}
                    {isOpen && (
                      <div className="mt-2.5 space-y-2 rounded-[3px] bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-600">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                          <span className="rounded-md bg-white px-2 py-0.5 font-bold text-brand shadow-sm">
                            {getPlainStockProfile(item.abcClass, item.xyzClass)} ({item.abcXyzCode})
                          </span>
                          <span>
                            Omzet:{" "}
                            <strong className="text-[#141519]">
                              {formatShortRupiah(item.totalRevenue)}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            Rata-rata{" "}
                            <strong className="text-[#141519]">
                              {formatNumberId(item.avgDailyQty, 1)} porsi/hari
                            </strong>
                          </span>
                        </div>

                        <p>{item.reason}</p>

                        <div className="rounded-[2px] border border-amber-200/80 bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
                          <p className="font-semibold">Perlu Dicek:</p>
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
      )}
    </div>
  );
}
