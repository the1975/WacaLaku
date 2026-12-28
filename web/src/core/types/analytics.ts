export type RawRecord = Record<string, unknown>;

export interface ColumnMapping {
  receiptId: string;
  date: string;
  time: string;
  menuName: string;
  category?: string;
  qty: string;
  unitPrice: string;
  subtotal?: string;
}

export interface NormalizedTransactionRow {
  receiptId: string;
  date: string; // YYYY-MM-DD
  dayIndex: number; // 0 = Sen .. 6 = Min
  hour: number; // 0..23
  menuName: string;
  category: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export interface CleaningSummary {
  rawRows: number;
  validRows: number;
  skippedRows: number;
  fillDownRows: number;
}

export interface KpiSummary {
  totalRevenue: number;
  totalReceipts: number;
  averageBasketValue: number;
  averageItemsPerReceipt: number;
  totalItemsSold: number;
  uniqueMenuCount: number;
}

export interface HourlyDistributionItem {
  hour: number;
  label: string;
  receiptCount: number;
  revenue: number;
  isQuietHour: boolean;
}

export interface QuietWindow {
  startHour: number;
  endHour: number;
  label: string;
}

export interface HeatmapCell {
  dayIndex: number;
  dayLabel: string;
  hour: number;
  receiptCount: number;
  revenue: number;
}

export interface DailyActivityItem {
  date: string; // YYYY-MM-DD
  receiptCount: number;
  revenue: number;
}

export interface TimePatternSummary {
  peakHour: number | null;
  quietWindow: QuietWindow | null;
  quietThreshold: number;
  hourlyDistribution: HourlyDistributionItem[];
  heatmap: HeatmapCell[];
  dailyActivity?: DailyActivityItem[];
}

export type MenuQuadrant = "Bintang" | "Stabil" | "Potensial" | "Lambat";

export interface MenuMatrixItem {
  menuName: string;
  category: string;
  totalQty: number;
  totalRevenue: number;
  avgUnitPrice: number;
  quadrant: MenuQuadrant;
}

export interface MenuMatrixSummary {
  medianQty: number;
  medianPrice: number;
  items: MenuMatrixItem[];
}

export interface StrengthenBundle {
  antecedent: string;
  consequent: string;
  pairCount: number;
  support: number;
  confidence: number;
  lift: number;
  normalPrice: number;
  defaultDiscountPct: number;
  promoPrice: number;
}

export interface RescueBundle {
  anchorItem: string;
  slowItem: string;
  slowQuadrant: MenuQuadrant;
  slowQty: number;
  normalPrice: number;
  defaultDiscountPct: number;
  promoPrice: number;
}

export interface BundlingSummary {
  aprioriMinSupportUsed: number;
  strengthen: StrengthenBundle[];
  rescue: RescueBundle[];
}

export interface MenuOperationalStat {
  menuName: string;
  activeDays: number;
  avgDailyQty: number;
  weekdayAvgQty: number;
  weekendAvgQty: number;
  dailyQtyStdDev: number;
  dailyQtyCv: number;
  firstHalfQty: number;
  secondHalfQty: number;
  trendPct: number;
  dayOfWeekQty: number[]; // panjang 7 (Sen..Min)
  multiItemReceiptRatio: number;
  avgReceiptValueWithItem: number;
}

export interface OperationalDiagnostics {
  totalCalendarDays: number;
  activeOperatingDays: number;
  singleItemReceiptCount: number;
  singleItemReceiptRatio: number;
  weekdayAvgReceipts: number;
  weekendAvgReceipts: number;
  weekdayAvgRevenue: number;
  weekendAvgRevenue: number;
  weekdayAvgItemsPerReceipt: number;
  weekendAvgItemsPerReceipt: number;
  dailyRevenueMean: number;
  dailyRevenueCv: number;
  top3MenuRevenueShare: number;
  menuStats: MenuOperationalStat[];
}

export interface AnalysisSummary {
  periodLabel: string;
  sourceFile: string;
  cleaning: CleaningSummary;
  kpi: KpiSummary;
  timePattern: TimePatternSummary;
  menuMatrix: MenuMatrixSummary;
  bundling: BundlingSummary;
  diagnostics?: OperationalDiagnostics;
}

export interface ComparisonDeltas {
  totalRevenuePct: number;
  totalReceiptsPct: number;
  averageBasketValuePct: number;
  averageItemsPerReceiptDiff: number;
}

export interface ComparisonSummary {
  baselinePeriod: string;
  currentPeriod: string;
  deltas: ComparisonDeltas;
}
