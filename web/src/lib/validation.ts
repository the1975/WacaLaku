import { z } from "zod";
import type { AnalysisSummary } from "@/core";

export const MAX_REPORT_PAYLOAD_BYTES = 150 * 1024; // 150 KB

const cleaningSchema = z.object({
  rawRows: z.number().int().min(0),
  validRows: z.number().int().min(0),
  skippedRows: z.number().int().min(0),
  fillDownRows: z.number().int().min(0),
});

const kpiSchema = z.object({
  totalRevenue: z.number().finite().min(0),
  totalReceipts: z.number().int().min(0),
  averageBasketValue: z.number().finite().min(0),
  averageItemsPerReceipt: z.number().finite().min(0),
  totalItemsSold: z.number().int().min(0),
  uniqueMenuCount: z.number().int().min(0),
});

const hourlyItemSchema = z.object({
  hour: z.number().int().min(0).max(23),
  label: z.string().min(1).max(16),
  receiptCount: z.number().int().min(0),
  revenue: z.number().finite().min(0),
  isQuietHour: z.boolean(),
});

const quietWindowSchema = z.object({
  startHour: z.number().int().min(0).max(23),
  endHour: z.number().int().min(0).max(23),
  label: z.string().min(1).max(32),
});

const heatmapCellSchema = z.object({
  dayIndex: z.number().int().min(0).max(6),
  dayLabel: z.string().min(1).max(12),
  hour: z.number().int().min(0).max(23),
  receiptCount: z.number().int().min(0),
  revenue: z.number().finite().min(0),
});

const menuQuadrantSchema = z.enum(["Bintang", "Stabil", "Potensial", "Lambat"]);

const menuMatrixItemSchema = z.object({
  menuName: z.string().min(1).max(160),
  category: z.string().min(1).max(80),
  totalQty: z.number().int().min(0),
  totalRevenue: z.number().finite().min(0),
  avgUnitPrice: z.number().finite().min(0),
  quadrant: menuQuadrantSchema,
});

const strengthenBundleSchema = z.object({
  antecedent: z.string().min(1).max(160),
  consequent: z.string().min(1).max(160),
  pairCount: z.number().int().min(1),
  support: z.number().finite().min(0).max(1),
  confidence: z.number().finite().min(0).max(1),
  lift: z.number().finite().min(0),
  normalPrice: z.number().finite().min(0),
  defaultDiscountPct: z.number().int().min(0).max(90),
  promoPrice: z.number().finite().min(0),
});

const rescueBundleSchema = z.object({
  anchorItem: z.string().min(1).max(160),
  slowItem: z.string().min(1).max(160),
  slowQuadrant: menuQuadrantSchema,
  slowQty: z.number().int().min(0),
  normalPrice: z.number().finite().min(0),
  defaultDiscountPct: z.number().int().min(0).max(90),
  promoPrice: z.number().finite().min(0),
});

export const analysisSummarySchema: z.ZodType<AnalysisSummary> = z.object({
  periodLabel: z.string().trim().min(1).max(80),
  sourceFile: z.string().trim().min(1).max(180),
  cleaning: cleaningSchema,
  kpi: kpiSchema,
  timePattern: z.object({
    peakHour: z.number().int().min(0).max(23).nullable(),
    quietWindow: quietWindowSchema.nullable(),
    quietThreshold: z.number().finite().min(0),
    hourlyDistribution: z.array(hourlyItemSchema).max(24),
    heatmap: z.array(heatmapCellSchema).max(168),
  }),
  menuMatrix: z.object({
    medianQty: z.number().finite().min(0),
    medianPrice: z.number().finite().min(0),
    items: z.array(menuMatrixItemSchema).max(500),
  }),
  bundling: z.object({
    aprioriMinSupportUsed: z.number().finite().min(0).max(1),
    strengthen: z.array(strengthenBundleSchema).max(20),
    rescue: z.array(rescueBundleSchema).max(20),
  }),
});

export const saveReportSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Label minimal 2 karakter.")
    .max(80, "Label maksimal 80 karakter."),
  summary: analysisSummarySchema,
});

export const reportIdSchema = z.string().uuid("ID laporan tidak valid.");

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function isWithinPayloadLimit(rawBody: string): boolean {
  return getUtf8ByteLength(rawBody) <= MAX_REPORT_PAYLOAD_BYTES;
}
