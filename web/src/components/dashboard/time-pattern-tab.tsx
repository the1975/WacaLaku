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
import { formatNumberId } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUADRANT_FILTERS: Array<"Semua" | MenuQuadrant> = [
  "Semua",
  "Bintang",
  "Stabil",
  "Potensial",
  "Lambat",
];

const QUADRANT_BADGE_STYLES: Record<MenuQuadrant, string> = {
  Bintang: "bg-brand-soft text-brand border border-brand/25",
  Stabil: "bg-slate-100 text-graphite border border-slate-200",
  Potensial: "bg-indigo-50/70 text-indigo-700 border border-indigo-200/70",
  Lambat: "bg-rose-50 text-delta-neg border border-rose-200/80",
};

const HEATMAP_LEVELS = [
  "bg-slate-100/80 text-slate-400",
  "bg-[#EEF2FF] text-indigo-700",
  "bg-[#C7D2FE] text-indigo-900",
  "bg-[#818CF8] text-white",
  "bg-[#4F46E5] text-white",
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

  const { hours, days, cellMap, maxCount } = useMemo(() => {
    const hourSet = new Set<number>();
    const map = new Map<string, HeatmapCell>();
    let max = 0;

    for (const cell of timePattern.heatmap) {
      hourSet.add(cell.hour);
      map.set(`${cell.dayIndex}:${cell.hour}`, cell);
      if (cell.receiptCount > max) max = cell.receiptCount;
    }

    return {
      hours: Array.from(hourSet).sort((a, b) => a - b),
      days: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
      cellMap: map,
      maxCount: max,
    };
  }, [timePattern.heatmap]);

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

  return (
    <div className="space-y-5">
      {/* Heatmap Hari x Jam */}
      <section className="bento-card p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#181C24] sm:text-base">
            Heatmap Hari &amp; Jam
          </h2>

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>Sepi</span>
            <div className="flex items-center gap-1">
              {HEATMAP_LEVELS.map((cls, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "h-3 w-3 rounded-[4px] border border-slate-200/70",
                    cls.split(" ")[0]
                  )}
                />
              ))}
            </div>
            <span>Ramai</span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="min-w-[560px]">
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `44px repeat(${hours.length}, minmax(26px, 1fr))`,
              }}
            >
              <div />
              {hours.map((h) => (
                <div
                  key={h}
                  className="text-center text-[10px] font-medium text-slate-400 tabular-nums"
                >
                  {String(h).padStart(2, "0")}
                </div>
              ))}

              {days.map((dayLabel, dayIdx) => (
                <div key={dayLabel} className="contents">
                  <div className="flex items-center text-xs font-medium text-slate-600">
                    {dayLabel}
                  </div>
                  {hours.map((h) => {
                    const cell = cellMap.get(`${dayIdx}:${h}`);
                    const count = cell?.receiptCount ?? 0;
                    const level = getHeatLevel(count, maxCount);
                    const isSelected =
                      selectedCell?.dayIndex === dayIdx &&
                      selectedCell?.hour === h;

                    return (
                      <button
                        key={`${dayIdx}-${h}`}
                        type="button"
                        onMouseEnter={() => cell && setSelectedCell(cell)}
                        onFocus={() => cell && setSelectedCell(cell)}
                        onClick={() => cell && setSelectedCell(cell)}
                        aria-label={`${dayLabel} jam ${String(h).padStart(2, "0")}:00, ${count} struk`}
                        className={cn(
                          "flex h-7 items-center justify-center rounded-md text-[10px] font-semibold tabular-nums transition duration-150",
                          HEATMAP_LEVELS[level],
                          isSelected &&
                            "ring-2 ring-graphite ring-offset-1"
                        )}
                      >
                        {count > 0 ? count : ""}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex min-h-[28px] items-center justify-between rounded-xl bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 tabular-nums">
          {selectedCell ? (
            <>
              <span className="font-semibold text-[#181C24]">
                {selectedCell.dayLabel}, {String(selectedCell.hour).padStart(2, "0")}:00
              </span>
              <span>
                {formatNumberId(selectedCell.receiptCount)} struk ·{" "}
                <strong className="text-[#181C24]">
                  {formatRupiah(selectedCell.revenue)}
                </strong>
              </span>
            </>
          ) : (
            <span className="text-slate-400">
              Arahkan atau ketuk kotak jam untuk melihat detail struk dan omzet.
            </span>
          )}
        </div>
      </section>

      {/* Menu Matrix */}
      <section className="bento-card p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#181C24] sm:text-base">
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
                <HelpCircle className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {matrixInfoOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 top-full z-30 mt-2 w-64 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-xs leading-relaxed text-slate-600 shadow-bento-dark backdrop-blur-md"
                  >
                    <p className="font-semibold text-[#181C24]">
                      Batas Median Periode Ini
                    </p>
                    <p className="mt-1 tabular-nums">
                      Volume: <strong>{formatNumberId(menuMatrix.medianQty, 1)}</strong>{" "}
                      · Harga: <strong>{formatRupiah(menuMatrix.medianPrice)}</strong>
                    </p>
                    <p className="mt-1.5">
                      <strong>Bintang</strong> (laris &amp; mahal),{" "}
                      <strong>Stabil</strong> (laris &amp; terjangkau),{" "}
                      <strong>Potensial</strong> (jarang &amp; mahal),{" "}
                      <strong>Lambat</strong> (target bundling penyelamat).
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
                    "rounded-full px-3 py-1 text-xs font-semibold transition tabular-nums",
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

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-2.5 pr-4">Menu</th>
                <th className="pb-2.5 pr-4">Kategori</th>
                <th className="pb-2.5 pr-4 text-right">Terjual</th>
                <th className="pb-2.5 pr-4 text-right">Harga</th>
                <th className="pb-2.5 pr-4 text-right">Omzet</th>
                <th className="pb-2.5 text-right">Kuadran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMenu.map((item) => (
                <tr
                  key={item.menuName}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="py-3 pr-4 font-semibold text-[#181C24]">
                    {item.menuName}
                  </td>
                  <td className="py-3 pr-4 text-slate-500">{item.category}</td>
                  <td className="py-3 pr-4 text-right font-medium text-slate-700 tabular-nums">
                    {formatNumberId(item.totalQty)}
                  </td>
                  <td className="py-3 pr-4 text-right text-slate-600 tabular-nums">
                    {formatRupiah(item.avgUnitPrice)}
                  </td>
                  <td className="py-3 pr-4 text-right font-semibold text-[#181C24] tabular-nums">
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
