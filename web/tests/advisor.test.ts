import { describe, expect, it } from "vitest";
import {
  analyzeTransactions,
  buildMenuForecast,
  buildStrategyReport,
  calculateBreakEvenLift,
  generateStrategicPromoCopy,
  PDF_SECTION_CATALOG,
  type NormalizedTransactionRow,
} from "../src/core";

function buildSyntheticDataset(days = 21): NormalizedTransactionRow[] {
  const rows: NormalizedTransactionRow[] = [];
  let seq = 1;

  for (let d = 0; d < days; d += 1) {
    const dt = new Date(Date.UTC(2026, 9, 1 + d)); // mulai 2026-10-01
    const iso = dt.toISOString().slice(0, 10);
    const dayIndex = (dt.getUTCDay() + 6) % 7;
    const isWeekend = dayIndex >= 5;
    const dailyReceipts = isWeekend ? 14 : 8;

    for (let r = 0; r < dailyReceipts; r += 1) {
      const rid = `TRX-${seq++}`;
      const hour = r % 3 === 0 ? 19 : r % 3 === 1 ? 10 : 15;

      // Menu Kelas A (Bintang): Es Kopi Susu
      rows.push({
        receiptId: rid,
        date: iso,
        dayIndex,
        hour,
        menuName: "Es Kopi Susu",
        category: "Kopi",
        qty: 1,
        unitPrice: 25000,
        subtotal: 25000,
      });

      // Menu pendamping sering dibeli bareng: Croissant
      if (r % 2 === 0) {
        rows.push({
          receiptId: rid,
          date: iso,
          dayIndex,
          hour,
          menuName: "Croissant",
          category: "Makanan",
          qty: 1,
          unitPrice: 24000,
          subtotal: 24000,
        });
      }

      // Menu Potensial (harga tinggi, volume lebih rendah)
      if (r === 1) {
        rows.push({
          receiptId: rid,
          date: iso,
          dayIndex,
          hour,
          menuName: "Matcha Ceremonial",
          category: "Non-Kopi",
          qty: 1,
          unitPrice: 36000,
          subtotal: 36000,
        });
      }

      // Menu sangat lambat & menurun (hanya muncul 2x di minggu 1 -> kandidat hapus)
      if (d < 4 && r === 0 && d % 2 === 0) {
        rows.push({
          receiptId: rid,
          date: iso,
          dayIndex,
          hour,
          menuName: "Churro Lama",
          category: "Snack",
          qty: 1,
          unitPrice: 18000,
          subtotal: 18000,
        });
      }

      // Menu lambat dengan sinyal Halo Effect (selalu di struk rombongan bernilai tinggi)
      if (d < 4 && r === 2 && d % 2 === 1) {
        rows.push({
          receiptId: rid,
          date: iso,
          dayIndex,
          hour,
          menuName: "Croissant",
          category: "Makanan",
          qty: 2,
          unitPrice: 24000,
          subtotal: 48000,
        });
        rows.push({
          receiptId: rid,
          date: iso,
          dayIndex,
          hour,
          menuName: "Teh Chamomile",
          category: "Non-Kopi",
          qty: 1,
          unitPrice: 17000,
          subtotal: 17000,
        });
      }
    }
  }

  return rows;
}

describe("Strategy Advisor & Deterministic Analytics", () => {
  it("menghitung Break-Even Volume Lift secara presisi", () => {
    const b15 = calculateBreakEvenLift(15, 50);
    expect(b15.requiredVolumeLiftPct).toBe(42.9);
    expect(b15.riskLevel).toBe("waspada");

    const b25 = calculateBreakEvenLift(25, 50);
    expect(b25.requiredVolumeLiftPct).toBe(100);
    expect(b25.riskLevel).toBe("berisiko");

    const b50 = calculateBreakEvenLift(50, 50);
    expect(b50.requiredVolumeLiftPct).toBeNull();
    expect(b50.riskLevel).toBe("tidak_layak");
  });

  it("menghasilkan proyeksi 14 hari, ABC-XYZ, kandidat hapus menu, dan sinyal Halo Effect", () => {
    const rows = buildSyntheticDataset(21);
    const summary = analyzeTransactions(rows, {
      periodLabel: "Okt 2026",
      sourceFile: "synthetic.csv",
      cleaning: {
        rawRows: rows.length,
        validRows: rows.length,
        skippedRows: 0,
        fillDownRows: 0,
      },
    });

    const report = buildStrategyReport(summary, {
      grossMarginPct: 50,
      forecastHorizonDays: 14,
    });

    expect(report.forecast.reliable).toBe(true);
    expect(report.forecast.projected).toHaveLength(14);
    expect(report.forecast.peakPredictedReceipts).toBeGreaterThan(0);

    const kopi = report.stockAndMenuPlan.items.find(
      (m) => m.menuName === "Es Kopi Susu"
    );
    const churro = report.stockAndMenuPlan.items.find(
      (m) => m.menuName === "Churro Lama"
    );
    const chamomile = report.stockAndMenuPlan.items.find(
      (m) => m.menuName === "Teh Chamomile"
    );

    expect(kopi?.abcClass).toBe("A");
    expect(kopi?.lifecycleAction).toBe("prioritas_stok");
    expect(kopi!.weekendPrepTarget).toBeGreaterThan(kopi!.weekdayPrepTarget);

    expect(churro?.lifecycleAction).toBe("kandidat_hapus");
    expect(churro!.weekdayPrepTarget).toBeLessThan(kopi!.weekdayPrepTarget);

    expect(chamomile?.hasHaloSignal).toBe(true);

    const menuFc = buildMenuForecast(summary, "Es Kopi Susu", 7);
    expect(menuFc?.points).toHaveLength(7);
    expect(menuFc!.projectedTotalQty).toBeGreaterThan(0);

    expect(PDF_SECTION_CATALOG.some((s) => s.tier === "pro")).toBe(true);
    expect(report.recommendations.every((r) => r.benefit.length > 10 && r.bestCondition.length > 10)).toBe(true);
    expect(report.recommendations.some((r) => r.recommendedMenus.length > 0)).toBe(true);
  });

  it("menandai proyeksi kurang andal jika sampel di bawah 14 hari aktif", () => {
    const rows = buildSyntheticDataset(7);
    const summary = analyzeTransactions(rows, {
      periodLabel: "Minggu 1",
      sourceFile: "short.csv",
      cleaning: {
        rawRows: rows.length,
        validRows: rows.length,
        skippedRows: 0,
        fillDownRows: 0,
      },
    });

    const report = buildStrategyReport(summary, { forecastHorizonDays: 7 });
    expect(report.forecast.reliable).toBe(false);
    expect(report.forecast.projected).toHaveLength(7);
  });

  it("menghasilkan copy promo multi-strategi dan peringatan kanibalisasi diskon besar", () => {
    const res = generateStrategicPromoCopy({
      bundleType: "strengthen",
      primaryItem: "Es Kopi Susu",
      secondaryItem: "Croissant",
      normalPrice: 49000,
      discountPct: 20,
      promoPrice: 39200,
      grossMarginPct: 50,
      strategyMode: "all_day_upsell",
      channel: "kasir",
      lift: 1.5,
      confidence: 0.6,
    });

    expect(res.breakEven.requiredVolumeLiftPct).toBe(66.7);
    expect(res.risks.some((r) => /kanibalisasi/i.test(r))).toBe(true);
    expect(res.copyText).toContain("Es Kopi Susu");
  });
});
