"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ComparisonSummary, KpiSummary } from "@/core";
import { formatRupiah } from "@/core";
import {
  formatCompactRupiah,
  formatNumberId,
  formatShortRupiah,
  formatSignedDiff,
  formatSignedPercent,
} from "@/lib/format";

interface KpiCardItem {
  id: string;
  label: string;
  target: number;
  format: (value: number) => string;
  fullText: string;
  delta?: {
    text: string;
    isPositive: boolean;
    hint: string;
  };
}

function CountUpValue({
  target,
  format,
  animate,
}: {
  target: number;
  format: (value: number) => string;
  animate: boolean;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(animate && !reduced ? 0 : target);

  useEffect(() => {
    if (!animate || reduced) {
      setDisplay(target);
      return;
    }

    const duration = 450;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(target * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, animate, reduced]);

  return <>{format(display)}</>;
}

interface KpiRowProps {
  kpi: KpiSummary;
  comparison?: ComparisonSummary | null;
  animateIntro: boolean;
}

export function KpiRow({ kpi, comparison, animateIntro }: KpiRowProps) {
  const [openHintId, setOpenHintId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const baselineLabel = comparison?.baselinePeriod ?? "";

  const items: KpiCardItem[] = [
    {
      id: "revenue",
      label: "Total Omzet",
      target: kpi.totalRevenue,
      format: formatCompactRupiah,
      fullText: formatRupiah(kpi.totalRevenue),
      delta: comparison
        ? {
            text: formatSignedPercent(comparison.deltas.totalRevenuePct, 1),
            isPositive: comparison.deltas.totalRevenuePct >= 0,
            hint: `Dibanding ${baselineLabel}`,
          }
        : undefined,
    },
    {
      id: "receipts",
      label: "Total Struk",
      target: kpi.totalReceipts,
      format: (v) => formatNumberId(Math.round(v), 0),
      fullText: `${formatNumberId(kpi.totalReceipts, 0)} struk valid`,
      delta: comparison
        ? {
            text: formatSignedPercent(comparison.deltas.totalReceiptsPct, 1),
            isPositive: comparison.deltas.totalReceiptsPct >= 0,
            hint: `Dibanding ${baselineLabel}`,
          }
        : undefined,
    },
    {
      id: "basket",
      label: "Rata-rata Struk",
      target: kpi.averageBasketValue,
      format: (v) => formatRupiah(Math.round(v)),
      fullText: `${formatRupiah(kpi.averageBasketValue)} per struk`,
      delta: comparison
        ? {
            text: formatSignedPercent(
              comparison.deltas.averageBasketValuePct,
              1
            ),
            isPositive: comparison.deltas.averageBasketValuePct >= 0,
            hint: `Dibanding ${baselineLabel}`,
          }
        : undefined,
    },
    {
      id: "items",
      label: "Item per Struk",
      target: kpi.averageItemsPerReceipt,
      format: (v) => v.toFixed(2).replace(".", ","),
      fullText: `${formatNumberId(kpi.totalItemsSold, 0)} item terjual`,
      delta: comparison
        ? {
            text: formatSignedDiff(
              comparison.deltas.averageItemsPerReceiptDiff,
              2
            ),
            isPositive: comparison.deltas.averageItemsPerReceiptDiff >= 0,
            hint: `Selisih vs ${baselineLabel}`,
          }
        : undefined,
    },
  ];

  const [rev, receipts, basket, avgItems] = items;

  return (
    <>
      {/* Mobile < 768px: 1 Kartu Hero Graphite Gelap Terpadu */}
      <motion.section
        aria-label="Ringkasan KPI"
        initial={animateIntro ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => setMobileDetailOpen((v) => !v)}
        className="bento-card-dark cursor-pointer p-4 md:hidden"
      >
        <p className="text-xs font-medium text-slate-400">Total Omzet</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-[26px] font-bold leading-none tracking-tight text-white tabular-nums">
            <CountUpValue
              target={rev.target}
              format={rev.format}
              animate={animateIntro}
            />
          </p>
          {rev.delta && (
            <span
              className={
                rev.delta.isPositive
                  ? "delta-pill-pos-dark px-2.5 py-1 text-[11px]"
                  : "delta-pill-neg-dark px-2.5 py-1 text-[11px]"
              }
            >
              {rev.delta.text}
            </span>
          )}
        </div>

        <div className="my-3.5 h-px bg-white/10" />

        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-[11px] text-slate-400">Struk</p>
            <p className="mt-1 text-sm font-bold text-white tabular-nums">
              {formatNumberId(kpi.totalReceipts)}
            </p>
            {receipts.delta && (
              <span
                className={
                  receipts.delta.isPositive
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {receipts.delta.text}
              </span>
            )}
          </div>

          <div className="border-l border-white/10 pl-2.5">
            <p className="text-[11px] text-slate-400">Rata-rata</p>
            <p className="mt-1 text-sm font-bold text-white tabular-nums">
              {formatShortRupiah(kpi.averageBasketValue, false)}
            </p>
            {basket.delta && (
              <span
                className={
                  basket.delta.isPositive
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {basket.delta.text}
              </span>
            )}
          </div>

          <div className="border-l border-white/10 pl-2.5">
            <p className="text-[11px] text-slate-400">Item/Struk</p>
            <p className="mt-1 text-sm font-bold text-white tabular-nums">
              {kpi.averageItemsPerReceipt.toFixed(2).replace(".", ",")}
            </p>
            {avgItems.delta && (
              <span
                className={
                  avgItems.delta.isPositive
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {avgItems.delta.text}
              </span>
            )}
          </div>
        </div>

        <AnimatePresence>
          {mobileDetailOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex flex-wrap items-center justify-between gap-1 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] text-slate-300 tabular-nums">
                <span>Omzet penuh: {formatRupiah(kpi.totalRevenue)}</span>
                {baselineLabel && <span>vs {baselineLabel}</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Tablet & Desktop >= 768px: 4 Kartu Kaca Bento */}
      <section
        aria-label="Ringkasan KPI"
        className="hidden md:grid md:grid-cols-4 md:gap-3 lg:gap-4"
      >
        {items.map((item, index) => {
          const isOpen = openHintId === item.id;
          return (
            <motion.div
              key={item.id}
              initial={animateIntro ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: animateIntro ? index * 0.045 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              onMouseEnter={() => setOpenHintId(item.id)}
              onMouseLeave={() => setOpenHintId(null)}
              onClick={() =>
                setOpenHintId((prev) => (prev === item.id ? null : item.id))
              }
              className="bento-card relative cursor-pointer p-3.5 transition-colors duration-150 hover:border-slate-300/90 lg:p-5"
            >
              <p className="text-xs font-medium text-slate-500 lg:text-sm">
                {item.label}
              </p>
              <p className="mt-1 text-lg font-bold tracking-tight text-[#181C24] tabular-nums lg:mt-1.5 lg:text-2xl">
                <CountUpValue
                  target={item.target}
                  format={item.format}
                  animate={animateIntro}
                />
              </p>

              {item.delta && (
                <div className="mt-2 lg:mt-2.5">
                  <span
                    className={
                      item.delta.isPositive
                        ? "delta-pill-pos"
                        : "delta-pill-neg"
                    }
                  >
                    {item.delta.text}
                  </span>
                </div>
              )}

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.97 }}
                    transition={{ duration: 0.13 }}
                    className="pointer-events-none absolute left-2 right-2 top-full z-20 mt-1.5 rounded-xl border border-slate-200/80 bg-white/95 px-2.5 py-2 text-[11px] shadow-bento backdrop-blur-md"
                  >
                    <p className="font-semibold text-[#181C24] tabular-nums">
                      {item.fullText}
                    </p>
                    {item.delta && (
                      <p className="mt-0.5 text-slate-500">{item.delta.hint}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </section>
    </>
  );
}
