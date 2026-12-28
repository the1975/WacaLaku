import { roundTo } from "../ingestion/normalizer";
import type {
  AnalysisSummary,
  CleaningSummary,
  ComparisonSummary,
  DailyActivityItem,
  HeatmapCell,
  HourlyDistributionItem,
  MenuMatrixItem,
  MenuOperationalStat,
  MenuQuadrant,
  OperationalDiagnostics,
  NormalizedTransactionRow,
  QuietWindow,
  RescueBundle,
  StrengthenBundle,
} from "../types/analytics";

const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function compareLex(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function computeAprioriPairs(
  baskets: Array<Set<string>>,
  avgPriceMap: Map<string, number>,
  minSupport = 0.02,
  minConfidence = 0.25,
  minLift = 1.0
): { rules: StrengthenBundle[]; usedMinSupport: number } {
  const totalBaskets = baskets.length;
  if (totalBaskets === 0) {
    return { rules: [], usedMinSupport: minSupport };
  }

  const itemCounts = new Map<string, number>();
  const pairCounts = new Map<string, { a: string; b: string; count: number }>();

  for (const basket of baskets) {
    const items = Array.from(basket).sort(compareLex);
    for (const item of items) {
      itemCounts.set(item, (itemCounts.get(item) ?? 0) + 1);
    }
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        const key = `${a}\u0000${b}`;
        const existing = pairCounts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          pairCounts.set(key, { a, b, count: 1 });
        }
      }
    }
  }

  const extractRules = (thresholdSupport: number): StrengthenBundle[] => {
    const rules: StrengthenBundle[] = [];

    for (const { a, b, count } of pairCounts.values()) {
      const supportAb = count / totalBaskets;
      if (supportAb < thresholdSupport) continue;

      const countA = itemCounts.get(a) ?? 0;
      const countB = itemCounts.get(b) ?? 0;
      const supportA = countA / totalBaskets;
      const supportB = countB / totalBaskets;
      const lift = supportAb / (supportA * supportB);

      if (lift <= minLift) continue;

      const confAtoB = supportAb / supportA;
      const confBtoA = supportAb / supportB;

      let antecedent: string;
      let consequent: string;
      let confidence: number;

      if (confAtoB > confBtoA || (confAtoB === confBtoA && countA >= countB)) {
        antecedent = a;
        consequent = b;
        confidence = confAtoB;
      } else {
        antecedent = b;
        consequent = a;
        confidence = confBtoA;
      }

      if (confidence < minConfidence) continue;

      const normalPrice = Math.round(
        (avgPriceMap.get(antecedent) ?? 0) + (avgPriceMap.get(consequent) ?? 0)
      );
      const defaultDiscountPct = 15;
      const promoPrice = Math.round(normalPrice * (1 - defaultDiscountPct / 100));

      rules.push({
        antecedent,
        consequent,
        pairCount: count,
        support: roundTo(supportAb, 6),
        confidence: roundTo(confidence, 6),
        lift: roundTo(lift, 6),
        normalPrice,
        defaultDiscountPct,
        promoPrice,
      });
    }

    rules.sort((x, y) => {
      if (y.lift !== x.lift) return y.lift - x.lift;
      if (y.confidence !== x.confidence) return y.confidence - x.confidence;
      if (y.support !== x.support) return y.support - x.support;
      const antCmp = compareLex(x.antecedent, y.antecedent);
      if (antCmp !== 0) return antCmp;
      return compareLex(x.consequent, y.consequent);
    });

    return rules;
  };

  let usedMinSupport = minSupport;
  let rules = extractRules(usedMinSupport);

  if (rules.length === 0) {
    usedMinSupport = 0.01;
    rules = extractRules(usedMinSupport);
  }

  return { rules: rules.slice(0, 10), usedMinSupport };
}

