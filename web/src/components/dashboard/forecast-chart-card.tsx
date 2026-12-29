"use client";

import { CardCrosshairs } from "./card-crosshairs";
import { memo, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Sparkles, TrendingUp } from "lucide-react";
import type { AnalysisSummary } from "@/core";
import { buildCafeForecast, buildMenuForecast, formatRupiah } from "@/core";
import { formatNumberId, formatShortRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

function formatShortDate(iso: string): string {
  const parts = iso.split("-").map(Number);
  const m = (parts[1] || 1) - 1;
  const d = parts[2] || 1;
  return `${d} ${MONTH_SHORT[m] ?? ""}`;
}

interface ForecastChartRow {
  date: string;
  label: string;
  dayLabel: string;
  actual?: number;
  predicted?: number;
  lower?: number;
  bandSpan?: number;
  upper?: number;
  isForecast: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ForecastChartRow }>;
  unitMode: "receipts" | "revenue" | "qty";
}

function ForecastTooltip({ active, payload, unitMode }: CustomTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  const formatVal = (val: number) => {
    if (unitMode === "revenue") return formatRupiah(val);
    if (unitMode === "qty") return `${formatNumberId(val, 1)} porsi`;
    return `${formatNumberId(val)} struk`;
  };

  return (
    <div className="rounded-[3px] border border-slate-200/80 bg-white px-3 py-2 text-xs shadow-bento tabular-nums">
      <p className="font-semibold text-[#141519]">
        {row.dayLabel}, {row.label}
      </p>
      {!row.isForecast && row.actual !== undefined ? (
        <p className="mt-1 text-slate-600">
          Aktual:{" "}
          <strong className="text-[#141519]">{formatVal(row.actual)}</strong>
        </p>
      ) : (
        <div className="mt-1 space-y-0.5 text-slate-600">
          {row.predicted !== undefined && (
            <p>
              Proyeksi:{" "}
              <strong className="text-brand">{formatVal(row.predicted)}</strong>
            </p>
          )}
          {row.lower !== undefined && row.upper !== undefined && (
            <p className="text-[11px] text-slate-500">
              Kisaran: {formatVal(row.lower)} – {formatVal(row.upper)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface ForecastChartCardProps {
  summary: AnalysisSummary;
  horizonDays: 7 | 14;
  onHorizonChange: (days: 7 | 14) => void;
}

export const ForecastChartCard = memo(function ForecastChartCard({
  summary,
  horizonDays,
  onHorizonChange,
}: ForecastChartCardProps) {
  const [selectedTarget, setSelectedTarget] = useState<string>("__ALL__");
  const [metric, setMetric] = useState<"receipts" | "revenue">("receipts");

  const menuOptions = useMemo(
    () => summary.menuMatrix.items.map((m) => m.menuName),
    [summary.menuMatrix.items]
  );

  const safeTarget =
    selectedTarget === "__ALL__" || menuOptions.includes(selectedTarget)
      ? selectedTarget
      : "__ALL__";

  const cafeForecast = useMemo(
    () => buildCafeForecast(summary, horizonDays),
    [summary, horizonDays]
  );

  const menuForecast = useMemo(() => {
    if (safeTarget === "__ALL__") return null;
    return buildMenuForecast(summary, safeTarget, horizonDays);
  }, [summary, safeTarget, horizonDays]);

  const chartData = useMemo<ForecastChartRow[]>(() => {
    if (safeTarget !== "__ALL__" && menuForecast) {
      return menuForecast.points.map((pt) => ({
        date: pt.date,
        label: formatShortDate(pt.date),
        dayLabel: pt.dayLabel,
        predicted: pt.predictedQty,
        lower: pt.lowerQty,
        bandSpan: Math.max(0, pt.upperQty - pt.lowerQty),
        upper: pt.upperQty,
        isForecast: true,
      }));
    }

    const hist: ForecastChartRow[] = cafeForecast.historical.map((h) => ({
      date: h.date,
      label: formatShortDate(h.date),
      dayLabel: h.dayLabel,
      actual: metric === "revenue" ? h.revenue : h.receipts,
      isForecast: false,
    }));

    const proj: ForecastChartRow[] = cafeForecast.projected.map((p) => {
      const val = metric === "revenue" ? p.predictedRevenue : p.predictedReceipts;
      const low = metric === "revenue" ? p.lowerRevenue : p.lowerReceipts;
      const up = metric === "revenue" ? p.upperRevenue : p.upperReceipts;
      return {
        date: p.date,
        label: formatShortDate(p.date),
        dayLabel: p.dayLabel,
        predicted: val,
        lower: low,
        bandSpan: Math.max(0, up - low),
        upper: up,
        isForecast: true,
      };
    });

    // Sambungkan garis proyeksi dari titik aktual terakhir agar transisi mulus
    if (hist.length > 0 && proj.length > 0) {
      const last = hist[hist.length - 1];
      last.predicted = last.actual;
    }

    return [...hist, ...proj];
  }, [safeTarget, menuForecast, cafeForecast, metric]);

  const isMenuMode = safeTarget !== "__ALL__" && Boolean(menuForecast);
  const hasForecastData = chartData.length > 0;
  const isReliable = isMenuMode
    ? Boolean(menuForecast?.reliable)
    : cafeForecast.reliable;
  const confidenceNote = isMenuMode
    ? menuForecast?.confidenceNote ?? ""
    : cafeForecast.confidenceNote;

  const projectedTotalRevenue = useMemo(
    () =>
      cafeForecast.projected.reduce((acc, p) => acc + p.predictedRevenue, 0),
    [cafeForecast.projected]
  );
  const projectedTotalReceipts = useMemo(
    () =>
      cafeForecast.projected.reduce((acc, p) => acc + p.predictedReceipts, 0),
    [cafeForecast.projected]
  );

  return (
    <section className="relative bento-card p-4 md:p-6">
      <CardCrosshairs />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[#141519] md:text-base">
              Prediksi Permintaan {horizonDays} Hari ke Depan
            </h2>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[10px] font-semibold",
                isReliable
                  ? "bg-brand-soft text-brand"
                  : "bg-amber-50 text-amber-700 border border-amber-200/80"
              )}
            >
              {isReliable ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  <span>Pola Mingguan</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  <span>Indikasi Awal</span>
                </>
              )}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {confidenceNote ||
              "Proyeksi kapan penjualan ramai berdasarkan indeks hari (Sen–Min)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Total Kafe vs Per Menu */}
          <select
            aria-label="Pilih target prediksi"
            value={safeTarget}
            onChange={(e) => setSelectedTarget(e.target.value)}
            className="h-8 max-w-[190px] rounded-[3px] border border-slate-200/80 bg-white px-2.5 text-xs font-medium text-[#141519] outline-none transition focus:border-brand"
          >
            <option value="__ALL__">Semua Transaksi (Kafe)</option>
            {menuOptions.map((name) => (
              <option key={name} value={name}>
                Menu: {name}
              </option>
            ))}
          </select>

          {!isMenuMode && (
            <div className="inline-flex rounded-[2px] border border-slate-200/80 bg-slate-100/80 p-0.5">
              {(
                [
                  { id: "receipts", label: "Struk" },
                  { id: "revenue", label: "Omzet" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMetric(opt.id)}
                  className={cn(
                    "rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition",
                    metric === opt.id
                      ? "bg-white text-[#141519] shadow-sm"
                      : "text-slate-500 hover:text-[#141519]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex rounded-[2px] border border-slate-200/80 bg-slate-100/80 p-0.5">
            {([7, 14] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => onHorizonChange(days)}
                className={cn(
                  "rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition tabular-nums",
                  horizonDays === days
                    ? "bg-graphite text-white shadow-sm"
                    : "text-slate-600 hover:text-[#141519]"
                )}
              >
                {days}H
              </button>
            ))}
          </div>
        </div>
      </div>

      {!hasForecastData ? (
        <div className="mt-4 rounded-[3px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
          Data harian belum tersedia di laporan ini. Klik{" "}
          <strong className="text-[#141519]">Upload CSV</strong> atau muat ulang{" "}
          <strong className="text-[#141519]">Data Demo</strong> untuk melihat
          grafik proyeksi {horizonDays} hari ke depan.
        </div>
      ) : (
        <>
          {/* Ringkasan Proyeksi Singkat */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {isMenuMode && menuForecast ? (
              <>
                <div className="rounded-[3px] border border-slate-200/70 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-[11px] text-slate-500">
                    Estimasi Total ({horizonDays}H)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums">
                    ~{formatNumberId(menuForecast.projectedTotalQty)} porsi
                  </p>
                </div>
                <div className="rounded-[3px] border border-slate-200/70 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-[11px] text-slate-500">Rata-rata Harian</p>
                  <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums">
                    {formatNumberId(menuForecast.avgDailyQty, 1)} porsi/hari
                  </p>
                </div>
                <div className="col-span-2 rounded-[3px] border border-brand/20 bg-brand-soft/60 px-3 py-2.5 sm:col-span-1">
                  <p className="text-[11px] text-brand">Hari Paling Ramai</p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-[#141519]">
                    <TrendingUp className="h-3.5 w-3.5 text-brand" />
                    <span>{menuForecast.peakDayLabel ?? "—"}</span>
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-[3px] border border-slate-200/70 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-[11px] text-slate-500">
                    Estimasi Struk ({horizonDays}H)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums">
                    ~{formatNumberId(projectedTotalReceipts)} struk
                  </p>
                </div>
                <div className="rounded-[3px] border border-slate-200/70 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-[11px] text-slate-500">
                    Estimasi Omzet ({horizonDays}H)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#141519] tabular-nums">
                    ~{formatShortRupiah(projectedTotalRevenue)}
                  </p>
                </div>
                <div className="col-span-2 rounded-[3px] border border-brand/20 bg-brand-soft/60 px-3 py-2.5 sm:col-span-1">
                  <p className="text-[11px] text-brand">Prediksi Puncak</p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-[#141519] tabular-nums">
                    <TrendingUp className="h-3.5 w-3.5 text-brand" />
                    <span>
                      {cafeForecast.peakPredictedDate
                        ? `${cafeForecast.peakPredictedDayLabel}, ${formatShortDate(cafeForecast.peakPredictedDate)} (~${formatNumberId(cafeForecast.peakPredictedReceipts)})`
                        : "—"}
                    </span>
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Grafik Recharts */}
          <div className="mt-4 h-56 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) =>
                    !isMenuMode && metric === "revenue"
                      ? formatShortRupiah(v).replace("Rp ", "")
                      : String(v)
                  }
                />
                <Tooltip
                  content={
                    <ForecastTooltip
                      unitMode={isMenuMode ? "qty" : metric}
                    />
                  }
                />
                {/* Rentang Ketidakpastian (Lower transparan + Band di atasnya) */}
                <Area
                  type="monotone"
                  dataKey="lower"
                  stackId="band"
                  stroke="none"
                  fill="transparent"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="bandSpan"
                  stackId="band"
                  stroke="none"
                  fill="#7C3AED"
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
                {!isMenuMode && (
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="#141519"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: "#141519" }}
                    isAnimationActive={false}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="#7C3AED"
                  strokeWidth={2.2}
                  strokeDasharray="5 4"
                  dot={{ r: 2.5, fill: "#7C3AED", strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: "#7C3AED" }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              {!isMenuMode && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-graphite" />
                  Aktual
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-brand" />
                Proyeksi {horizonDays} Hari
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-sm bg-brand/20" />
                Kisaran Variasi
              </span>
            </div>
            <span>Belum termasuk faktor cuaca &amp; libur nasional</span>
          </div>
        </>
      )}
    </section>
  );
});
