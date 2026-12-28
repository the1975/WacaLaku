import { roundTo } from "../ingestion/normalizer";
import type {
  AnalysisSummary,
  ComparisonSummary,
  MenuMatrixItem,
  MenuOperationalStat,
  MenuQuadrant,
} from "../types/analytics";

const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export type StrategyFocusMode = "stabilisasi" | "pertumbuhan" | "seimbang";
export type IndicatorStatus = "sehat" | "perhatian" | "kritis";
export type BreakEvenRiskLevel = "aman" | "waspada" | "berisiko" | "tidak_layak";
export type AbcClass = "A" | "B" | "C";
export type XyzClass = "X" | "Y" | "Z";
export type MenuLifecycleAction =
  | "prioritas_stok"
  | "stok_terukur"
  | "kurangi_stok"
  | "uji_coba_14_hari"
  | "kandidat_hapus";

export type RecommendationCategory =
  | "stabilisasi"
  | "pertumbuhan"
  | "operasional";

export type PromoStrategyMode =
  | "all_day_upsell"
  | "off_peak_happy_hour"
  | "rescue_addon"
  | "no_discount_highlight";

export type PromoChannelFormat = "kasir" | "poster" | "story";

export type PdfSectionId =
  | "kpi_overview"
  | "executive_diagnosis"
  | "bundling_breakeven"
  | "growth_stabilization"
  | "forecast_chart"
  | "stock_pruning"
  | "action_plan_risks";

export interface PdfSectionMeta {
  id: PdfSectionId;
  label: string;
  description: string;
  tier: "free" | "pro";
  defaultEnabled: boolean;
}

export const PDF_SECTION_CATALOG: readonly PdfSectionMeta[] = [
  {
    id: "kpi_overview",
    label: "Ringkasan KPI & Pola Jam",
    description: "4 metrik utama, distribusi jam sibuk/sepi, dan ringkasan periode.",
    tier: "free",
    defaultEnabled: true,
  },
  {
    id: "bundling_breakeven",
    label: "Rekomendasi Bundling & Menu Matrix",
    description: "Paket penguat, penyelamat, dan pemetaan kuadran menu.",
    tier: "free",
    defaultEnabled: true,
  },
  {
    id: "executive_diagnosis",
    label: "Diagnosis Eksekutif Konsultan",
    description: "Narasi kondisi kafe dan 5 indikator kesehatan bisnis otomatis.",
    tier: "pro",
    defaultEnabled: true,
  },
  {
    id: "growth_stabilization",
    label: "Strategi Stabilisasi, Pertumbuhan & Break-Even",
    description: "Strategi non-diskon (ambang belanja, FDC acara, retensi) & batas margin.",
    tier: "pro",
    defaultEnabled: true,
  },
  {
    id: "forecast_chart",
    label: "Proyeksi Permintaan 7–14 Hari",
    description: "Estimasi trafik dan omzet mendatang berbasis indeks harian.",
    tier: "pro",
    defaultEnabled: true,
  },
  {
    id: "stock_pruning",
    label: "Panduan Stok ABC-XYZ & Evaluasi Hapus Menu",
    description: "Target prep harian weekday/weekend, menu lambat, dan risiko Halo Effect.",
    tier: "pro",
    defaultEnabled: true,
  },
  {
    id: "action_plan_risks",
    label: "Rencana Aksi 14 Hari & Batasan Data",
    description: "Checklist eksekusi operasional dan matriks risiko bisnis.",
    tier: "pro",
    defaultEnabled: true,
  },
] as const;

export interface PdfExportSelection {
  sections: Record<PdfSectionId, boolean>;
  grossMarginPct: number;
  forecastHorizonDays: 7 | 14;
}

export function createDefaultPdfSelection(
  grossMarginPct = 50,
  forecastHorizonDays: 7 | 14 = 14
): PdfExportSelection {
  const sections = {} as Record<PdfSectionId, boolean>;
  for (const item of PDF_SECTION_CATALOG) {
    sections[item.id] = item.defaultEnabled;
  }
  return { sections, grossMarginPct, forecastHorizonDays };
}

export interface BreakEvenResult {
  discountPct: number;
  grossMarginPct: number;
  requiredVolumeLiftPct: number | null; // null berarti diskon >= margin (jual rugi)
  riskLevel: BreakEvenRiskLevel;
  summary: string;
}

export interface HealthIndicator {
  id: string;
  label: string;
  valueText: string;
  status: IndicatorStatus;
  insight: string;
}

export interface ForecastHistoricalPoint {
  date: string;
  dayLabel: string;
  receipts: number;
  revenue: number;
}

export interface ForecastProjectedPoint {
  date: string;
  dayLabel: string;
  predictedReceipts: number;
  lowerReceipts: number;
  upperReceipts: number;
  predictedRevenue: number;
  lowerRevenue: number;
  upperRevenue: number;
}

export interface CafeForecastSummary {
  reliable: boolean;
  operatingDaysUsed: number;
  horizonDays: number;
  confidenceNote: string;
  peakPredictedDate: string | null;
  peakPredictedDayLabel: string | null;
  peakPredictedReceipts: number;
  historical: ForecastHistoricalPoint[];
  projected: ForecastProjectedPoint[];
}

export interface MenuForecastPoint {
  date: string;
  dayLabel: string;
  predictedQty: number;
  lowerQty: number;
  upperQty: number;
}

export interface MenuForecastSummary {
  menuName: string;
  reliable: boolean;
  confidenceNote: string;
  avgDailyQty: number;
  projectedTotalQty: number;
  peakDayLabel: string | null;
  points: MenuForecastPoint[];
}

export interface MenuStockAdvice {
  menuName: string;
  category: string;
  quadrant: MenuQuadrant;
  totalQty: number;
  totalRevenue: number;
  revenueSharePct: number;
  abcClass: AbcClass;
  xyzClass: XyzClass;
  abcXyzCode: string;
  avgDailyQty: number;
  weekdayPrepTarget: number;
  weekendPrepTarget: number;
  trendPct: number;
  lifecycleAction: MenuLifecycleAction;
  actionLabel: string;
  reason: string;
  hasHaloSignal: boolean;
  risks: string[];
}

export interface StockAndMenuPlan {
  items: MenuStockAdvice[];
  priorityCount: number;
  measuredCount: number;
  reduceCount: number;
  rescueCount: number;
  pruneCandidates: MenuStockAdvice[];
}

export interface RecommendedMenuTarget {
  name: string;
  role: string;
}

export interface StrategicRecommendation {
  id: string;
  category: RecommendationCategory;
  title: string;
  theoryName: string;
  priority: "tinggi" | "sedang";
  dataEvidence: string;
  benefit: string;
  bestCondition: string;
  rationale: string;
  recommendedMenus: RecommendedMenuTarget[];
  executionSteps: string[];
  flexibleMoments?: string[];
  simulatedMetric?: {
    label: string;
    value: string;
    note: string;
  };
  risks: string[];
}

export interface ActionPlanPhase {
  phase: string;
  focus: string;
  tasks: string[];
}

export interface StrategyReport {
  focusMode: StrategyFocusMode;
  focusLabel: string;
  executiveSummary: string;
  assumptions: {
    grossMarginPct: number;
    horizonDays: 7 | 14;
    dataLimitations: string[];
  };
  indicators: HealthIndicator[];
  breakEvenTable: BreakEvenResult[];
  forecast: CafeForecastSummary;
  stockAndMenuPlan: StockAndMenuPlan;
  recommendations: StrategicRecommendation[];
  actionPlan14Days: ActionPlanPhase[];
}

export interface AdvisorOptions {
  grossMarginPct?: number;
  forecastHorizonDays?: 7 | 14;
  comparison?: ComparisonSummary | null;
}

