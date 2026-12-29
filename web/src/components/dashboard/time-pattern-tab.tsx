"use client";

import { CardCrosshairs } from "./card-crosshairs";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, HelpCircle } from "lucide-react";
import type {
  AnalysisSummary,
  DailyActivityItem,
  HeatmapCell,
  MenuMatrixSummary,
  MenuQuadrant,
  TimePatternSummary,
} from "@/core";
import { formatRupiah } from "@/core";
import { formatNumberId, formatShortRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ForecastChartCard } from "./forecast-chart-card";

type ActivityView = "tahun" | "bulan" | "jam";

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
  "bg-[#F5F3FF]",
  "bg-[#C7D2FE]",
  "bg-[#818CF8]",
  "bg-[#7C3AED]",
] as const;

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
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
const MONTH_FULL = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

function getHeatLevel(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y || 2026, month: (m || 1) - 1, day: d || 1 };
}

function formatFullIndoDate(iso: string): string {
  const { year, month, day } = parseIsoDate(iso);
  const dt = new Date(Date.UTC(year, month, day));
  const dayIdx = (dt.getUTCDay() + 6) % 7;
  return `${DAY_NAMES[dayIdx]}, ${day} ${MONTH_SHORT[month]} ${year}`;
}

interface YearCalendarCell {
  iso: string;
  month: number;
  day: number;
}

