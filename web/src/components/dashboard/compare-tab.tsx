"use client";

import { CardCrosshairs } from "./card-crosshairs";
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
import { computeComparison } from "@/core";
import {
  formatCompactRupiah,
  formatNumberId,
  formatShortRupiah,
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
    <div className="rounded-[3px] border border-slate-200/80 bg-white/95 px-3 py-2 text-xs shadow-bento backdrop-blur-md tabular-nums">
      <p className="font-semibold text-[#141519]">Jam {p.label}:00</p>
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

function shortPeriod(label: string): string {
  const parts = label.trim().split(/\s+/);
  if (parts.length < 2) return label;
  const month = parts[0].length > 4 ? parts[0].slice(0, 3) : parts[0];
  return `${month} ${parts.slice(1).join(" ")}`;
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
      label: String(h).padStart(2, "0"),
      baselineReceipts: mapA.get(h) ?? 0,
      currentReceipts: mapB.get(h) ?? 0,
    }));
  }, [periodA, periodB]);

  if (!periodA || !periodB || !comparison) {
    return (
      <section className="relative bento-card mx-auto max-w-xl p-6 text-center lg:p-8">
      <CardCrosshairs />
        <h2 className="text-base font-semibold text-[#141519]">
          Bandingkan 2 Periode Transaksi
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Unggah file CSV/Excel periode pembanding untuk melihat perubahan
          omzet, struk, dan pola jam sibuk.
        </p>
        <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onUploadBaselineClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[3px] bg-graphite px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-graphite-hover sm:w-auto"
          >
            <Upload className="h-3.5 w-3.5" />
            Unggah Pembanding
          </button>
          <button
            type="button"
            onClick={onLoadDemoClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[3px] border border-brand/35 bg-white px-4 py-2.5 text-xs font-semibold text-brand transition hover:bg-brand-soft sm:w-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Simulasi 2 Bulan
          </button>
        </div>
      </section>
    );
  }

  const revDiff = periodB.kpi.totalRevenue - periodA.kpi.totalRevenue;
  const revDiffLabel = `${revDiff >= 0 ? "+" : "-"}${formatCompactRupiah(
    Math.abs(revDiff)
  )}`;

  const quietA =
    periodA.timePattern.quietWindow?.label
      .replace(/:00/g, "")
      .replace("-", "–") ?? "—";
  const quietB =
    periodB.timePattern.quietWindow?.label
      .replace(/:00/g, "")
      .replace("-", "–") ?? "—";
  const quietSame = quietA === quietB;

  return (
    <div className="space-y-3.5 md:space-y-4 lg:space-y-5">
      {/* Baris Atas: 5/7 di Desktop, Vertikal di Mobile/Tablet Portrait */}
      <div className="grid grid-cols-1 gap-3.5 md:gap-4 lg:grid-cols-12 lg:gap-5">
        <section className="relative bento-card-dark flex h-full flex-col justify-between p-4 md:p-6 lg:col-span-5">
      <CardCrosshairs />
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-[2px] bg-white/10 px-2.5 py-1 font-semibold text-slate-200">
                  {shortPeriod(periodA.periodLabel)}
                </span>
                <button
                  type="button"
                  onClick={() => setSwapped((v) => !v)}
                  aria-label="Tukar urutan periode"
                  title="Tukar urutan periode"
                  className="flex h-7 w-7 items-center justify-center rounded-[2px] bg-white text-graphite transition hover:bg-brand-soft hover:text-brand"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
                <span className="rounded-[2px] bg-brand px-2.5 py-1 font-semibold text-white">
                  {shortPeriod(periodB.periodLabel)}
                </span>
              </div>

              <button
                type="button"
                onClick={onUploadBaselineClick}
                aria-label="Ganti file pembanding"
                title="Ganti file pembanding"
                className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 bg-white/[0.06] text-slate-200 transition hover:bg-white/15"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-5 text-xs font-medium text-slate-400">
              Selisih Omzet
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <p className="text-2xl font-bold tracking-tight text-white tabular-nums md:text-3xl">
                {revDiffLabel}
              </p>
              <span
                className={
                  comparison.deltas.totalRevenuePct >= 0
                    ? "delta-pill-pos-dark px-2.5 py-1 text-[11px]"
                    : "delta-pill-neg-dark px-2.5 py-1 text-[11px]"
                }
              >
                {formatSignedPercent(comparison.deltas.totalRevenuePct, 1)}
              </span>
            </div>
          </div>

          <div>
            <div className="my-4 h-px bg-white/10" />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Total Struk
                </p>
                <p className="mt-1 text-base font-bold text-white tabular-nums sm:text-lg">
                  {formatNumberId(periodB.kpi.totalReceipts)}
                </p>
                <span
                  className={
                    comparison.deltas.totalReceiptsPct >= 0
                      ? "delta-pill-pos-dark mt-1.5"
                      : "delta-pill-neg-dark mt-1.5"
                  }
                >
                  {formatSignedPercent(comparison.deltas.totalReceiptsPct, 1)}
                </span>
              </div>

              <div className="border-l border-white/10 pl-3">
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Rata-rata Struk
                </p>
                <p className="mt-1 text-base font-bold text-white tabular-nums sm:text-lg">
                  {formatShortRupiah(periodB.kpi.averageBasketValue)}
                </p>
                <span
                  className={
                    comparison.deltas.averageBasketValuePct >= 0
                      ? "delta-pill-pos-dark mt-1.5"
                      : "delta-pill-neg-dark mt-1.5"
                  }
                >
                  {formatSignedPercent(
                    comparison.deltas.averageBasketValuePct,
                    1
                  )}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="relative bento-card flex h-full flex-col justify-between p-4 md:p-6 lg:col-span-7">
      <CardCrosshairs />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#141519] md:text-base">
              Perbandingan Pola Jam
            </h2>
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-slate-200/80 bg-white px-2.5 py-0.5">
                <span className="h-2 w-2 rounded-[2px] bg-slate-400" />
                {shortPeriod(periodA.periodLabel)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-brand/20 bg-brand-soft/70 px-2.5 py-0.5 text-brand">
                <span className="h-2 w-2 rounded-[2px] bg-brand" />
                {shortPeriod(periodB.periodLabel)}
              </span>
            </div>
          </div>

          <div className="mt-3.5 overflow-x-auto pb-1">
            <div className="h-[210px] min-w-[420px] md:h-[250px] md:min-w-0 lg:h-[235px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={hourlyData}
                  margin={{ top: 8, right: 4, left: -22, bottom: 2 }}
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
                    tick={{ fill: "#64748B", fontSize: 10 }}
                    dy={5}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: "#94A3B8", fontSize: 10 }}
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
                    maxBarSize={12}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="currentReceipts"
                    fill="#7C3AED"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={12}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* Baris Bawah: Perubahan Lainnya (2 kolom sejajar di Tablet/Desktop) */}
      <section className="relative bento-card p-4 md:p-6">
      <CardCrosshairs />
        <h3 className="text-sm font-semibold text-[#141519] md:text-base">
          Perubahan Lainnya
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-4">
          <div className="flex items-center justify-between gap-3 rounded-[3px] border border-slate-200/80 bg-white/80 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Item per Struk
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums md:text-base">
                {periodA.kpi.averageItemsPerReceipt
                  .toFixed(2)
                  .replace(".", ",")}{" "}
                →{" "}
                {periodB.kpi.averageItemsPerReceipt
                  .toFixed(2)
                  .replace(".", ",")}
              </p>
            </div>
            <span
              className={
                comparison.deltas.averageItemsPerReceiptDiff >= 0
                  ? "delta-pill-pos"
                  : "delta-pill-neg"
              }
            >
              {formatSignedDiff(
                comparison.deltas.averageItemsPerReceiptDiff,
                2
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-[3px] border border-slate-200/80 bg-white/80 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Jam Sepi</p>
              <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums md:text-base">
                {quietA} → {quietB}
              </p>
            </div>
            <span className="rounded-[2px] bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              {quietSame ? "Stabil" : "Bergeser"}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