export interface StrategicPromoInput {
  bundleType: "strengthen" | "rescue";
  primaryItem: string;
  secondaryItem: string;
  normalPrice: number;
  discountPct: number;
  promoPrice: number;
  grossMarginPct: number;
  strategyMode: PromoStrategyMode;
  channel: PromoChannelFormat;
  quietWindowLabel?: string | null;
  lift?: number;
  confidence?: number;
}

export interface StrategicPromoOutput {
  headline: string;
  copyText: string;
  theoryLabel: string;
  rationale: string;
  breakEven: BreakEvenResult;
  risks: string[];
}

function formatRp(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${rounded < 0 ? "-" : ""}Rp ${formatted}`;
}

function roundToNearest5000(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.max(5000, Math.round(value / 5000) * 5000);
}

function parseIsoUtc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

function formatIsoUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDayIndexUtc(dt: Date): number {
  return (dt.getUTCDay() + 6) % 7; // 0 = Sen .. 6 = Min
}

/**
 * Menghitung kenaikan volume minimal (%) agar total laba kotor tidak turun saat memberi diskon.
 * Rumus: d / (m - d) * 100%
 */
export function getPlainAbcLabel(abc: AbcClass): string {
  if (abc === "A") return "Utama";
  if (abc === "B") return "Penopang";
  return "Kecil";
}

export function getPlainXyzLabel(xyz: XyzClass): string {
  if (xyz === "X") return "Stabil";
  if (xyz === "Y") return "Musiman";
  return "Jarang";
}

export function getPlainStockProfile(abc: AbcClass, xyz: XyzClass): string {
  return `${getPlainAbcLabel(abc)} · ${getPlainXyzLabel(xyz)}`;
}

export function calculateBreakEvenLift(
  discountPct: number,
  grossMarginPct: number
): BreakEvenResult {
  const d = Math.max(0, roundTo(discountPct, 1));
  const m = Math.max(5, Math.min(95, roundTo(grossMarginPct, 1)));

  if (d <= 0) {
    return {
      discountPct: 0,
      grossMarginPct: m,
      requiredVolumeLiftPct: 0,
      riskLevel: "aman",
      summary: "Tanpa potongan harga; margin kotor per transaksi tetap utuh.",
    };
  }

  if (d >= m) {
    return {
      discountPct: d,
      grossMarginPct: m,
      requiredVolumeLiftPct: null,
      riskLevel: "tidak_layak",
      summary: `Diskon ${d}% menyamai atau melampaui estimasi margin ${m}% — berisiko rugi di setiap penjualan.`,
    };
  }

  const lift = roundTo((d / (m - d)) * 100, 1);
  let riskLevel: BreakEvenRiskLevel = "aman";
  let summary = `Butuh kenaikan volume sekitar +${lift}% agar laba kotor minimal tetap sama (margin ${m}%).`;

  if (lift > 50) {
    riskLevel = "berisiko";
    summary = `Target berat: volume harus naik minimal +${lift}% hanya untuk balik modal laba kotor pada margin ${m}%.`;
  } else if (lift > 25) {
    riskLevel = "waspada";
    summary = `Perlu tambahan volume +${lift}% agar total laba kotor tidak tergerus (estimasi margin ${m}%).`;
  }

  return {
    discountPct: d,
    grossMarginPct: m,
    requiredVolumeLiftPct: lift,
    riskLevel,
    summary,
  };
}

export function buildCafeForecast(
  summary: AnalysisSummary,
  horizonDays: 7 | 14 = 14
): CafeForecastSummary {
  const daily = summary.timePattern.dailyActivity ?? [];
  const operatingDaysUsed = daily.length;

  if (operatingDaysUsed === 0) {
    return {
      reliable: false,
      operatingDaysUsed: 0,
      horizonDays,
      confidenceNote:
        "Data tanggal harian belum tersedia di laporan ini. Unggah ulang CSV untuk menghasilkan proyeksi.",
      peakPredictedDate: null,
      peakPredictedDayLabel: null,
      peakPredictedReceipts: 0,
      historical: [],
      projected: [],
    };
  }

  const reliable = operatingDaysUsed >= 14;
  const confidenceNote = reliable
    ? `Dihitung dari ${operatingDaysUsed} hari aktif dengan pola musiman mingguan (Sen–Min) dan tren teredam.`
    : `Sampel baru ${operatingDaysUsed} hari aktif (< 14 hari / 2 siklus minggu). Gunakan proyeksi ini sebagai indikasi awal, bukan patokan stok penuh.`;

  const historical: ForecastHistoricalPoint[] = daily.slice(-21).map((item) => {
    const dt = parseIsoUtc(item.date);
    return {
      date: item.date,
      dayLabel: DAY_LABELS[getDayIndexUtc(dt)],
      receipts: item.receiptCount,
      revenue: item.revenue,
    };
  });

  const receiptsByDow: number[][] = [[], [], [], [], [], [], []];
  const revenueByDow: number[][] = [[], [], [], [], [], [], []];

  let totalReceipts = 0;
  let totalRevenue = 0;

  for (const item of daily) {
    const dt = parseIsoUtc(item.date);
    const dow = getDayIndexUtc(dt);
    receiptsByDow[dow].push(item.receiptCount);
    revenueByDow[dow].push(item.revenue);
    totalReceipts += item.receiptCount;
    totalRevenue += item.revenue;
  }

  const meanReceipts = totalReceipts / operatingDaysUsed;
  const meanRevenue = totalRevenue / operatingDaysUsed;

  const overallReceiptStd = Math.sqrt(
    daily.reduce((acc, d) => acc + (d.receiptCount - meanReceipts) ** 2, 0) /
      operatingDaysUsed
  );
  const overallRevenueStd = Math.sqrt(
    daily.reduce((acc, d) => acc + (d.revenue - meanRevenue) ** 2, 0) /
      operatingDaysUsed
  );

  // Damped trend dari paruh awal vs paruh akhir
  let trendRatio = 0;
  if (operatingDaysUsed >= 6) {
    const mid = Math.floor(operatingDaysUsed / 2);
    const firstAvg =
      daily.slice(0, mid).reduce((acc, d) => acc + d.receiptCount, 0) / mid;
    const secondAvg =
      daily.slice(mid).reduce((acc, d) => acc + d.receiptCount, 0) /
      (operatingDaysUsed - mid);
    if (firstAvg > 0) {
      const rawSlope = (secondAvg - firstAvg) / firstAvg;
      // Redam & batasi agar proyeksi tidak ekstrem
      trendRatio = Math.max(-0.12, Math.min(0.12, rawSlope * 0.4));
    }
  }

  const dowReceiptMean = receiptsByDow.map((arr) =>
    arr.length > 0
      ? arr.reduce((a, b) => a + b, 0) / arr.length
      : meanReceipts
  );
  const dowRevenueMean = revenueByDow.map((arr) =>
    arr.length > 0
      ? arr.reduce((a, b) => a + b, 0) / arr.length
      : meanRevenue
  );

  const dowReceiptStd = receiptsByDow.map((arr, idx) => {
    if (arr.length < 2) return overallReceiptStd * 0.75;
    const m = dowReceiptMean[idx];
    return Math.sqrt(
      arr.reduce((acc, v) => acc + (v - m) ** 2, 0) / arr.length
    );
  });
  const dowRevenueStd = revenueByDow.map((arr, idx) => {
    if (arr.length < 2) return overallRevenueStd * 0.75;
    const m = dowRevenueMean[idx];
    return Math.sqrt(
      arr.reduce((acc, v) => acc + (v - m) ** 2, 0) / arr.length
    );
  });

  const lastDate = parseIsoUtc(daily[daily.length - 1].date);
  const projected: ForecastProjectedPoint[] = [];

  let peakPredictedDate: string | null = null;
  let peakPredictedDayLabel: string | null = null;
  let peakPredictedReceipts = -1;

  for (let step = 1; step <= horizonDays; step += 1) {
    const nextDate = new Date(lastDate.getTime() + step * 86400000);
    const dow = getDayIndexUtc(nextDate);
    const iso = formatIsoUtc(nextDate);
    const dayLabel = DAY_LABELS[dow];

    const dampingFactor = 1 + trendRatio * (step / horizonDays);
    const predRec = Math.max(0, Math.round(dowReceiptMean[dow] * dampingFactor));
    const predRev = Math.max(0, Math.round(dowRevenueMean[dow] * dampingFactor));

    const recBand = Math.max(1, Math.round(dowReceiptStd[dow]));
    const revBand = Math.round(dowRevenueStd[dow]);

    projected.push({
      date: iso,
      dayLabel,
      predictedReceipts: predRec,
      lowerReceipts: Math.max(0, predRec - recBand),
      upperReceipts: predRec + recBand,
      predictedRevenue: predRev,
      lowerRevenue: Math.max(0, predRev - revBand),
      upperRevenue: predRev + revBand,
    });

    if (predRec > peakPredictedReceipts) {
      peakPredictedReceipts = predRec;
      peakPredictedDate = iso;
      peakPredictedDayLabel = dayLabel;
    }
  }

  return {
    reliable,
    operatingDaysUsed,
    horizonDays,
    confidenceNote,
    peakPredictedDate,
    peakPredictedDayLabel,
    peakPredictedReceipts: Math.max(0, peakPredictedReceipts),
    historical,
    projected,
  };
}

export function buildMenuForecast(
  summary: AnalysisSummary,
  menuName: string,
  horizonDays: 7 | 14 = 14
): MenuForecastSummary | null {
  const diag = summary.diagnostics;
  const daily = summary.timePattern.dailyActivity ?? [];
  if (!diag || daily.length === 0) return null;

  const stat = diag.menuStats.find((m) => m.menuName === menuName);
  if (!stat) return null;

  const reliable = diag.activeOperatingDays >= 14;
  const confidenceNote = reliable
    ? `Estimasi porsi harian ${menuName} berbasis pola hari (Sen–Min) dan tren paruh periode.`
    : `Sampel ${diag.activeOperatingDays} hari aktif masih singkat; gunakan batas atas–bawah sebagai kisaran prep.`;

  // Hitung berapa kali masing-masing hari muncul pada periode aktif
  const dowOccurrences = [0, 0, 0, 0, 0, 0, 0];
  for (const d of daily) {
    const dow = getDayIndexUtc(parseIsoUtc(d.date));
    dowOccurrences[dow] += 1;
  }

  const dowAvg = stat.dayOfWeekQty.map((qty, idx) =>
    dowOccurrences[idx] > 0 ? qty / dowOccurrences[idx] : stat.avgDailyQty
  );

  const dampedTrend = Math.max(-0.15, Math.min(0.15, (stat.trendPct / 100) * 0.35));
  const lastDate = parseIsoUtc(daily[daily.length - 1].date);

  const points: MenuForecastPoint[] = [];
  let projectedTotalQty = 0;
  let bestQty = -1;
  let peakDayLabel: string | null = null;

  for (let step = 1; step <= horizonDays; step += 1) {
    const nextDate = new Date(lastDate.getTime() + step * 86400000);
    const dow = getDayIndexUtc(nextDate);
    const dayLabel = DAY_LABELS[dow];
    const factor = 1 + dampedTrend * (step / horizonDays);
    const expected = Math.max(0, roundTo(dowAvg[dow] * factor, 1));
    const band = Math.max(0.5, roundTo(stat.dailyQtyStdDev * 0.8, 1));

    projectedTotalQty += expected;
    if (expected > bestQty) {
      bestQty = expected;
      peakDayLabel = dayLabel;
    }

    points.push({
      date: formatIsoUtc(nextDate),
      dayLabel,
      predictedQty: expected,
      lowerQty: Math.max(0, roundTo(expected - band, 1)),
      upperQty: roundTo(expected + band, 1),
    });
  }

  return {
    menuName,
    reliable,
    confidenceNote,
    avgDailyQty: stat.avgDailyQty,
    projectedTotalQty: Math.round(projectedTotalQty),
    peakDayLabel,
    points,
  };
}

function buildStockAndMenuPlan(summary: AnalysisSummary): StockAndMenuPlan {
  const totalRevenue = summary.kpi.totalRevenue;
  const abv = summary.kpi.averageBasketValue;
  const diag = summary.diagnostics;
  const operatingDays = Math.max(
    1,
    diag?.activeOperatingDays ?? summary.timePattern.dailyActivity?.length ?? 30
  );

  const statMap = new Map<string, MenuOperationalStat>();
  for (const st of diag?.menuStats ?? []) {
    statMap.set(st.menuName, st);
  }

  // Urutkan omzet tertinggi -> terendah untuk klasifikasi ABC (Pareto)
  const byRevenue = [...summary.menuMatrix.items].sort(
    (a, b) => b.totalRevenue - a.totalRevenue
  );

  const abcMap = new Map<string, AbcClass>();
  let cumulativeShare = 0;
  byRevenue.forEach((item, index) => {
    const share = totalRevenue > 0 ? item.totalRevenue / totalRevenue : 0;
    if (index === 0 || cumulativeShare < 0.75) {
      abcMap.set(item.menuName, "A");
    } else if (cumulativeShare < 0.92) {
      abcMap.set(item.menuName, "B");
    } else {
      abcMap.set(item.menuName, "C");
    }
    cumulativeShare += share;
  });

  const items: MenuStockAdvice[] = summary.menuMatrix.items.map(
    (item: MenuMatrixItem) => {
      const st = statMap.get(item.menuName);
      const revenueSharePct =
        totalRevenue > 0
          ? roundTo((item.totalRevenue / totalRevenue) * 100, 2)
          : 0;

      const avgDailyQty = st
        ? st.avgDailyQty
        : roundTo(item.totalQty / operatingDays, 2);
      const weekdayBase = st ? st.weekdayAvgQty : avgDailyQty;
      const weekendBase = st ? st.weekendAvgQty : avgDailyQty;
      const stdDev = st ? st.dailyQtyStdDev : avgDailyQty * 0.35;
      const cv = st ? st.dailyQtyCv : 0.6;
      const trendPct = st ? st.trendPct : 0;

      const abcClass = abcMap.get(item.menuName) ?? "C";
      const xyzClass: XyzClass = cv <= 0.5 ? "X" : cv <= 1.0 ? "Y" : "Z";
      const abcXyzCode = `${abcClass}-${xyzClass}`;

      // Faktor aman (service level) lebih tinggi untuk Kelas A, minimal untuk Kelas C
      const safetyFactor =
        abcClass === "A" ? 0.85 : abcClass === "B" ? 0.5 : 0.25;
      const weekdayPrepTarget =
        abcClass === "C" && avgDailyQty < 1
          ? Math.max(1, Math.ceil(weekdayBase))
          : Math.max(1, Math.ceil(weekdayBase + safetyFactor * stdDev));
      const weekendPrepTarget =
        abcClass === "C" && avgDailyQty < 1
          ? Math.max(1, Math.ceil(weekendBase))
          : Math.max(1, Math.ceil(weekendBase + safetyFactor * stdDev));

      // Deteksi sinyal Halo/Veto Effect (jarang laku, tapi sering muncul di struk rombongan bernilai tinggi)
      const hasHaloSignal = Boolean(
        st &&
          st.multiItemReceiptRatio >= 0.75 &&
          abv > 0 &&
          st.avgReceiptValueWithItem >= abv * 1.15
      );

      let lifecycleAction: MenuLifecycleAction;
      let actionLabel: string;
      let reason: string;
      const risks: string[] = [];

      const isSeverePruneCandidate =
        item.quadrant === "Lambat" &&
        abcClass === "C" &&
        revenueSharePct < 2.0 &&
        avgDailyQty < 1.5 &&
        trendPct <= 0;

      if (abcClass === "A") {
        lifecycleAction = "prioritas_stok";
        actionLabel = "Stok Penuh + Buffer";
        reason = `Menyumbang ${revenueSharePct}% omzet (${abcXyzCode}). Prioritaskan ketersediaan bahan terutama menjelang akhir pekan (target ~${weekendPrepTarget} porsi/hari).`;
        risks.push(
          "Kehabisan stok (stockout) pada menu Kelas A berdampak langsung pada penurunan omzet harian dan kepuasan pelanggan."
        );
      } else if (isSeverePruneCandidate) {
        lifecycleAction = "kandidat_hapus";
        actionLabel = "Kandidat Stop / Hapus";
        reason = `Kontribusi omzet sangat kecil (${revenueSharePct}%), rata-rata ${avgDailyQty.toFixed(1)} porsi/hari, dan tren periode ${trendPct <= 0 ? `${trendPct}% (tidak berkembang)` : "stagnan"}. Pertimbangkan hentikan pengadaan bahan khusus atau keluarkan dari daftar menu.`;
        if (hasHaloSignal) {
          risks.push(
            "Terdeteksi sinyal Halo/Veto Effect: menu ini sering dibeli dalam struk rombongan bernilai tinggi. Pastikan penghapusan tidak membuat rombongan batal mampir."
          );
        }
        risks.push(
          "Cek bahan bersama (shared ingredients): jika memakai bahan yang sama dengan menu Kelas A tanpa stok khusus, risiko waste rendah sehingga tidak mendesak dihapus."
        );
        risks.push(
          "Pastikan rendahnya penjualan bukan karena menu baru rilis di akhir periode atau sering kosong di dapur."
        );
      } else if (
        item.quadrant === "Potensial" ||
        (item.quadrant === "Lambat" && trendPct > -5)
      ) {
        lifecycleAction = "uji_coba_14_hari";
        actionLabel = "Uji Coba 14 Hari";
        reason =
          item.quadrant === "Potensial"
            ? `Harga jual tinggi namun volume baru ${avgDailyQty.toFixed(1)} porsi/hari. Dorong visibilitas di menu/kasir tanpa diskon dulu sebelum mengurangi stok.`
            : `Volume masih rendah (${avgDailyQty.toFixed(1)} porsi/hari), tapi belum menunjukkan penurunan tajam. Uji lewat add-on/bundling 14 hari sambil jaga prep minimal.`;
        risks.push(
          "Jangan menaikkan stok bahan di awal uji coba; tambah porsi hanya jika penjualan mingguan benar-benar naik."
        );
      } else if (abcClass === "C" || xyzClass === "Z") {
        lifecycleAction = "kurangi_stok";
        actionLabel = "Kurangi Stok / MTO";
        reason = `Permintaan kecil atau sporadis (${abcXyzCode}, rata-rata ${avgDailyQty.toFixed(1)} porsi/hari). Terapkan batas prep minimal (~${weekdayPrepTarget} porsi) atau buat saat dipesan (make-to-order).`;
        risks.push(
          "Pre-prep berlebihan pada menu Kelas C/Z meningkatkan risiko bahan kedaluwarsa (food waste)."
        );
      } else {
        lifecycleAction = "stok_terukur";
        actionLabel = "Stok Terukur";
        reason = `Menu penopang (${abcXyzCode}, ${revenueSharePct}% omzet). Bedakan prep hari kerja (~${weekdayPrepTarget} porsi) dan akhir pekan (~${weekendPrepTarget} porsi).`;
        risks.push(
          "Menyamakan takaran prep hari kerja dan akhir pekan sering memicu sisa bahan di hari sepi."
        );
      }

      return {
        menuName: item.menuName,
        category: item.category,
        quadrant: item.quadrant,
        totalQty: item.totalQty,
        totalRevenue: item.totalRevenue,
        revenueSharePct,
        abcClass,
        xyzClass,
        abcXyzCode,
        avgDailyQty,
        weekdayPrepTarget,
        weekendPrepTarget,
        trendPct,
        lifecycleAction,
        actionLabel,
        reason,
        hasHaloSignal,
        risks,
      };
    }
  );

  return {
    items,
    priorityCount: items.filter((i) => i.lifecycleAction === "prioritas_stok")
      .length,
    measuredCount: items.filter((i) => i.lifecycleAction === "stok_terukur")
      .length,
    reduceCount: items.filter((i) => i.lifecycleAction === "kurangi_stok")
      .length,
    rescueCount: items.filter((i) => i.lifecycleAction === "uji_coba_14_hari")
      .length,
    pruneCandidates: items.filter((i) => i.lifecycleAction === "kandidat_hapus"),
  };
}

export function buildStrategyReport(
  summary: AnalysisSummary,
  options: AdvisorOptions = {}
): StrategyReport {
  const grossMarginPct = Math.max(
    15,
    Math.min(85, options.grossMarginPct ?? 50)
  );
  const horizonDays: 7 | 14 = options.forecastHorizonDays ?? 14;
  const diag = summary.diagnostics;

  const dailyCv = diag?.dailyRevenueCv ?? 0;
  const singleItemRatio = diag?.singleItemReceiptRatio ?? 0;
  const fallbackTop3Share = (() => {
    if (summary.kpi.totalRevenue <= 0) return 0;
    const top3Rev = [...summary.menuMatrix.items]
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 3)
      .reduce((acc, m) => acc + m.totalRevenue, 0);
    return top3Rev / summary.kpi.totalRevenue;
  })();
  const top3Share = diag?.top3MenuRevenueShare ?? fallbackTop3Share;
  const wdRev = diag?.weekdayAvgRevenue ?? 0;
  const weRev = diag?.weekendAvgRevenue ?? 0;
  const weekendGapRatio = wdRev > 0 ? weRev / wdRev : 1;

  // 1. 5 Indikator Kesehatan Bisnis
  const indicators: HealthIndicator[] = [
    {
      id: "volatility",
      label: "Stabilitas Omzet Harian",
      valueText: diag ? `CV ${(dailyCv * 100).toFixed(0)}%` : "Perlu CSV Harian",
      status: !diag
        ? "perhatian"
        : dailyCv <= 0.25
          ? "sehat"
          : dailyCv <= 0.45
            ? "perhatian"
            : "kritis",
      insight: !diag
        ? "Unggah ulang CSV untuk mengukur fluktuasi harian."
        : dailyCv <= 0.25
          ? "Penjualan harian relatif stabil; ruang fokus lebih besar ke peningkatan nilai struk."
          : "Fluktuasi harian cukup tinggi; butuh strategi perataan trafik di hari lemah.",
    },
    {
      id: "single_item",
      label: "Rasio Struk 1-Item",
      valueText: diag
        ? `${(singleItemRatio * 100).toFixed(0)}%`
        : `${summary.kpi.averageItemsPerReceipt.toFixed(2)} item/struk`,
      status:
        singleItemRatio >= 0.55
          ? "kritis"
          : singleItemRatio >= 0.35
            ? "perhatian"
            : "sehat",
      insight:
        singleItemRatio >= 0.5
          ? "Lebih dari separuh pelanggan cuma beli 1 item — peluang besar menaikkan omzet lewat upsell/add-on tanpa cari trafik baru."
          : "Kombinasi pembelian per struk cukup baik; jaga konsistensi paket lintas kategori.",
    },
    {
      id: "pareto",
      label: "Konsentrasi Top-3 Menu",
      valueText: top3Share > 0 ? `${(top3Share * 100).toFixed(0)}% omzet` : "—",
      status:
        top3Share >= 0.6 ? "kritis" : top3Share >= 0.45 ? "perhatian" : "sehat",
      insight:
        top3Share >= 0.5
          ? "Ketergantungan tinggi pada 3 menu teratas. Jaga buffer stok utamanya sambil angkat menu penopang kedua."
          : "Kontribusi omzet tersebar cukup sehat di beberapa menu.",
    },
    {
      id: "weekday_weekend",
      label: "Rasio Akhir Pekan vs Kerja",
      valueText:
        wdRev > 0 && weRev > 0 ? `${weekendGapRatio.toFixed(2)}x` : "—",
      status:
        weekendGapRatio >= 1.45 || weekendGapRatio <= 0.65
          ? "perhatian"
          : "sehat",
      insight:
        weekendGapRatio >= 1.35
          ? "Akhir pekan jauh lebih ramai dari hari kerja; bedakan paket (solo/cepat di hari kerja, sharing di akhir pekan)."
          : "Performa hari kerja dan akhir pekan relatif berimbang.",
    },
    {
      id: "capacity",
      label: "Pola Jam Operasional",
      valueText: summary.timePattern.quietWindow
        ? `Sepi ${summary.timePattern.quietWindow.label}`
        : summary.timePattern.peakHour !== null
          ? `Puncak ${String(summary.timePattern.peakHour).padStart(2, "0")}:00`
          : "—",
      status: summary.timePattern.quietWindow ? "perhatian" : "sehat",
      insight: summary.timePattern.quietWindow
        ? `Ada jendela sepi di ${summary.timePattern.quietWindow.label} sementara puncak di ${String(summary.timePattern.peakHour ?? 0).padStart(2, "0")}:00.`
        : "Distribusi jam relatif merata tanpa jam sepi berkepanjangan.",
    },
  ];

  // 2. Tentukan Mode Fokus Utama (Stabilisasi vs Pertumbuhan vs Seimbang)
  let focusMode: StrategyFocusMode = "seimbang";
  let focusLabel = "Seimbang (Stabilisasi & Pertumbuhan)";
  if (dailyCv > 0.35 || weekendGapRatio >= 1.45 || top3Share >= 0.6) {
    focusMode = "stabilisasi";
    focusLabel = "Prioritas Stabilisasi Trafik & Portofolio";
  } else if (
    singleItemRatio >= 0.45 ||
    summary.kpi.averageItemsPerReceipt < 1.8
  ) {
    focusMode = "pertumbuhan";
    focusLabel = "Prioritas Pertumbuhan Nilai Struk (ABV)";
  }

  // 3. Proyeksi & Stok ABC-XYZ
  const forecast = buildCafeForecast(summary, horizonDays);
  const stockAndMenuPlan = buildStockAndMenuPlan(summary);

  // 4. Tabel Break-Even Volume Lift
  const breakEvenTable = [5, 10, 15, 20, 25].map((disc) =>
    calculateBreakEvenLift(disc, grossMarginPct)
  );

  // 5. Rekomendasi Strategis Kontekstual (Luas, Berbasis Teori, Kondisi & Menu Spesifik)
  const recommendations: StrategicRecommendation[] = [];
  const abv = summary.kpi.averageBasketValue;
  const goalThreshold = roundToNearest5000(abv * 1.25);
  const fdcLow = roundToNearest5000(abv * 1.15);
  const fdcHigh = roundToNearest5000(abv * 1.35);

  const allMenus = summary.menuMatrix.items;
  const potentialMenus = allMenus
    .filter((m) => m.quadrant === "Potensial")
    .slice(0, 3);
  const starMenus = allMenus
    .filter((m) => m.quadrant === "Bintang" || m.quadrant === "Stabil")
    .slice(0, 3);

  const isDrinkCategory = (cat: string) =>
    /kopi|coffee|minum|drink|tea|teh|non-kopi|latte/i.test(cat);
  const topDrink =
    allMenus.find((m) => isDrinkCategory(m.category)) ?? allMenus[0];
  const topFood =
    allMenus.find(
      (m) =>
        topDrink &&
        m.menuName !== topDrink.menuName &&
        m.category !== topDrink.category
    ) ?? allMenus[1];

  // Menu yang harganya paling pas untuk menutup selisih menuju ambang belanja
  const thresholdGap = Math.max(10000, goalThreshold - abv);
  const gapAddons = [...allMenus]
    .filter((m) => !topDrink || m.menuName !== topDrink.menuName)
    .sort(
      (a, b) =>
        Math.abs(a.avgUnitPrice - thresholdGap) -
        Math.abs(b.avgUnitPrice - thresholdGap)
    )
    .slice(0, 2);

  // Rekomendasi A: Goal-Gradient Effect (Ambang Belanja)
  const goalMenus: RecommendedMenuTarget[] = [];
  if (topDrink) {
    goalMenus.push({ name: topDrink.menuName, role: "Menu Pemicu Awal" });
  }
  gapAddons.forEach((m) => {
    goalMenus.push({
      name: m.menuName,
      role: `Penutup Selisih (${formatRp(m.avgUnitPrice)})`,
    });
  });

  recommendations.push({
    id: "goal_gradient_threshold",
    category: "pertumbuhan",
    title: "Terapkan Insentif Ambang Belanja (Tanpa Diskon Massal)",
    theoryName: "Goal-Gradient Effect",
    priority: singleItemRatio >= 0.45 ? "tinggi" : "sedang",
    dataEvidence: `Rata-rata struk saat ini ${formatRp(abv)} dengan ${summary.kpi.averageItemsPerReceipt.toFixed(2)} item/struk${diag ? ` (${(singleItemRatio * 100).toFixed(0)}% struk hanya 1 item)` : ""}.`,
    benefit:
      "Menaikkan nilai rata-rata belanja per struk (ABV) dan jumlah item terjual tanpa memotong harga dasar seluruh menu.",
    bestCondition:
      "Paling efektif saat trafik pelanggan sudah ada, tetapi banyak yang cuma beli 1 item atau total belanja per struk terasa mentok.",
    rationale:
      "Pelanggan cenderung rela menambah 1 item pelengkap ketika selisih menuju batas hadiah/benefit terasa dekat, sehingga omzet naik tanpa menurunkan harga dasar seluruh menu.",
    recommendedMenus: goalMenus,
    executionSteps: [
      `Pasang ambang belanja di kisaran ${formatRp(goalThreshold)} (~25% di atas rata-rata struk sekarang).`,
      "Berikan benefit bernilai tinggi bagi pembeli tapi murah bagi kafe (misalnya gratis upgrade ukuran, extra shot/topping, atau potongan nominal kecil pada item ke-2).",
      gapAddons[0]
        ? `Latih kasir menyebut selisihnya sambil menawarkan ${gapAddons[0].menuName} (misal: 'Tambah sedikit lagi pakai ${gapAddons[0].menuName}, langsung dapat benefit').`
        : "Latih kasir menyebut selisihnya saat transaksi hampir mencapai ambang (misal: 'Tambah Rp 10.000 lagi sudah dapat gratis upgrade').",
    ],
    simulatedMetric: {
      label: "Target Ambang Belanja",
      value: formatRp(goalThreshold),
      note: `Estimasi +20–25% di atas ABV (${formatRp(abv)})`,
    },
    risks: [
      "Jika ambang dipasang di bawah ABV saat ini, kafe hanya memberi hadiah cuma-cuma ke transaksi normal.",
      "Pastikan biaya bahan benefit tidak melampaui tambahan margin dari item kedua (HPP tidak tercatat di CSV).",
    ],
  });

  // Rekomendasi B: Demand Smoothing + Mekanisme FDC/Minimum Spend untuk Aktivasi/Event Fleksibel
  const quietText = summary.timePattern.quietWindow
    ? `jendela sepi ${summary.timePattern.quietWindow.label}`
    : "hari kerja yang lebih lengang";
  const fdcMenus: RecommendedMenuTarget[] = [];
  if (topDrink) {
    fdcMenus.push({ name: topDrink.menuName, role: "Minuman Paket Voucher" });
  }
  if (topFood) {
    fdcMenus.push({ name: topFood.menuName, role: "Camilan Paket Voucher" });
  }

  recommendations.push({
    id: "demand_smoothing_activation",
    category: "stabilisasi",
    title: "Aktivasi Slot Lengang dengan Mekanisme Voucher / Minimum Spend",
    theoryName: "Demand Smoothing & Two-Part Tariff (RevPASH)",
    priority:
      focusMode === "stabilisasi" || Boolean(summary.timePattern.quietWindow)
        ? "tinggi"
        : "sedang",
    dataEvidence: diag
      ? `Rata-rata omzet hari kerja ${formatRp(wdRev)} vs akhir pekan ${formatRp(weRev)} (CV harian ${(dailyCv * 100).toFixed(0)}%) dengan ${quietText}.`
      : `Terdeteksi ${quietText} yang masih memiliki ruang kapasitas kursi dan mesin.`,
    benefit:
      "Membantu menutup biaya tetap (sewa, listrik, gaji staf) saat jam/hari lengang sekaligus menjaga omzet per jam kursi tetap stabil.",
    bestCondition:
      "Cocok saat omzet hari kerja dan akhir pekan jomplang, fluktuasi harian tinggi, atau banyak kursi kosong di jam operasional tengah.",
    rationale:
      "Biaya tetap tetap berjalan meski kursi kosong. Mengisi kapasitas lengang lewat acara terkurasi dengan sistem tiket/FDC menjaga pendapatan per jam kursi (RevPASH) tanpa membakar margin lewat perang diskon.",
    recommendedMenus: fdcMenus,
    executionSteps: [
      `Jika mengadakan acara berdurasi 2–3 jam, gunakan sistem First Drink Charge (FDC) / voucher menu di kisaran ${formatRp(fdcLow)}–${formatRp(fdcHigh)} (1,15–1,35x ABV)${topDrink && topFood ? ` yang dapat ditukar paket ${topDrink.menuName} + ${topFood.menuName}` : ""}.`,
      "Pilih jadwal pada hari/jam lengang agar tidak mengganggu perputaran meja pelanggan reguler di jam puncak.",
      "Ukur efektivitasnya lewat kenaikan total struk dan perbandingan omzet sebelum vs sesudah periode di tab Bandingkan.",
    ],
    flexibleMoments: [
      "Pertemuan komunitas lokal / hobi (lari, buku, board game, fotografi)",
      "Workshop ringan atau sesi kolaborasi bersama UMKM / kreator sekitar",
      "Live acoustic skala kecil pada malam hari kerja yang sepi",
      "Nonton bareng (olahraga / turnamen) sesuai momentum kalender lokal",
    ],
    simulatedMetric: {
      label: "Kisaran FDC / Tiket Acara",
      value: `${formatRp(fdcLow)}–${formatRp(fdcHigh)}`,
      note: "Termasuk voucher menu agar pendapatan per kursi aman",
    },
    risks: [
      "Tanpa minimum spend/FDC yang jelas, pengunjung acara bisa menempati kursi 2–3 jam hanya dengan 1 pesanan murah (menurunkan RevPASH).",
      "Khusus acara nonton bareng siaran olahraga/turnamen, wajib memperhatikan risiko izin/lisensi hak siar komersial.",
      "Jika lokasi sekitar memang minim trafik di jam sepi, aktivasi komunitas lebih disarankan daripada sekadar memasang banner diskon pasif.",
    ],
  });

  // Rekomendasi C: Retensi & Habit Loop
  const retentionMenus: RecommendedMenuTarget[] = starMenus
    .slice(0, 2)
    .map((m) => ({
      name: m.menuName,
      role: "Menu Program Stempel",
    }));

  recommendations.push({
    id: "retention_habit_loop",
    category: "stabilisasi",
    title: "Bangun Kunjungan Berulang (Retensi) pada Menu Andalan",
    theoryName: "Repeat Purchase Economics & Habit Loop",
    priority: dailyCv > 0.3 || weekendGapRatio >= 1.35 ? "tinggi" : "sedang",
    dataEvidence:
      starMenus.length > 0
        ? `Menu andalan seperti ${starMenus.slice(0, 2).map((m) => m.menuName).join(" & ")} menjadi penarik kunjungan utama (${(top3Share * 100).toFixed(0)}% omzet di top-3 menu).`
        : `Total ${summary.kpi.totalReceipts} struk tercatat pada periode ${summary.periodLabel}.`,
    benefit:
      "Menjaga arus kas lebih terprediksi dari kunjungan pelanggan rutin dengan biaya promosi yang umumnya jauh lebih hemat dibanding terus beriklan mencari pelanggan baru.",
    bestCondition:
      "Cocok saat kafe sudah punya menu favorit yang jelas, tetapi kunjungan hari kerja (Senin–Kamis) masih naik-turun.",
    rationale:
      "Menjaga arus kas tetap stabil umumnya lebih murah lewat kunjungan berulang pelanggan lama daripada terus-menerus membeli iklan untuk mencari pelanggan baru.",
    recommendedMenus: retentionMenus,
    executionSteps: [
      `Gunakan kartu stempel sederhana (fisik/WhatsApp) khusus pembelian ${starMenus[0]?.menuName ?? "menu andalan"} dengan rasio aman, misalnya beli 7–8 gratis 1 (diskon efektif ~11–12% yang hanya keluar jika pelanggan kembali).`,
      "Untuk menstabilkan hari kerja, berikan stempel ganda khusus transaksi Senin–Kamis atau paket langganan kopi mingguan untuk pekerja/mahasiswa sekitar.",
    ],
    risks: [
      "Ambang penukaran terlalu rendah (misal beli 3 gratis 1 = diskon efektif 25%) akan langsung menekan margin kotor.",
      "Tanpa pencatatan sederhana di kasir, program loyalitas mudah terhenti di tengah jalan.",
    ],
  });

  // Rekomendasi D: Menu Psychology tanpa diskon untuk kuadran Potensial
  if (potentialMenus.length > 0) {
    recommendations.push({
      id: "menu_psychology_potential",
      category: "pertumbuhan",
      title: "Angkat Menu Kuadran Potensial Tanpa Potong Harga",
      theoryName: "Menu Psychology & Suggestive Selling",
      priority: "sedang",
      dataEvidence: `Ada ${potentialMenus.length} menu berharga di atas median (${formatRp(summary.menuMatrix.medianPrice)}) namun volumenya masih di bawah median, antara lain: ${potentialMenus.map((m) => m.menuName).join(", ")}.`,
      benefit:
        "Mendorong penjualan menu bernilai jual tinggi sehingga kontribusi laba per porsi meningkat tanpa perlu memberi diskon.",
      bestCondition:
        "Ideal saat ada menu premium/andalan yang harganya sudah baik tetapi penjualannya tertinggal karena kurang terlihat di daftar menu atau jarang ditawarkan kasir.",
      rationale:
        "Menu Potensial umumnya memiliki kontribusi rupiah per porsi yang baik. Masalahnya sering bukan harga terlalu mahal, melainkan kurang terlihat atau kurang direkomendasikan di kasir.",
      recommendedMenus: potentialMenus.map((m) => ({
        name: m.menuName,
        role: `Sorot di Menu (${formatRp(m.avgUnitPrice)})`,
      })),
      executionSteps: [
        `Posisikan ${potentialMenus[0].menuName} di kotak sorotan buku menu dengan label 'Rekomendasi Barista' dan foto paling jelas.`,
        "Berikan deskripsi rasa singkat yang konkret (tekstur, aroma, tingkat manis) agar pembeli berani mencoba tanpa harus didiskon.",
        "Gunakan teknik Good-Better-Best (menempatkannya di samping menu standar sebagai opsi upgrade rasa).",
      ],
      risks: [
        "Jika setelah 2 minggu disorot volumenya tetap rendah, lakukan uji rasa dan bandingkan dengan kompetitor sekitar sebelum memutuskan promosi harga.",
      ],
    });
  }

  // Rekomendasi E: Manajemen Antrean Jam Puncak (Theory of Constraints)
  if (summary.timePattern.peakHour !== null) {
    const peakLabel = `${String(summary.timePattern.peakHour).padStart(2, "0")}:00`;
    const peakMenus: RecommendedMenuTarget[] = [];
    if (topFood) {
      peakMenus.push({ name: topFood.menuName, role: "Upsell Siap Saji" });
    }
    if (topDrink) {
      peakMenus.push({ name: topDrink.menuName, role: "Prep Sebelum Puncak" });
    }

    recommendations.push({
      id: "peak_hour_throughput",
      category: "operasional",
      title: `Jaga Kecepatan Layanan & Upsell Cepat di Jam Puncak (${peakLabel})`,
      theoryName: "Theory of Constraints (Manajemen Antrean)",
      priority: "sedang",
      dataEvidence: `Jam tersibuk terjadi pukul ${peakLabel}. Di jam puncak, hambatan utama omzet umumnya kapasitas racik/antrean, bukan kurangnya diskon.`,
      benefit:
        "Mempercepat antrean, mencegah calon pelanggan batal masuk (balking), dan tetap menambah omzet per struk lewat item siap saji.",
      bestCondition:
        "Sangat penting saat pesanan menumpuk di jam sibuk hingga barista/dapur kewalahan dan waktu tunggu pelanggan mulai panjang.",
      rationale:
        "Memberi diskon di jam ramai justru mengkanibalisasi margin dan memperpanjang antrean hingga calon pembeli batal masuk (balking). Fokus jam puncak adalah mempercepat output dan menambah item siap saji.",
      recommendedMenus: peakMenus,
      executionSteps: [
        `Hindari promo diskon di jam puncak; alihkan ke upsell menu cepat/siap saji seperti ${topFood?.menuName ?? "pastry/camilan di etalase kasir"} yang tidak menambah beban kerja barista.`,
        `Lakukan persiapan bahan (mise en place) untuk ${topDrink?.menuName ?? "menu Kelas A"} 30 menit sebelum pukul ${peakLabel}.`,
      ],
      risks: [
        "Menawarkan menu upsell yang butuh waktu masak/racik lama di jam puncak justru memperlambat seluruh antrean.",
      ],
    });
  }

  // 6. Executive Diagnosis Narasi Otomatis
  const summaryParts: string[] = [];
  summaryParts.push(
    `Pada periode ${summary.periodLabel}, tercatat ${summary.kpi.totalReceipts} struk dengan total omzet ${formatRp(summary.kpi.totalRevenue)} dan rata-rata nilai struk ${formatRp(abv)} (${summary.kpi.averageItemsPerReceipt.toFixed(2)} item/struk).`
  );
  if (diag) {
    summaryParts.push(
      `Sebanyak ${(singleItemRatio * 100).toFixed(0)}% transaksi hanya berisi 1 item dan 3 menu teratas menyumbang ${(top3Share * 100).toFixed(0)}% omzet, dengan fluktuasi omzet harian sebesar ${(dailyCv * 100).toFixed(0)}%.`
    );
  }
  if (stockAndMenuPlan.pruneCandidates.length > 0) {
    summaryParts.push(
      `Dari pemetaan stok ABC-XYZ, terdapat ${stockAndMenuPlan.priorityCount} menu prioritas stok penuh dan ${stockAndMenuPlan.pruneCandidates.length} menu lambat tanpa perkembangan yang layak dievaluasi untuk penghentian stok.`
    );
  } else {
    summaryParts.push(
      `Dari pemetaan stok ABC-XYZ, terdapat ${stockAndMenuPlan.priorityCount} menu prioritas stok penuh dan ${stockAndMenuPlan.rescueCount} menu yang disarankan masuk uji coba 14 hari.`
    );
  }
  summaryParts.push(
    `Fokus strategi utama periode berikutnya: ${focusLabel.toLowerCase()}.`
  );

  // 7. Rencana Eksekusi 14 Hari
  const actionPlan14Days: ActionPlanPhase[] = [
    {
      phase: "Hari 1–3 · Persiapan & Guardrail",
      focus: "Verifikasi HPP, atur ulang prep stok, dan briefing kasir",
      tasks: [
        `Cek ulang HPP nyata untuk menu target promo agar margin tetap aman (simulasi saat ini memakai asumsi margin ${grossMarginPct}%).`,
        "Pisahkan daftar prep harian: stok penuh untuk Kelas A dan batas minimal/make-to-order untuk Kelas C-Z.",
        "Pilih maksimal 1–2 strategi sekaligus (misal 1 paket upsell kasir + 1 ambang belanja) agar kasir dan pelanggan tidak bingung.",
      ],
    },
    {
      phase: "Hari 4–10 · Eksekusi & Pantau Stok",
      focus: "Jalankan strategi dan catat sisa bahan harian",
      tasks: [
        "Terapkan skrip penawaran halus di kasir saat jam normal dan upsell siap saji saat jam puncak.",
        "Pantau menu kandidat uji coba/hapus: catat apakah ada bahan terbuang atau keluhan rasa.",
        "Jika menjalankan aktivasi/event di slot lengang, gunakan mekanisme voucher/FDC agar omzet per meja terjaga.",
      ],
    },
    {
      phase: "Hari 11–14 · Evaluasi Berbasis Data",
      focus: "Bandingkan periode baru vs baseline di WacaLaku",
      tasks: [
        "Ekspor CSV transaksi terbaru lalu unggah ke tab Bandingkan untuk mengecek perubahan ABV, jumlah struk, dan item per struk.",
        "Hentikan promo jika kenaikan volume di bawah batas Break-Even Volume Lift, dan putuskan kelanjutan menu lambat yang tidak bertumbuh.",
      ],
    },
  ];

  return {
    focusMode,
    focusLabel,
    executiveSummary: summaryParts.join(" "),
    assumptions: {
      grossMarginPct,
      horizonDays,
      dataLimitations: [
        "File CSV kasir tidak mencatat HPP (modal bahan), biaya sewa/gaji, maupun sisa stok fisik gudang.",
        `Perhitungan Break-Even Volume Lift menggunakan estimasi margin kotor ${grossMarginPct}% yang dapat disesuaikan pengguna.`,
        "Proyeksi 7–14 hari membaca pola historis internal dan belum memperhitungkan faktor eksternal (cuaca ekstrem, libur nasional, atau kompetitor baru).",
      ],
    },
    indicators,
    breakEvenTable,
    forecast,
    stockAndMenuPlan,
    recommendations,
    actionPlan14Days,
  };
}

/**
 * Generator teks promo multi-strategi & multi-format dengan guardrail teori dan risiko dinamis.
 */
export function generateStrategicPromoCopy(
  input: StrategicPromoInput
): StrategicPromoOutput {
  const breakEven = calculateBreakEvenLift(
    input.discountPct,
    input.grossMarginPct
  );
  const saving = Math.max(0, input.normalPrice - input.promoPrice);
  const quietLabel = input.quietWindowLabel || "14:00-17:00";

  const risks: string[] = [];

  if (breakEven.riskLevel === "tidak_layak") {
    risks.push(breakEven.summary);
  } else if (
    breakEven.riskLevel === "berisiko" ||
    breakEven.riskLevel === "waspada"
  ) {
    risks.push(breakEven.summary);
  }

  if (input.bundleType === "strengthen" && input.discountPct > 12) {
    risks.push(
      "Risiko kanibalisasi margin: pasangan ini secara alami sudah sering dibeli bersama. Diskon >12% berpotensi memotong laba dari pelanggan reguler."
    );
  }

  if (input.strategyMode === "off_peak_happy_hour") {
    risks.push(
      "Risiko Happy Hour: hanya efektif jika ada trafik sekitar/ojol di jam tersebut, dan jaga agar pelanggan jam ramai tidak sekadar pindah jam beli."
    );
  }

  if (input.strategyMode === "rescue_addon") {
    risks.push(
      "Batasi uji coba 7–14 hari agar tidak menimbulkan erosi harga acuan (reference price erosion) dan segera evaluasi jika menu lambat tetap minim peminat."
    );
  }

  risks.push(
    "Pastikan harga promo tetap di atas HPP bahan nyata (data modal tidak tercatat di CSV kasir)."
  );

  let theoryLabel = "Market Basket Analysis & Add-on Framing";
  let rationale =
    "Pasangan ini muncul beriringan di struk. Framing paket sepanjang hari lebih cocok untuk menaikkan rata-rata struk (ABV) tanpa membatasi jam pembelian.";
  let headline = `Paket ${input.primaryItem} + ${input.secondaryItem}`;

  if (input.strategyMode === "all_day_upsell") {
    theoryLabel = "Mixed Bundling & Prospect Theory (Add-on Framing)";
    rationale =
      input.lift && input.confidence
        ? `Lift ${input.lift.toFixed(2)}x dan confidence ${(input.confidence * 100).toFixed(0)}% menunjukkan kecenderungan kuat dibeli bersama. Potongan kecil (5–10%) atau framing tambah nominal lebih menjaga margin daripada diskon besar.`
        : "Cocok ditawarkan langsung di kasir sepanjang hari untuk menaikkan item per struk secara natural.";
    headline = `Paket Pasangan Sepanjang Hari`;
  } else if (input.strategyMode === "off_peak_happy_hour") {
    theoryLabel = "Restaurant Revenue Management (Off-Peak Pricing)";
    rationale = `Diarahkan ke jendela sepi (${quietLabel}) untuk mengisi kapasitas kursi dan mesin saat biaya tetap tetap berjalan, tanpa memangkas margin di jam puncak.`;
    headline = `Paket Jam Santai (${quietLabel})`;
  } else if (input.strategyMode === "rescue_addon") {
    theoryLabel = "Menu Engineering (Kasavana & Smith) — Product Trial";
    rationale = `Memanfaatkan daya tarik ${input.primaryItem} untuk mendorong uji coba ${input.secondaryItem} dan mempercepat perputaran bahan selama 7–14 hari.`;
    headline = `Tebus Hemat ${input.secondaryItem}`;
  } else {
    theoryLabel = "Menu Psychology & Suggestive Selling (Tanpa Diskon)";
    rationale =
      "Menjaga margin kotor 100% utuh dengan mengandalkan penempatan menu, deskripsi rasa, dan rekomendasi ramah dari barista/kasir.";
    headline = `Rekomendasi Barista (Harga Normal)`;
  }

  let copyText = "";
  const isNoDiscount =
    input.strategyMode === "no_discount_highlight" || input.discountPct <= 0;

  if (input.channel === "kasir") {
    if (isNoDiscount) {
      copyText = `Skrip Kasir (Tanpa Diskon): "Kak, ${input.primaryItem}-nya paling pas ditemani ${input.secondaryItem} yang lagi jadi rekomendasi barista hari ini. Mau sekalian saya tambahin?"`;
    } else if (input.strategyMode === "off_peak_happy_hour") {
      copyText = `Skrip Kasir (${quietLabel}): "Kebetulan lagi masuk jam santai ${quietLabel}, Kak. Kalau ${input.primaryItem}-nya sekalian sama ${input.secondaryItem}, totalnya jadi ${formatRp(input.promoPrice)} dari normal ${formatRp(input.normalPrice)} (hemat ${formatRp(saving)})."`;
    } else if (input.strategyMode === "rescue_addon") {
      copyText = `Skrip Kasir (Tebus Hemat 14 Hari): "Khusus pembeli ${input.primaryItem} minggu ini, bisa sekalian coba ${input.secondaryItem} jadi satu paket ${formatRp(input.promoPrice)} aja (hemat ${formatRp(saving)} dari harga satuan)."`;
    } else {
      copyText = `Skrip Kasir (Upsell Sepanjang Hari): "Untuk ${input.primaryItem}-nya, mau sekalian ambil paket sama ${input.secondaryItem}, Kak? Totalnya ${formatRp(input.promoPrice)} aja, lebih hemat ${formatRp(saving)} dibanding pesan terpisah (${formatRp(input.normalPrice)})."`;
    }
  } else if (input.channel === "poster") {
    if (isNoDiscount) {
      copyText = `REKOMENDASI BARISTA\n${input.primaryItem} + ${input.secondaryItem}\nPerpaduan favorit pilihan kami · ${formatRp(input.normalPrice)}\nTersedia sepanjang hari selama persediaan ada.`;
    } else if (input.strategyMode === "off_peak_happy_hour") {
      copyText = `PAKET JAM SANTAI (${quietLabel})\n${input.primaryItem} + ${input.secondaryItem}\nHarga Paket: ${formatRp(input.promoPrice)} (Normal ${formatRp(input.normalPrice)})\nHemat ${formatRp(saving)} · Berlaku khusus pukul ${quietLabel}.`;
    } else if (input.strategyMode === "rescue_addon") {
      copyText = `TEBUS HEMAT MINGGU INI\nBeli ${input.primaryItem}, tambah ${input.secondaryItem}\nCukup ${formatRp(input.promoPrice)} (Normal ${formatRp(input.normalPrice)})\nPenawaran terbatas 14 hari selama stok tersedia.`;
    } else {
      copyText = `PAKET PASANGAN FAVORIT\n${input.primaryItem} + ${input.secondaryItem}\nCukup ${formatRp(input.promoPrice)} (Normal ${formatRp(input.normalPrice)} · Hemat ${formatRp(saving)})\nBerlaku sepanjang hari di kasir.`;
    }
  } else {
    // Story WA / Instagram
    if (isNoDiscount) {
      copyText = `Kombinasi andalan hari ini di meja kami: ${input.primaryItem} ditemani ${input.secondaryItem} (${formatRp(input.normalPrice)}). Pas buat nemenin kerja atau nongkrong santai — mampir yuk!`;
    } else if (input.strategyMode === "off_peak_happy_hour") {
      copyText = `Butuh tempat adem sore ini? Jam ${quietLabel} ada Paket Jam Santai: ${input.primaryItem} + ${input.secondaryItem} cukup ${formatRp(input.promoPrice)} (hemat ${formatRp(saving)} dari harga normal ${formatRp(input.normalPrice)}). Langsung mampir ya!`;
    } else if (input.strategyMode === "rescue_addon") {
      copyText = `Udah pernah coba ${input.secondaryItem} kami? Khusus minggu ini, pesan bareng ${input.primaryItem} totalnya cuma ${formatRp(input.promoPrice)} (normal ${formatRp(input.normalPrice)}). Stok harian terbatas!`;
    } else {
      copyText = `Biar nongkrong makin lengkap, sekarang ada paket ${input.primaryItem} + ${input.secondaryItem} cukup ${formatRp(input.promoPrice)} aja (normal ${formatRp(input.normalPrice)}, hemat ${formatRp(saving)}). Berlaku sepanjang hari!`;
    }
  }

  return {
    headline,
    copyText,
    theoryLabel,
    rationale,
    breakEven,
    risks,
  };
}
