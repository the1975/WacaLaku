"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Sparkles, Upload } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalysisSummary } from "@/core";
import { computeComparison, formatRupiah } from "@/core";
import {
  formatCompactRupiah,
  formatNumberId,
  formatSignedDiff,
  formatSignedPercent,
} from "@/lib/format";

interface CompareChartPoint {
  hour: number;
  label: string;
  baselineReceipts: number;
  currentReceipts: number;
}

interface CompareTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CompareChartPoint }>;
  baselineLabel: string;
  currentLabel: string;
}

function CompareTooltip({
  active,
  payload,
  baselineLabel,
  currentLabel,
}: CompareTooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-xs shadow-bento backdrop-blur-md tabular-nums">
      <p className="font-semibold text-[#181C24]">Jam {p.label}</p>
      <div className="mt-1 space-y-0.5">
        <p className="flex items-center justify-between gap-4 text-slate-500">
          <span>{baselineLabel}</span>
          <strong className="text-slate-700">
            {formatNumberId(p.baselineReceipts)} struk
          </strong>
        </p>
        <p className="flex items-center justify-between gap-4 text-brand">
          <span>{currentLabel}</span>
          <strong>{formatNumberId(p.currentReceipts)} struk</strong>
        </p>
      </div>
    </div>
  );
}

interface CompareTabProps {
  current: AnalysisSummary;
  baseline: AnalysisSummary | null;
  onUploadBaselineClick: () => void;
  onLoadDemoClick: () => void;
}

export function CompareTab({
  current,
  baseline,
  onUploadBaselineClick,
  onLoadDemoClick,
}: CompareTabProps) {
  const [swapped, setSwapped] = useState(false);

  const periodA = swapped ? current : baseline;
  const periodB = swapped ? baseline : current;

  const comparison = useMemo(() => {
    if (!periodA || !periodB) return null;
    return computeComparison(periodA, periodB);
  }, [periodA, periodB]);

  const hourlyData = useMemo<CompareChartPoint[]>(() => {
    if (!periodA || !periodB) return [];
    const mapA = new Map(
      periodA.timePattern.hourlyDistribution.map((h) => [h.hour, h.receiptCount])
    );
    const mapB = new Map(
      periodB.timePattern.hourlyDistribution.map((h) => [h.hour, h.receiptCount])
    );
    const allHours = Array.from(new Set([...mapA.keys(), ...mapB.keys()])).sort(
      (a, b) => a - b
    );

    return allHours.map((h) => ({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      baselineReceipts: mapA.get(h) ?? 0,
      currentReceipts: mapB.get(h) ?? 0,
    }));
  }, [periodA, periodB]);

  if (!periodA || !periodB || !comparison) {
    return (
      <section className="bento-card mx-auto max-w-xl p-6 text-center lg:p-8">
        <h2 className="text-base font-semibold text-[#181C24]">
          Bandingkan 2 Periode Transaksi
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Unggah satu file CSV/Excel periode pembanding (misalnya bulan
          sebelumnya) untuk melihat perubahan omzet, struk, dan pola jam sibuk.
        </p>
        <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onUploadBaselineClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-graphite px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-graphite-hover sm:w-auto"
          >
            <Upload className="h-3.5 w-3.5" />
            Unggah Periode Pembanding
          </button>
          <button
            type="button"
            onClick={onLoadDemoClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand/35 bg-white px-4 py-2.5 text-xs font-semibold text-brand transition hover:bg-brand-soft sm:w-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Pakai Simulasi 2 Bulan
          </button>
        </div>
      </section>
    );
  }

  const deltaCards = [
    {
      label: "Total Omzet",
      currentText: formatCompactRupiah(periodB.kpi.totalRevenue),
      baselineText: formatCompactRupiah(periodA.kpi.totalRevenue),
      deltaText: formatSignedPercent(comparison.deltas.totalRevenuePct, 1),
      positive: comparison.deltas.totalRevenuePct >= 0,
    },
    {
      label: "Total Struk",
      currentText: formatNumberId(periodB.kpi.totalReceipts),
      baselineText: formatNumberId(periodA.kpi.totalReceipts),
      deltaText: formatSignedPercent(comparison.deltas.totalReceiptsPct, 1),
      positive: comparison.deltas.totalReceiptsPct >= 0,
    },
    {
      label: "Rata-rata Struk",
      currentText: formatRupiah(periodB.kpi.averageBasketValue),
      baselineText: formatRupiah(periodA.kpi.averageBasketValue),
      deltaText: formatSignedPercent(
        comparison.deltas.averageBasketValuePct,
        1
      ),
      positive: comparison.deltas.averageBasketValuePct >= 0,
    },
    {
      label: "Item per Struk",
      currentText: periodB.kpi.averageItemsPerReceipt
        .toFixed(2)
        .replace(".", ","),
      baselineText: periodA.kpi.averageItemsPerReceipt
        .toFixed(2)
        .replace(".", ","),
      deltaText: formatSignedDiff(
        comparison.deltas.averageItemsPerReceiptDiff,
        2
      ),
      positive: comparison.deltas.averageItemsPerReceiptDiff >= 0,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Bar Pemilih Periode */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
            {periodA.periodLabel}
          </span>
          <button
            type="button"
            onClick={() => setSwapped((v) => !v)}
            title="Tukar urutan periode"
            aria-label="Tukar urutan periode"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-brand/40 hover:text-brand"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
          <span className="rounded-full bg-brand-soft px-3 py-1 font-semibold text-brand">
            {periodB.periodLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onUploadBaselineClick}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-graphite transition hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5" />
          Ganti Pembanding
        </button>
      </div>

      {/* 4 Kartu Delta */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {deltaCards.map((card) => (
          <div key={card.label} className="bento-card p-4 lg:p-5">
            <p className="text-xs font-medium text-slate-500 sm:text-sm">
              {card.label}
            </p>
            <p className="mt-1.5 text-xl font-bold tracking-tight text-[#181C24] tabular-nums sm:text-2xl">
              {card.currentText}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
              <span
                className={
                  card.positive ? "delta-pill-pos" : "delta-pill-neg"
                }
              >
                {card.deltaText}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {card.baselineText}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Grafik Perbandingan Jam */}
      <section className="bento-card p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#181C24] sm:text-base">
            Perbandingan Pola Jam
          </h2>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
              {periodA.periodLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 text-brand">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand-bar" />
              {periodB.periodLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="h-[250px] min-w-[520px] sm:h-[290px] sm:min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hourlyData}
                margin={{ top: 10, right: 6, left: -18, bottom: 2 }}
                barGap={3}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#E2E8F0"
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(99, 102, 241, 0.06)" }}
                  content={
                    <CompareTooltip
                      baselineLabel={periodA.periodLabel}
                      currentLabel={periodB.periodLabel}
                    />
                  }
                />
                <Bar
                  dataKey="baselineReceipts"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={14}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="currentReceipts"
                  fill="#4F46E5"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={14}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
