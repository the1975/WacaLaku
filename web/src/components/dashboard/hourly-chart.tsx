"use client";

import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyDistributionItem, TimePatternSummary } from "@/core";
import { formatRupiah } from "@/core";
import { formatNumberId } from "@/lib/format";
import { CardCrosshairs } from "./card-crosshairs";

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HourlyDistributionItem }>;
}

function HourlyTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-[3px] border border-[#E4E4E7] bg-white px-2.5 py-2 text-[11px] shadow-bento tabular-nums sm:px-3 sm:text-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono-tech font-semibold text-[#141519]">
          Jam {point.label}
        </span>
        <span
          className={
            point.isQuietHour
              ? "rounded-[2px] border border-brand/35 bg-brand-soft px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-brand"
              : "rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-[#141519]"
          }
        >
          {point.isQuietHour ? "Sepi" : "Ramai"}
        </span>
      </div>
      <p className="mt-1 font-mono-tech text-[#52525B]">
        {formatNumberId(point.receiptCount)} struk
      </p>
      <p className="font-mono-tech font-semibold text-[#141519]">
        {formatRupiah(point.revenue)}
      </p>
    </div>
  );
}

interface HourlyChartProps {
  timePattern: TimePatternSummary;
  animateIntro: boolean;
}

export function HourlyChart({ timePattern, animateIntro }: HourlyChartProps) {
  const { hourlyDistribution, quietWindow } = timePattern;

  const startLabel = quietWindow
    ? hourlyDistribution.find((d) => d.hour === quietWindow.startHour)?.label
    : undefined;
  const endLabel = quietWindow
    ? hourlyDistribution.find((d) => d.hour === quietWindow.endHour)?.label
    : undefined;

  const quietLegendLabel = quietWindow
    ? `Sepi ${quietWindow.label.replace(/:00/g, "").replace("-", "–")}`
    : "Jam Sepi";

  return (
    <motion.section
      initial={animateIntro ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: animateIntro ? 0.12 : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="bento-card relative flex h-full flex-col justify-between p-4 md:p-6"
    >
      <CardCrosshairs />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-[-0.015em] text-[#141519] md:text-base">
          Pola Jam Ramai &amp; Sepi
        </h2>
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#52525B] sm:text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-2.5 py-1 text-[#141519]">
            <span className="h-2 w-2 rounded-[1.5px] bg-[#141519]" />
            Ramai
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-2.5 py-1 text-brand">
            <span className="h-2 w-2 rounded-[1.5px] bg-brand" />
            {quietLegendLabel}
          </span>
        </div>
      </div>

      <div className="mt-3.5 overflow-x-auto pb-1">
        <div className="h-[195px] min-w-[420px] md:h-[245px] md:min-w-0 lg:h-[215px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={hourlyDistribution}
              margin={{ top: 8, right: 4, left: -22, bottom: 2 }}
              barCategoryGap="30%"
            >
              <CartesianGrid
                vertical={false}
                stroke="#E4E4E7"
                strokeOpacity={0.85}
              />
              {startLabel && endLabel && (
                <ReferenceArea
                  x1={startLabel}
                  x2={endLabel}
                  fill="#F5F3FF"
                  fillOpacity={0.95}
                  stroke="#C4B5FD"
                  strokeDasharray="3 3"
                  strokeOpacity={0.75}
                />
              )}
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "#71717A",
                  fontSize: 10,
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                }}
                dy={5}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tick={{
                  fill: "#71717A",
                  fontSize: 10,
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                }}
              />
              <Tooltip
                cursor={{ fill: "rgba(124, 58, 237, 0.06)" }}
                content={<HourlyTooltip />}
              />
              <Bar
                dataKey="receiptCount"
                radius={[2, 2, 0, 0]}
                maxBarSize={20}
                isAnimationActive={animateIntro}
                animationDuration={450}
              >
                {hourlyDistribution.map((entry) => (
                  <Cell
                    key={entry.hour}
                    fill={entry.isQuietHour ? "#7C3AED" : "#141519"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.section>
  );
}
