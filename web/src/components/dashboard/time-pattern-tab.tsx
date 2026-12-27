"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle } from "lucide-react";
import type {
  HeatmapCell,
  MenuMatrixSummary,
  MenuQuadrant,
  TimePatternSummary,
} from "@/core";
import { formatRupiah } from "@/core";
import { formatNumberId, formatShortRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUADRANT_FILTERS: Array<"Semua" | MenuQuadrant> = [
  "Semua",
  "Bintang",
  "Stabil",
  "Potensial",
  "Lambat",
];

const QUADRANT_BADGE_STYLES: Record<MenuQuadrant, string> = {
  Bintang: "bg-brand-soft text-brand border border-brand/20",
  Stabil: "bg-slate-100 text-graphite border border-slate-200",
  Potensial: "bg-indigo-50/70 text-indigo-700 border border-indigo-200/70",
  Lambat: "bg-rose-50 text-delta-neg border border-rose-200/80",
};

const HEATMAP_LEVELS = [
  "bg-slate-100/90",
  "bg-[#EEF2FF]",
  "bg-[#C7D2FE]",
  "bg-[#818CF8]",
  "bg-[#4F46E5]",
] as const;

function getHeatLevel(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

interface TimePatternTabProps {
  timePattern: TimePatternSummary;
  menuMatrix: MenuMatrixSummary;
}

export function TimePatternTab({
  timePattern,
  menuMatrix,
}: TimePatternTabProps) {
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);
  const [activeFilter, setActiveFilter] = useState<"Semua" | MenuQuadrant>(
    "Semua"
  );
  const [matrixInfoOpen, setMatrixInfoOpen] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matrixInfoOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
        setMatrixInfoOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [matrixInfoOpen]);

  const { hours, days, cellMap, maxCount, peakCell } = useMemo(() => {
    const hourSet = new Set<number>();
    const map = new Map<string, HeatmapCell>();
    let max = 0;
    let best: HeatmapCell | null = null;

    for (const cell of timePattern.heatmap) {
      hourSet.add(cell.hour);
      map.set(`${cell.dayIndex}:${cell.hour}`, cell);
      if (cell.receiptCount > max) {
        max = cell.receiptCount;
        best = cell;
      }
    }

    return {
      hours: Array.from(hourSet).sort((a, b) => a - b),
      days: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
      cellMap: map,
      maxCount: max,
      peakCell: best,
    };
  }, [timePattern.heatmap]);

  const activeCell = selectedCell ?? peakCell;

  const peakHourReceipts = useMemo(() => {
    if (timePattern.peakHour === null) return 0;
    return (
      timePattern.hourlyDistribution.find((h) => h.hour === timePattern.peakHour)
        ?.receiptCount ?? 0
    );
  }, [timePattern.hourlyDistribution, timePattern.peakHour]);

  const quadrantCounts = useMemo(() => {
    const counts: Record<"Semua" | MenuQuadrant, number> = {
      Semua: menuMatrix.items.length,
      Bintang: 0,
      Stabil: 0,
      Potensial: 0,
      Lambat: 0,
    };
    for (const item of menuMatrix.items) {
      counts[item.quadrant] += 1;
    }
    return counts;
  }, [menuMatrix.items]);

  const filteredMenu = useMemo(() => {
    if (activeFilter === "Semua") return menuMatrix.items;
    return menuMatrix.items.filter((item) => item.quadrant === activeFilter);
  }, [menuMatrix.items, activeFilter]);

  const peakHourLabel =
    timePattern.peakHour !== null
      ? `${String(timePattern.peakHour).padStart(2, "0")}:00`
      : "—";
  const quietLabel = timePattern.quietWindow?.label ?? "—";

  return (
    <div className="grid grid-cols-1 gap-3.5 md:gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
      {/* Kolom Kiri (5 kol di Desktop): Hero Jam Puncak/Sepi + Heatmap */}
      <div className="space-y-3.5 md:space-y-4 lg:col-span-5 lg:space-y-5">
        <section className="bento-card-dark grid grid-cols-2 divide-x divide-white/10 p-4 md:p-5">
          <div className="pr-3">
            <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
              Jam Puncak
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums md:text-3xl">
              {peakHourLabel}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 tabular-nums">
              {formatNumberId(peakHourReceipts)} struk
            </span>
          </div>

          <div className="pl-4">
            <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
              Jam Sepi
            </p>
            <p className="mt-1 text-xl font-bold tracking-tight text-brand-light tabular-nums md:text-2xl xl:text-3xl">
              {quietLabel}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-brand/25 px-2.5 py-0.5 text-[11px] font-semibold text-brand-light">
              Target Promo
            </span>
          </div>
        </section>

        <section className="bento-card p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#181C24] md:text-base">
              Heatmap Hari &amp; Jam
            </h2>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>Sepi</span>
              <div className="flex items-center gap-1">
                {HEATMAP_LEVELS.map((cls, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-2.5 w-2.5 rounded-[3px] border border-slate-200/70",
                      cls
                    )}
                  />
                ))}
              </div>
              <span>Ramai</span>
            </div>
          </div>

          <div className="mt-3.5 overflow-x-auto pb-1">
            <div className="min-w-[300px]">
              <div
                className="grid gap-1"
                style={{
                  gridTemplateColumns: `30px repeat(${hours.length}, minmax(14px, 1fr))`,
                }}
              >
                <div />
                {hours.map((h, idx) => (
                  <div
                    key={h}
                    className="text-center text-[10px] font-medium text-slate-400 tabular-nums"
                  >
                    {idx % 2 === 0 || hours.length <= 10
                      ? String(h).padStart(2, "0")
                      : ""}
                  </div>
                ))}

                {days.map((dayLabel, dayIdx) => (
                  <div key={dayLabel} className="contents">
                    <div className="flex items-center text-[11px] font-medium text-slate-500">
                      {dayLabel}
                    </div>
                    {hours.map((h) => {
                      const cell = cellMap.get(`${dayIdx}:${h}`);
                      const count = cell?.receiptCount ?? 0;
                      const level = getHeatLevel(count, maxCount);
                      const isSelected =
                        activeCell?.dayIndex === dayIdx &&
                        activeCell?.hour === h;

                      return (
                        <button
                          key={`${dayIdx}-${h}`}
                          type="button"
                          onMouseEnter={() => cell && setSelectedCell(cell)}
                          onFocus={() => cell && setSelectedCell(cell)}
                          onClick={() => cell && setSelectedCell(cell)}
                          aria-label={`${dayLabel} jam ${String(h).padStart(
                            2,
                            "0"
                          )}:00, ${count} struk`}
                          className={cn(
                            "aspect-square w-full rounded-[4px] transition duration-150 md:h-6 md:aspect-auto md:rounded-[5px]",
                            HEATMAP_LEVELS[level],
                            isSelected &&
                              "ring-2 ring-graphite ring-offset-1"
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {activeCell && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-slate-600 tabular-nums">
              <span className="font-semibold text-[#181C24]">
                {activeCell.dayLabel},{" "}
                {String(activeCell.hour).padStart(2, "0")}:00
              </span>
              <span>
                {formatNumberId(activeCell.receiptCount)} struk ·{" "}
                <strong className="text-[#181C24]">
                  {formatShortRupiah(activeCell.revenue)}
                </strong>
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Kolom Kanan (7 kol di Desktop): Menu Matrix */}
      <section className="bento-card p-4 md:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-semibold text-[#181C24] md:text-base">
              Menu Matrix
            </h2>
            <div ref={infoRef} className="relative">
              <button
                type="button"
                onClick={() => setMatrixInfoOpen((v) => !v)}
                onMouseEnter={() => setMatrixInfoOpen(true)}
                onMouseLeave={() => setMatrixInfoOpen(false)}
                aria-label="Penjelasan kuadran Menu Matrix"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-graphite"
              >
                <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              <AnimatePresence>
                {matrixInfoOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-600 shadow-bento-dark backdrop-blur-md"
                  >
                    <p className="font-semibold text-[#181C24]">
                      Batas Median Periode Ini
                    </p>
                    <p className="mt-1 tabular-nums">
                      Volume:{" "}
                      <strong>{formatNumberId(menuMatrix.medianQty, 1)}</strong>{" "}
                      · Harga:{" "}
                      <strong>{formatRupiah(menuMatrix.medianPrice)}</strong>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUADRANT_FILTERS.map((q) => {
              const active = activeFilter === q;
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => setActiveFilter(q)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold transition tabular-nums sm:px-3 sm:text-xs",
                    active
                      ? "bg-graphite text-white"
                      : "border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {q} ({quadrantCounts[q]})
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile < 768px: Daftar Kartu 2 Baris */}
        <div className="mt-3 divide-y divide-slate-200/70 md:hidden">
          {filteredMenu.map((item) => (
            <div
              key={item.menuName}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#181C24]">
                  {item.menuName}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {item.category} · {formatNumberId(item.totalQty)}x
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs font-bold text-[#181C24] tabular-nums">
                  {formatShortRupiah(item.totalRevenue)}
                </span>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    QUADRANT_BADGE_STYLES[item.quadrant]
                  )}
                >
                  {item.quadrant}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop >= 768px: Tabel 5 Kolom Ringkas */}
        <div className="mt-4 hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs lg:text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-2.5 pr-3">Menu</th>
                <th className="pb-2.5 pr-3 text-right">Terjual</th>
                <th className="pb-2.5 pr-3 text-right">Harga</th>
                <th className="pb-2.5 pr-3 text-right">Omzet</th>
                <th className="pb-2.5 text-right">Kuadran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMenu.map((item) => (
                <tr
                  key={item.menuName}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#181C24]">
                      {item.menuName}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.category}</p>
                  </td>
                  <td className="py-3 pr-3 text-right font-medium text-slate-700 tabular-nums">
                    {formatNumberId(item.totalQty)}
                  </td>
                  <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">
                    {formatRupiah(item.avgUnitPrice)}
                  </td>
                  <td className="py-3 pr-3 text-right font-semibold text-[#181C24] tabular-nums">
                    {formatRupiah(item.totalRevenue)}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        QUADRANT_BADGE_STYLES[item.quadrant]
                      )}
                    >
                      {item.quadrant}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
