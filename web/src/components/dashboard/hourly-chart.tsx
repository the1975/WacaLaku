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

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HourlyDistributionItem }>;
}

function HourlyTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/95 px-2.5 py-2 text-[11px] shadow-bento backdrop-blur-md tabular-nums sm:px-3 sm:text-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-[#181C24]">Jam {point.label}</span>
        <span
          className={
            point.isQuietHour
              ? "rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand"
              : "rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-graphite"
          }
        >
          {point.isQuietHour ? "Sepi" : "Ramai"}
        </span>
      </div>
      <p className="mt-1 text-slate-600">
        {formatNumberId(point.receiptCount)} struk
      </p>
      <p className="font-semibold text-[#181C24]">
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
        delay: animateIntro ? 0.16 : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="bento-card flex h-full flex-col p-3.5 md:p-4 lg:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold text-[#181C24] md:text-sm lg:text-base">
          Pola Jam Ramai &amp; Sepi
        </h2>
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 sm:gap-2.5 sm:text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2 py-0.5 sm:px-2.5 sm:py-1">
            <span className="h-2 w-2 rounded-full bg-graphite" />
            Ramai
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft/70 px-2 py-0.5 text-brand sm:px-2.5 sm:py-1">
            <span className="h-2 w-2 rounded-full bg-brand-bar" />
            {quietLegendLabel}
          </span>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto pb-1 lg:mt-4">
        <div className="h-[205px] min-w-[440px] md:h-[250px] md:min-w-0 lg:h-[285px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={hourlyDistribution}
              margin={{ top: 8, right: 4, left: -22, bottom: 2 }}
              barCategoryGap="26%"
            >
              <CartesianGrid
                vertical={false}
                stroke="#E2E8F0"
                strokeOpacity={0.7}
              />
              {startLabel && endLabel && (
                <ReferenceArea
                  x1={startLabel}
                  x2={endLabel}
                  fill="#EEF2FF"
                  fillOpacity={0.95}
                  stroke="#C7D2FE"
                  strokeOpacity={0.4}
                />
              )}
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
                content={<HourlyTooltip />}
              />
              <Bar
                dataKey="receiptCount"
                radius={[5, 5, 0, 0]}
                maxBarSize={22}
                isAnimationActive={animateIntro}
                animationDuration={450}
              >
                {hourlyDistribution.map((entry) => (
                  <Cell
                    key={entry.hour}
                    fill={entry.isQuietHour ? "#6366F1" : "#1F242D"}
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