export function analyzeTransactions(
  rows: NormalizedTransactionRow[],
  options: {
    periodLabel: string;
    sourceFile: string;
    cleaning: CleaningSummary;
  }
): AnalysisSummary {
  const receiptTotals = new Map<string, number>();
  const receiptQty = new Map<string, number>();
  const receiptBaskets = new Map<string, Set<string>>();
  const receiptMeta = new Map<string, { date: string; dayIndex: number; hour: number }>();

  const menuQty = new Map<string, number>();
  const menuRevenue = new Map<string, number>();
  const menuCategory = new Map<string, string>();

  for (const r of rows) {
    receiptTotals.set(r.receiptId, (receiptTotals.get(r.receiptId) ?? 0) + r.subtotal);
    receiptQty.set(r.receiptId, (receiptQty.get(r.receiptId) ?? 0) + r.qty);

    let basket = receiptBaskets.get(r.receiptId);
    if (!basket) {
      basket = new Set<string>();
      receiptBaskets.set(r.receiptId, basket);
    }
    basket.add(r.menuName);

    if (!receiptMeta.has(r.receiptId)) {
      receiptMeta.set(r.receiptId, { date: r.date, dayIndex: r.dayIndex, hour: r.hour });
    }

    menuQty.set(r.menuName, (menuQty.get(r.menuName) ?? 0) + r.qty);
    menuRevenue.set(r.menuName, (menuRevenue.get(r.menuName) ?? 0) + r.subtotal);
    menuCategory.set(r.menuName, r.category);
  }

  const totalReceipts = receiptTotals.size;
  let rawRevenueSum = 0;
  for (const val of receiptTotals.values()) rawRevenueSum += val;
  const totalRevenue = roundTo(rawRevenueSum, 2);

  let totalItemsSold = 0;
  for (const val of receiptQty.values()) totalItemsSold += val;

  const averageBasketValue =
    totalReceipts > 0 ? roundTo(totalRevenue / totalReceipts, 2) : 0;
  const averageItemsPerReceipt =
    totalReceipts > 0 ? roundTo(totalItemsSold / totalReceipts, 2) : 0;

  // Pola waktu per jam & heatmap
  const hourlyReceipts = new Map<number, number>();
  const hourlyRevenue = new Map<number, number>();
  const heatmapCounts = new Map<string, number>();
  const heatmapRevenue = new Map<string, number>();
  const dailyReceipts = new Map<string, number>();
  const dailyRevenue = new Map<string, number>();

  for (const [rid, { date, dayIndex, hour }] of receiptMeta.entries()) {
    const rev = receiptTotals.get(rid) ?? 0;
    hourlyReceipts.set(hour, (hourlyReceipts.get(hour) ?? 0) + 1);
    hourlyRevenue.set(hour, (hourlyRevenue.get(hour) ?? 0) + rev);

    const hmKey = `${dayIndex}:${hour}`;
    heatmapCounts.set(hmKey, (heatmapCounts.get(hmKey) ?? 0) + 1);
    heatmapRevenue.set(hmKey, (heatmapRevenue.get(hmKey) ?? 0) + rev);

    if (date) {
      dailyReceipts.set(date, (dailyReceipts.get(date) ?? 0) + 1);
      dailyRevenue.set(date, (dailyRevenue.get(date) ?? 0) + rev);
    }
  }

  const dailyActivity: DailyActivityItem[] = Array.from(dailyReceipts.keys())
    .sort(compareLex)
    .map((date) => ({
      date,
      receiptCount: dailyReceipts.get(date) ?? 0,
      revenue: roundTo(dailyRevenue.get(date) ?? 0, 2),
    }));

  const activeHours = Array.from(hourlyReceipts.keys()).sort((a, b) => a - b);
  let totalHourlyCount = 0;
  for (const c of hourlyReceipts.values()) totalHourlyCount += c;
  const meanHourly = activeHours.length > 0 ? totalHourlyCount / activeHours.length : 0;
  const quietThreshold = meanHourly * 0.7;

  const hourlyDistribution: HourlyDistributionItem[] = activeHours.map((h) => {
    const count = hourlyReceipts.get(h) ?? 0;
    return {
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      receiptCount: count,
      revenue: roundTo(hourlyRevenue.get(h) ?? 0, 2),
      isQuietHour: count < quietThreshold,
    };
  });

  const innerHours =
    activeHours.length > 2 ? activeHours.slice(1, -1) : activeHours;
  let bestBlock: number[] = [];
  let currentBlock: number[] = [];

  for (const h of innerHours) {
    if ((hourlyReceipts.get(h) ?? 0) < quietThreshold) {
      if (
        currentBlock.length === 0 ||
        h === currentBlock[currentBlock.length - 1] + 1
      ) {
        currentBlock.push(h);
      } else {
        currentBlock = [h];
      }
      if (currentBlock.length > bestBlock.length) {
        bestBlock = [...currentBlock];
      }
    } else {
      currentBlock = [];
    }
  }

  let peakHour: number | null = null;
  let peakCount = -1;
  for (const h of activeHours) {
    const c = hourlyReceipts.get(h) ?? 0;
    if (c > peakCount) {
      peakCount = c;
      peakHour = h;
    }
  }

  const quietWindow: QuietWindow | null =
    bestBlock.length > 0
      ? {
          startHour: bestBlock[0],
          endHour: bestBlock[bestBlock.length - 1],
          label: `${String(bestBlock[0]).padStart(2, "0")}:00-${String(
            bestBlock[bestBlock.length - 1]
          ).padStart(2, "0")}:00`,
        }
      : null;

  const heatmap: HeatmapCell[] = [];
  for (let d = 0; d < 7; d += 1) {
    for (const h of activeHours) {
      const key = `${d}:${h}`;
      heatmap.push({
        dayIndex: d,
        dayLabel: DAY_LABELS[d],
        hour: h,
        receiptCount: heatmapCounts.get(key) ?? 0,
        revenue: roundTo(heatmapRevenue.get(key) ?? 0, 2),
      });
    }
  }

  // Menu Matrix
  const avgPriceMap = new Map<string, number>();
  for (const [name, qty] of menuQty.entries()) {
    const rev = menuRevenue.get(name) ?? 0;
    avgPriceMap.set(name, roundTo(rev / qty, 2));
  }

  const medianQty = computeMedian(Array.from(menuQty.values()));
  const medianPrice = computeMedian(Array.from(avgPriceMap.values()));

  const sortedMenuNames = Array.from(menuQty.keys()).sort((a, b) => {
    const qtyDiff = (menuQty.get(b) ?? 0) - (menuQty.get(a) ?? 0);
    if (qtyDiff !== 0) return qtyDiff;
    const revDiff = (menuRevenue.get(b) ?? 0) - (menuRevenue.get(a) ?? 0);
    if (revDiff !== 0) return revDiff;
    return compareLex(a, b);
  });

  const menuMatrixItems: MenuMatrixItem[] = sortedMenuNames.map((name) => {
    const qty = menuQty.get(name) ?? 0;
    const rev = roundTo(menuRevenue.get(name) ?? 0, 2);
    const avgP = avgPriceMap.get(name) ?? 0;

    let quadrant: MenuQuadrant;
    if (qty >= medianQty && avgP >= medianPrice) {
      quadrant = "Bintang";
    } else if (qty >= medianQty && avgP < medianPrice) {
      quadrant = "Stabil";
    } else if (qty < medianQty && avgP >= medianPrice) {
      quadrant = "Potensial";
    } else {
      quadrant = "Lambat";
    }

    return {
      menuName: name,
      category: menuCategory.get(name) ?? "Lainnya",
      totalQty: qty,
      totalRevenue: rev,
      avgUnitPrice: avgP,
      quadrant,
    };
  });

  // Bundling Penguat (Apriori 2-item)
  const { rules: strengthen, usedMinSupport } = computeAprioriPairs(
    Array.from(receiptBaskets.values()),
    avgPriceMap
  );

  // Bundling Penyelamat
  const anchors = menuMatrixItems.filter(
    (m) => m.quadrant === "Bintang" || m.quadrant === "Stabil"
  );
  const slowCandidates = menuMatrixItems
    .filter((m) => m.quadrant === "Lambat" || m.quadrant === "Potensial")
    .sort((a, b) => {
      const rankA = a.quadrant === "Lambat" ? 0 : 1;
      const rankB = b.quadrant === "Lambat" ? 0 : 1;
      if (rankA !== rankB) return rankA - rankB;
      if (a.totalQty !== b.totalQty) return a.totalQty - b.totalQty;
      return compareLex(a.menuName, b.menuName);
    });

  const rescue: RescueBundle[] = [];
  const usedAnchors = new Set<string>();

  for (const slow of slowCandidates.slice(0, 5)) {
    const anchor =
      anchors.find(
        (a) => a.category !== slow.category && !usedAnchors.has(a.menuName)
      ) ??
      anchors.find((a) => a.category !== slow.category) ??
      anchors[0];

    if (!anchor) continue;
    usedAnchors.add(anchor.menuName);

    const normalPrice = Math.round(anchor.avgUnitPrice + slow.avgUnitPrice);
    const defaultDiscountPct = 15;
    rescue.push({
      anchorItem: anchor.menuName,
      slowItem: slow.menuName,
      slowQuadrant: slow.quadrant,
      slowQty: slow.totalQty,
      normalPrice,
      defaultDiscountPct,
      promoPrice: Math.round(normalPrice * (1 - defaultDiscountPct / 100)),
    });
  }

  // Diagnostik operasional ringkas (untuk forecasting, ABC-XYZ, dan advisor)
  const sortedDates = dailyActivity.map((d) => d.date);
  const activeOperatingDays = sortedDates.length;

  let totalCalendarDays = activeOperatingDays;
  if (activeOperatingDays >= 2) {
    const parseUtc = (iso: string) => {
      const [y, m, d] = iso.split("-").map(Number);
      return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
    };
    const diffDays = Math.round(
      (parseUtc(sortedDates[sortedDates.length - 1]) - parseUtc(sortedDates[0])) /
        86400000
    );
    totalCalendarDays = Math.max(activeOperatingDays, diffDays + 1);
  }

  const dateToDayIndex = new Map<string, number>();
  for (const meta of receiptMeta.values()) {
    if (meta.date && !dateToDayIndex.has(meta.date)) {
      dateToDayIndex.set(meta.date, meta.dayIndex);
    }
  }

  let activeWeekdayCount = 0;
  let activeWeekendCount = 0;
  for (const d of sortedDates) {
    const idx = dateToDayIndex.get(d) ?? 0;
    if (idx <= 4) activeWeekdayCount += 1;
    else activeWeekendCount += 1;
  }

  let singleItemReceiptCount = 0;
  let weekdayReceiptsSum = 0;
  let weekendReceiptsSum = 0;
  let weekdayRevenueSum = 0;
  let weekendRevenueSum = 0;
  let weekdayItemsSum = 0;
  let weekendItemsSum = 0;

  for (const [rid, meta] of receiptMeta.entries()) {
    const qty = receiptQty.get(rid) ?? 0;
    const rev = receiptTotals.get(rid) ?? 0;
    const basketSize = receiptBaskets.get(rid)?.size ?? 0;
    if (qty <= 1 && basketSize <= 1) singleItemReceiptCount += 1;

    if (meta.dayIndex <= 4) {
      weekdayReceiptsSum += 1;
      weekdayRevenueSum += rev;
      weekdayItemsSum += qty;
    } else {
      weekendReceiptsSum += 1;
      weekendRevenueSum += rev;
      weekendItemsSum += qty;
    }
  }

  const dailyRevenues = dailyActivity.map((d) => d.revenue);
  const dailyRevenueMean =
    dailyRevenues.length > 0
      ? dailyRevenues.reduce((acc, v) => acc + v, 0) / dailyRevenues.length
      : 0;
  const dailyRevenueVariance =
    dailyRevenues.length > 0
      ? dailyRevenues.reduce((acc, v) => acc + (v - dailyRevenueMean) ** 2, 0) /
        dailyRevenues.length
      : 0;
  const dailyRevenueCv =
    dailyRevenueMean > 0 ? Math.sqrt(dailyRevenueVariance) / dailyRevenueMean : 0;

  const sortedRevs = Array.from(menuRevenue.values()).sort((a, b) => b - a);
  const top3Rev = sortedRevs.slice(0, 3).reduce((acc, v) => acc + v, 0);
  const top3MenuRevenueShare = totalRevenue > 0 ? top3Rev / totalRevenue : 0;

  const menuDateQty = new Map<string, Map<string, number>>();
  const menuDowQty = new Map<string, number[]>();
  for (const r of rows) {
    let dMap = menuDateQty.get(r.menuName);
    if (!dMap) {
      dMap = new Map<string, number>();
      menuDateQty.set(r.menuName, dMap);
    }
    if (r.date) {
      dMap.set(r.date, (dMap.get(r.date) ?? 0) + r.qty);
    }

    let dowArr = menuDowQty.get(r.menuName);
    if (!dowArr) {
      dowArr = [0, 0, 0, 0, 0, 0, 0];
      menuDowQty.set(r.menuName, dowArr);
    }
    if (r.dayIndex >= 0 && r.dayIndex <= 6) {
      dowArr[r.dayIndex] += r.qty;
    }
  }

  const menuReceiptTotalCount = new Map<string, number>();
  const menuMultiReceiptCount = new Map<string, number>();
  const menuReceiptValSum = new Map<string, number>();
  for (const [rid, basket] of receiptBaskets.entries()) {
    const rTotal = receiptTotals.get(rid) ?? 0;
    const rQty = receiptQty.get(rid) ?? 0;
    const isMulti = basket.size >= 2 || rQty >= 2;
    for (const itemName of basket) {
      menuReceiptTotalCount.set(
        itemName,
        (menuReceiptTotalCount.get(itemName) ?? 0) + 1
      );
      if (isMulti) {
        menuMultiReceiptCount.set(
          itemName,
          (menuMultiReceiptCount.get(itemName) ?? 0) + 1
        );
      }
      menuReceiptValSum.set(
        itemName,
        (menuReceiptValSum.get(itemName) ?? 0) + rTotal
      );
    }
  }

  const splitIdx = Math.floor(sortedDates.length / 2);
  const firstHalfSet = new Set(sortedDates.slice(0, splitIdx));
  const firstHalfLen = splitIdx;
  const secondHalfLen = sortedDates.length - splitIdx;

  const menuStats: MenuOperationalStat[] = sortedMenuNames.map((name) => {
    const totalQ = menuQty.get(name) ?? 0;
    const dMap = menuDateQty.get(name) ?? new Map<string, number>();
    const dowArr = menuDowQty.get(name) ?? [0, 0, 0, 0, 0, 0, 0];

    const activeDays = dMap.size;
    const avgDailyQty =
      activeOperatingDays > 0 ? totalQ / activeOperatingDays : 0;

    let varianceSum = 0;
    let firstHalfQty = 0;
    let secondHalfQty = 0;
    for (const d of sortedDates) {
      const q = dMap.get(d) ?? 0;
      varianceSum += (q - avgDailyQty) ** 2;
      if (sortedDates.length >= 2) {
        if (firstHalfSet.has(d)) firstHalfQty += q;
        else secondHalfQty += q;
      }
    }
    if (sortedDates.length < 2) {
      firstHalfQty = totalQ;
      secondHalfQty = 0;
    }

    const stdDev =
      activeOperatingDays > 0 ? Math.sqrt(varianceSum / activeOperatingDays) : 0;
    const cv = avgDailyQty > 0 ? stdDev / avgDailyQty : 0;

    let trendPct = 0;
    if (sortedDates.length >= 2 && firstHalfLen > 0 && secondHalfLen > 0) {
      const firstRate = firstHalfQty / firstHalfLen;
      const secondRate = secondHalfQty / secondHalfLen;
      trendPct =
        firstRate > 0
          ? ((secondRate - firstRate) / firstRate) * 100
          : secondRate > 0
            ? 100
            : 0;
    }

    const wdQty = dowArr[0] + dowArr[1] + dowArr[2] + dowArr[3] + dowArr[4];
    const weQty = dowArr[5] + dowArr[6];
    const weekdayAvgQty = activeWeekdayCount > 0 ? wdQty / activeWeekdayCount : 0;
    const weekendAvgQty = activeWeekendCount > 0 ? weQty / activeWeekendCount : 0;

    const rCount = menuReceiptTotalCount.get(name) ?? 0;
    const multiCount = menuMultiReceiptCount.get(name) ?? 0;
    const valSum = menuReceiptValSum.get(name) ?? 0;

    return {
      menuName: name,
      activeDays,
      avgDailyQty: roundTo(avgDailyQty, 3),
      weekdayAvgQty: roundTo(weekdayAvgQty, 3),
      weekendAvgQty: roundTo(weekendAvgQty, 3),
      dailyQtyStdDev: roundTo(stdDev, 3),
      dailyQtyCv: roundTo(cv, 3),
      firstHalfQty,
      secondHalfQty,
      trendPct: roundTo(trendPct, 2),
      dayOfWeekQty: dowArr.map((v) => roundTo(v, 2)),
      multiItemReceiptRatio: rCount > 0 ? roundTo(multiCount / rCount, 4) : 0,
      avgReceiptValueWithItem: rCount > 0 ? roundTo(valSum / rCount, 2) : 0,
    };
  });

  const diagnostics: OperationalDiagnostics = {
    totalCalendarDays,
    activeOperatingDays,
    singleItemReceiptCount,
    singleItemReceiptRatio:
      totalReceipts > 0 ? roundTo(singleItemReceiptCount / totalReceipts, 4) : 0,
    weekdayAvgReceipts:
      activeWeekdayCount > 0
        ? roundTo(weekdayReceiptsSum / activeWeekdayCount, 2)
        : 0,
    weekendAvgReceipts:
      activeWeekendCount > 0
        ? roundTo(weekendReceiptsSum / activeWeekendCount, 2)
        : 0,
    weekdayAvgRevenue:
      activeWeekdayCount > 0
        ? roundTo(weekdayRevenueSum / activeWeekdayCount, 2)
        : 0,
    weekendAvgRevenue:
      activeWeekendCount > 0
        ? roundTo(weekendRevenueSum / activeWeekendCount, 2)
        : 0,
    weekdayAvgItemsPerReceipt:
      weekdayReceiptsSum > 0
        ? roundTo(weekdayItemsSum / weekdayReceiptsSum, 2)
        : 0,
    weekendAvgItemsPerReceipt:
      weekendReceiptsSum > 0
        ? roundTo(weekendItemsSum / weekendReceiptsSum, 2)
        : 0,
    dailyRevenueMean: roundTo(dailyRevenueMean, 2),
    dailyRevenueCv: roundTo(dailyRevenueCv, 4),
    top3MenuRevenueShare: roundTo(top3MenuRevenueShare, 4),
    menuStats,
  };

  return {
    periodLabel: options.periodLabel,
    sourceFile: options.sourceFile,
    cleaning: options.cleaning,
    kpi: {
      totalRevenue,
      totalReceipts,
      averageBasketValue,
      averageItemsPerReceipt,
      totalItemsSold,
      uniqueMenuCount: menuQty.size,
    },
    timePattern: {
      peakHour,
      quietWindow,
      quietThreshold: roundTo(quietThreshold, 2),
      hourlyDistribution,
      heatmap,
      dailyActivity,
    },
    menuMatrix: {
      medianQty,
      medianPrice,
      items: menuMatrixItems,
    },
    bundling: {
      aprioriMinSupportUsed: usedMinSupport,
      strengthen,
      rescue,
    },
    diagnostics,
  };
}

export function computeComparison(
  baseline: AnalysisSummary,
  current: AnalysisSummary
): ComparisonSummary {
  const pctDelta = (oldVal: number, newVal: number): number => {
    if (oldVal === 0) return 0;
    return roundTo(((newVal - oldVal) / oldVal) * 100, 2);
  };

  return {
    baselinePeriod: baseline.periodLabel,
    currentPeriod: current.periodLabel,
    deltas: {
      totalRevenuePct: pctDelta(baseline.kpi.totalRevenue, current.kpi.totalRevenue),
      totalReceiptsPct: pctDelta(baseline.kpi.totalReceipts, current.kpi.totalReceipts),
      averageBasketValuePct: pctDelta(
        baseline.kpi.averageBasketValue,
        current.kpi.averageBasketValue
      ),
      averageItemsPerReceiptDiff: roundTo(
        current.kpi.averageItemsPerReceipt - baseline.kpi.averageItemsPerReceipt,
        2
      ),
    },
  };
}
