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
import { CardCrosshairs } from "./card-crosshairs";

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
  const [detailOpen, setDetailOpen] = useState(false);

  const baselineLabel = comparison?.baselinePeriod ?? "";
  const revDelta = comparison?.deltas.totalRevenuePct ?? null;
  const receiptsDelta = comparison?.deltas.totalReceiptsPct ?? null;
  const basketDelta = comparison?.deltas.averageBasketValuePct ?? null;
  const itemsDelta = comparison?.deltas.averageItemsPerReceiptDiff ?? null;

  return (
    <motion.section
      aria-label="Ringkasan KPI"
      initial={animateIntro ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => setDetailOpen((v) => !v)}
      className="bento-card-dark relative flex h-full cursor-pointer flex-col justify-between p-4 md:p-6"
    >
      <CardCrosshairs />

      <div>
        <p className="text-xs font-medium text-[#A1A1AA] md:text-sm">
          Total Omzet
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 lg:justify-start lg:gap-3">
          <p className="font-mono-tech text-[26px] font-bold leading-none tracking-[-0.03em] text-white tabular-nums md:text-[34px]">
            <CountUpValue
              target={kpi.totalRevenue}
              format={formatCompactRupiah}
              animate={animateIntro}
            />
          </p>
          {revDelta !== null && (
            <span
              className={
                revDelta >= 0
                  ? "delta-pill-pos-dark px-2.5 py-1 text-[11px] md:text-xs"
                  : "delta-pill-neg-dark px-2.5 py-1 text-[11px] md:text-xs"
              }
            >
              {formatSignedPercent(revDelta, 1)}
            </span>
          )}
        </div>
      </div>

      <div>
        <div className="my-4 h-px bg-white/10 md:my-5" />

        <div className="grid grid-cols-3 gap-2 md:gap-4">
          <div>
            <p className="text-[11px] text-[#A1A1AA] md:text-xs">Struk</p>
            <p className="mt-1 font-mono-tech text-sm font-semibold text-white tabular-nums md:text-lg">
              {formatNumberId(kpi.totalReceipts)}
            </p>
            {receiptsDelta !== null && (
              <span
                className={
                  receiptsDelta >= 0
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {formatSignedPercent(receiptsDelta, 1)}
              </span>
            )}
          </div>

          <div className="border-l border-white/10 pl-2.5 md:pl-4">
            <p className="text-[11px] text-[#A1A1AA] md:text-xs">Rata-rata</p>
            <p className="mt-1 font-mono-tech text-sm font-semibold text-white tabular-nums md:text-lg">
              {formatShortRupiah(kpi.averageBasketValue, false)}
            </p>
            {basketDelta !== null && (
              <span
                className={
                  basketDelta >= 0
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {formatSignedPercent(basketDelta, 1)}
              </span>
            )}
          </div>

          <div className="border-l border-white/10 pl-2.5 md:pl-4">
            <p className="text-[11px] text-[#A1A1AA] md:text-xs">Item/Struk</p>
            <p className="mt-1 font-mono-tech text-sm font-semibold text-white tabular-nums md:text-lg">
              {kpi.averageItemsPerReceipt.toFixed(2).replace(".", ",")}
            </p>
            {itemsDelta !== null && (
              <span
                className={
                  itemsDelta >= 0
                    ? "delta-pill-pos-dark mt-1.5"
                    : "delta-pill-neg-dark mt-1.5"
                }
              >
                {formatSignedDiff(itemsDelta, 2)}
              </span>
            )}
          </div>
        </div>

        <AnimatePresence>
          {detailOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-1 rounded-[2px] border border-white/10 bg-white/[0.04] px-3 py-2 font-mono-tech text-[10.5px] text-[#D4D4D8] tabular-nums">
                <span>
                  {formatRupiah(kpi.totalRevenue)} ·{" "}
                  {formatNumberId(kpi.totalItemsSold)} item terjual
                </span>
                {baselineLabel && <span>vs {baselineLabel}</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