function buildYearCalendar(year: number): {
  weeks: Array<Array<YearCalendarCell | null>>;
  monthMarkers: Array<{ month: number; col: number }>;
} {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const dec31 = new Date(Date.UTC(year, 11, 31));
  const startOffset = (jan1.getUTCDay() + 6) % 7;

  const flat: Array<YearCalendarCell | null> = [];
  for (let i = 0; i < startOffset; i += 1) flat.push(null);

  const cursor = new Date(jan1.getTime());
  while (cursor.getTime() <= dec31.getTime()) {
    const m = cursor.getUTCMonth();
    const d = cursor.getUTCDate();
    flat.push({ iso: toIsoDate(year, m, d), month: m, day: d });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  while (flat.length % 7 !== 0) flat.push(null);

  const weeks: Array<Array<YearCalendarCell | null>> = [];
  const monthMarkers: Array<{ month: number; col: number }> = [];
  const seenMonths = new Set<number>();

  for (let i = 0; i < flat.length; i += 7) {
    const col = i / 7;
    const week = flat.slice(i, i + 7);
    weeks.push(week);
    for (const cell of week) {
      if (cell && cell.day === 1 && !seenMonths.has(cell.month)) {
        seenMonths.add(cell.month);
        monthMarkers.push({ month: cell.month, col });
      }
    }
  }

  return { weeks, monthMarkers };
}

interface TimePatternTabProps {
  summary: AnalysisSummary;
  forecastHorizonDays: 7 | 14;
  onHorizonChange: (days: 7 | 14) => void;
}

export function TimePatternTab({
  summary,
  forecastHorizonDays,
  onHorizonChange,
}: TimePatternTabProps) {
  const { timePattern, menuMatrix } = summary;
  const dailyList = useMemo(
    () => timePattern.dailyActivity ?? [],
    [timePattern.dailyActivity]
  );
  const hasDailyData = dailyList.length > 0;

  const { dailyMap, maxDailyCount, years, defaultDate, latestYear, latestMonth } =
    useMemo(() => {
      const map = new Map<string, DailyActivityItem>();
      const yearSet = new Set<number>();
      let maxCount = 0;
      let peakIso = "";
      let lastIso = "";

      for (const item of dailyList) {
        map.set(item.date, item);
        const { year } = parseIsoDate(item.date);
        yearSet.add(year);
        if (item.receiptCount > maxCount) {
          maxCount = item.receiptCount;
          peakIso = item.date;
        }
        if (item.date > lastIso) lastIso = item.date;
      }

      const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
      const fallbackYear = new Date().getFullYear();
      const chosenYear = sortedYears[sortedYears.length - 1] ?? fallbackYear;
      const chosenMonth = lastIso ? parseIsoDate(lastIso).month : 0;

      return {
        dailyMap: map,
        maxDailyCount: maxCount,
        years: sortedYears.length > 0 ? sortedYears : [fallbackYear],
        defaultDate: peakIso || lastIso || toIsoDate(chosenYear, chosenMonth, 1),
        latestYear: chosenYear,
        latestMonth: chosenMonth,
      };
    }, [dailyList]);

  const [viewMode, setViewMode] = useState<ActivityView>(
    hasDailyData ? "tahun" : "jam"
  );
  const [selectedYear, setSelectedYear] = useState<number>(latestYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(latestMonth);
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [selectedHourCell, setSelectedHourCell] = useState<HeatmapCell | null>(
    null
  );
  const [activeFilter, setActiveFilter] = useState<"Semua" | MenuQuadrant>(
    "Semua"
  );
  const [matrixInfoOpen, setMatrixInfoOpen] = useState(false);

  const infoRef = useRef<HTMLDivElement>(null);
  const yearScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedYear(latestYear);
    setSelectedMonth(latestMonth);
    setSelectedDate(defaultDate);
    setViewMode(hasDailyData ? "tahun" : "jam");
  }, [latestYear, latestMonth, defaultDate, hasDailyData]);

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

  const { weeks, monthMarkers } = useMemo(
    () => buildYearCalendar(selectedYear),
    [selectedYear]
  );

  const activeDaysInYear = useMemo(() => {
    let count = 0;
    const prefix = `${selectedYear}-`;
    for (const [iso, item] of dailyMap.entries()) {
      if (iso.startsWith(prefix) && item.receiptCount > 0) count += 1;
    }
    return count;
  }, [dailyMap, selectedYear]);

  // Geser scroll kalender tahunan ke bulan pertama yang berisi data agar langsung terlihat di HP
  useEffect(() => {
    if (viewMode !== "tahun" || !yearScrollRef.current) return;
    const prefix = `${selectedYear}-`;
    let firstCol = -1;
    for (let col = 0; col < weeks.length; col += 1) {
      if (
        weeks[col].some(
          (cell) =>
            cell &&
            cell.iso.startsWith(prefix) &&
            (dailyMap.get(cell.iso)?.receiptCount ?? 0) > 0
        )
      ) {
        firstCol = col;
        break;
      }
    }
    if (firstCol > 2) {
      yearScrollRef.current.scrollLeft = Math.max(0, (firstCol - 2) * 14);
    } else {
      yearScrollRef.current.scrollLeft = 0;
    }
  }, [viewMode, selectedYear, weeks, dailyMap]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(selectedYear, selectedMonth, 1));
    const daysInMonth = new Date(
      Date.UTC(selectedYear, selectedMonth + 1, 0)
    ).getUTCDate();
    const startOffset = (firstDay.getUTCDay() + 6) % 7;

    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ iso: toIsoDate(selectedYear, selectedMonth, d), day: d });
    }
    return cells;
  }, [selectedYear, selectedMonth]);

  const { hours, cellMap, maxHourCount, peakCell } = useMemo(() => {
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
      cellMap: map,
      maxHourCount: max,
      peakCell: best,
    };
  }, [timePattern.heatmap]);

  const activeHourCell = selectedHourCell ?? peakCell;
  const activeDayDetail = dailyMap.get(selectedDate) ?? {
    date: selectedDate,
    receiptCount: 0,
    revenue: 0,
  };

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

  const shiftMonth = (delta: number) => {
    let nextM = selectedMonth + delta;
    let nextY = selectedYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setSelectedYear(nextY);
    setSelectedMonth(nextM);
  };

  return (
    <div className="space-y-3.5 md:space-y-4 lg:space-y-5">
      {/* Baris Atas: Jam Puncak/Sepi + Kalender Aktivitas */}
      <div className="grid grid-cols-1 gap-3.5 md:gap-4 lg:grid-cols-12 lg:items-stretch lg:gap-5">
        <section className="relative bento-card-dark grid grid-cols-2 divide-x divide-white/10 p-4 md:p-5 lg:col-span-4 lg:flex lg:flex-col lg:justify-between lg:divide-x-0 lg:divide-y">
      <CardCrosshairs />
          <div className="pr-3 lg:pb-4 lg:pr-0">
            <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
              Jam Puncak
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums md:text-3xl">
              {peakHourLabel}
            </p>
            <span className="mt-2 inline-flex rounded-[2px] bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 tabular-nums">
              {formatNumberId(peakHourReceipts)} struk
            </span>
          </div>

          <div className="pl-4 lg:pl-0 lg:pt-4">
            <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
              Jam Sepi
            </p>
            <p className="mt-1 text-xl font-bold tracking-tight text-brand-light tabular-nums md:text-2xl xl:text-3xl">
              {quietLabel}
            </p>
            <span className="mt-2 inline-flex rounded-[2px] bg-brand/25 px-2.5 py-0.5 text-[11px] font-semibold text-brand-light">
              Target Promo
            </span>
          </div>
        </section>

        {/* Kartu Kalender Aktivitas (Tahun ala GitHub / Bulan / Per Jam) */}
        <section className="relative bento-card flex flex-col justify-between p-4 md:p-5 lg:col-span-8">
      <CardCrosshairs />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#141519] md:text-base">
                  {viewMode === "jam"
                    ? "Heatmap Hari & Jam"
                    : "Kalender Aktivitas Transaksi"}
                </h2>
                {viewMode !== "jam" && hasDailyData && (
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {formatNumberId(activeDaysInYear)} hari aktif pada{" "}
                    {selectedYear}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {viewMode === "tahun" && years.length > 1 && (
                  <div className="inline-flex items-center gap-1 rounded-[2px] border border-slate-200/80 bg-slate-50 p-0.5">
                    {years.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setSelectedYear(y)}
                        className={cn(
                          "rounded-[2px] px-2 py-0.5 text-[11px] font-semibold transition tabular-nums",
                          selectedYear === y
                            ? "bg-white text-[#141519] shadow-sm"
                            : "text-slate-500 hover:text-[#141519]"
                        )}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                )}

                <div className="inline-flex items-center rounded-[2px] border border-slate-200/80 bg-slate-100/80 p-0.5">
                  {(
                    [
                      { id: "tahun", label: "Tahun" },
                      { id: "bulan", label: "Bulan" },
                      { id: "jam", label: "Per Jam" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setViewMode(opt.id)}
                      className={cn(
                        "rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition",
                        viewMode === opt.id
                          ? "bg-graphite text-white shadow-sm"
                          : "text-slate-600 hover:text-[#141519]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* MODE 1: KALENDER TAHUNAN ALA GITHUB */}
            {viewMode === "tahun" && (
              <div className="mt-3.5">
                {!hasDailyData ? (
                  <p className="rounded-[3px] bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                    Unggah ulang file CSV atau muat Data Demo untuk menampilkan
                    kalender harian.
                  </p>
                ) : (
                  <div
                    ref={yearScrollRef}
                    className="overflow-x-auto pb-2"
                    style={{ WebkitOverflowScrolling: "touch" }}
                  >
                    <div className="inline-flex items-start gap-2">
                      {/* Label Hari (Sen, Rab, Jum) */}
                      <div className="mt-5 grid grid-rows-7 gap-[3px] pr-1 text-[10px] font-medium text-slate-400">
                        {DAY_NAMES.map((d, idx) => (
                          <div
                            key={d}
                            className="flex h-[11px] items-center leading-none"
                          >
                            {idx === 0 || idx === 2 || idx === 4 ? d : ""}
                          </div>
                        ))}
                      </div>

                      <div>
                        {/* Label Bulan Jan..Des */}
                        <div
                          className="relative mb-1.5 h-3.5 text-[10px] font-medium text-slate-400"
                          style={{ width: weeks.length * 14 - 3 }}
                        >
                          {monthMarkers.map(({ month, col }) => (
                            <span
                              key={month}
                              className="absolute top-0 leading-none"
                              style={{ left: col * 14 }}
                            >
                              {MONTH_SHORT[month]}
                            </span>
                          ))}
                        </div>

                        {/* Grid 52-53 Minggu x 7 Hari */}
                        <div className="flex gap-[3px]">
                          {weeks.map((week, wIdx) => (
                            <div
                              key={wIdx}
                              className="grid grid-rows-7 gap-[3px]"
                            >
                              {week.map((cell, dIdx) => {
                                if (!cell) {
                                  return (
                                    <span
                                      key={`empty-${wIdx}-${dIdx}`}
                                      className="h-[11px] w-[11px]"
                                    />
                                  );
                                }
                                const entry = dailyMap.get(cell.iso);
                                const count = entry?.receiptCount ?? 0;
                                const level = getHeatLevel(
                                  count,
                                  maxDailyCount
                                );
                                const isSelected = selectedDate === cell.iso;

                                return (
                                  <button
                                    key={cell.iso}
                                    type="button"
                                    onClick={() => setSelectedDate(cell.iso)}
                                    onMouseEnter={() =>
                                      setSelectedDate(cell.iso)
                                    }
                                    title={`${formatFullIndoDate(cell.iso)}: ${count} struk`}
                                    aria-label={`${formatFullIndoDate(cell.iso)}, ${count} struk`}
                                    className={cn(
                                      "h-[11px] w-[11px] rounded-[2.5px] border border-slate-200/60 transition-colors",
                                      HEATMAP_LEVELS[level],
                                      level > 0 && "border-transparent",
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
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: KALENDER BULANAN PENUH */}
            {viewMode === "bulan" && (
              <div className="mt-3.5">
                {!hasDailyData ? (
                  <p className="rounded-[3px] bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                    Unggah ulang file CSV atau muat Data Demo untuk menampilkan
                    kalender bulanan.
                  </p>
                ) : (
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => shiftMonth(-1)}
                        aria-label="Bulan sebelumnya"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-50"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <span className="text-xs font-semibold text-[#141519] sm:text-sm">
                        {MONTH_FULL[selectedMonth]} {selectedYear}
                      </span>

                      <button
                        type="button"
                        onClick={() => shiftMonth(1)}
                        aria-label="Bulan berikutnya"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-50"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 text-center">
                      {DAY_NAMES.map((d) => (
                        <div
                          key={d}
                          className="pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400"
                        >
                          {d}
                        </div>
                      ))}

                      {monthCells.map((cell, idx) => {
                        if (!cell) {
                          return <div key={`pad-${idx}`} className="h-9" />;
                        }
                        const entry = dailyMap.get(cell.iso);
                        const count = entry?.receiptCount ?? 0;
                        const level = getHeatLevel(count, maxDailyCount);
                        const isSelected = selectedDate === cell.iso;

                        return (
                          <button
                            key={cell.iso}
                            type="button"
                            onClick={() => setSelectedDate(cell.iso)}
                            className={cn(
                              "flex h-9 flex-col items-center justify-center rounded-[2px] border text-xs font-semibold transition tabular-nums",
                              HEATMAP_LEVELS[level],
                              level === 0
                                ? "border-slate-200/70 text-slate-400"
                                : level >= 3
                                  ? "border-transparent text-white"
                                  : "border-indigo-200/60 text-[#141519]",
                              isSelected &&
                                "ring-2 ring-graphite ring-offset-1"
                            )}
                          >
                            <span>{cell.day}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 3: HEATMAP HARI & JAM (KOTAK PERSEGI RAPI) */}
            {viewMode === "jam" && (
              <div
                className="mt-3.5 overflow-x-auto pb-1.5"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <div className="inline-block min-w-max">
                  <div
                    className="grid items-center gap-1"
                    style={{
                      gridTemplateColumns: `28px repeat(${hours.length}, 20px)`,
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

                    {DAY_NAMES.map((dayLabel, dayIdx) => (
                      <div key={dayLabel} className="contents">
                        <div className="text-[11px] font-medium text-slate-500">
                          {dayLabel}
                        </div>
                        {hours.map((h) => {
                          const cell = cellMap.get(`${dayIdx}:${h}`);
                          const count = cell?.receiptCount ?? 0;
                          const level = getHeatLevel(count, maxHourCount);
                          const isSelected =
                            activeHourCell?.dayIndex === dayIdx &&
                            activeHourCell?.hour === h;

                          return (
                            <button
                              key={`${dayIdx}-${h}`}
                              type="button"
                              onMouseEnter={() =>
                                cell && setSelectedHourCell(cell)
                              }
                              onFocus={() => cell && setSelectedHourCell(cell)}
                              onClick={() => cell && setSelectedHourCell(cell)}
                              aria-label={`${dayLabel} jam ${String(h).padStart(2, "0")}:00, ${count} struk`}
                              className={cn(
                                "h-5 w-5 rounded-[4px] border border-slate-200/60 transition-colors",
                                HEATMAP_LEVELS[level],
                                level > 0 && "border-transparent",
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
            )}
          </div>

          {/* Legenda + Baris Detail Terpilih */}
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>
                {viewMode === "jam"
                  ? "Klik kotak untuk detail jam"
                  : "Klik tanggal untuk detail transaksi"}
              </span>
              <div className="flex items-center gap-1.5">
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

            {viewMode === "jam" ? (
              activeHourCell && (
                <div className="flex items-center justify-between rounded-[3px] bg-slate-100/80 px-3 py-2 text-xs text-slate-600 tabular-nums">
                  <span className="font-semibold text-[#141519]">
                    {activeHourCell.dayLabel},{" "}
                    {String(activeHourCell.hour).padStart(2, "0")}:00
                  </span>
                  <span>
                    {formatNumberId(activeHourCell.receiptCount)} struk ·{" "}
                    <strong className="text-[#141519]">
                      {formatShortRupiah(activeHourCell.revenue)}
                    </strong>
                  </span>
                </div>
              )
            ) : (
              hasDailyData && (
                <div className="flex items-center justify-between rounded-[3px] bg-slate-100/80 px-3 py-2 text-xs text-slate-600 tabular-nums">
                  <span className="font-semibold text-[#141519]">
                    {formatFullIndoDate(activeDayDetail.date)}
                  </span>
                  {activeDayDetail.receiptCount > 0 ? (
                    <span>
                      {formatNumberId(activeDayDetail.receiptCount)} struk ·{" "}
                      <strong className="text-[#141519]">
                        {formatShortRupiah(activeDayDetail.revenue)}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-slate-400">Tidak ada transaksi</span>
                  )}
                </div>
              )
            )}
          </div>
        </section>
      </div>

      {/* Baris Bawah: Menu Matrix */}
      <section className="relative bento-card p-4 md:p-6">
      <CardCrosshairs />
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-semibold text-[#141519] md:text-base">
              Menu Matrix
            </h2>
            <div ref={infoRef} className="relative">
              <button
                type="button"
                onClick={() => setMatrixInfoOpen((v) => !v)}
                onMouseEnter={() => setMatrixInfoOpen(true)}
                onMouseLeave={() => setMatrixInfoOpen(false)}
                aria-label="Penjelasan kuadran Menu Matrix"
                className="rounded-[2px] p-1 text-slate-400 transition hover:bg-slate-100 hover:text-graphite"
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
                    className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-[3px] border border-slate-200/80 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-bento-dark"
                  >
                    <p className="font-semibold text-[#141519]">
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
                    "rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition tabular-nums sm:px-3 sm:text-xs",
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

        {/* Mobile < 768px */}
        <div className="mt-3 divide-y divide-slate-200/70 md:hidden">
          {filteredMenu.map((item) => (
            <div
              key={item.menuName}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#141519]">
                  {item.menuName}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {item.category} · {formatNumberId(item.totalQty)}x
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs font-bold text-[#141519] tabular-nums">
                  {formatShortRupiah(item.totalRevenue)}
                </span>
                <span
                  className={cn(
                    "inline-flex rounded-[2px] px-2 py-0.5 text-[10px] font-semibold",
                    QUADRANT_BADGE_STYLES[item.quadrant]
                  )}
                >
                  {item.quadrant}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop >= 768px */}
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
                    <p className="font-semibold text-[#141519]">
                      {item.menuName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.category}
                    </p>
                  </td>
                  <td className="py-3 pr-3 text-right font-medium text-slate-700 tabular-nums">
                    {formatNumberId(item.totalQty)}
                  </td>
                  <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">
                    {formatRupiah(item.avgUnitPrice)}
                  </td>
                  <td className="py-3 pr-3 text-right font-semibold text-[#141519] tabular-nums">
                    {formatRupiah(item.totalRevenue)}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={cn(
                        "inline-flex rounded-[2px] px-2.5 py-0.5 text-[11px] font-semibold",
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
