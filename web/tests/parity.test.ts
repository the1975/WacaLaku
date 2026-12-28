import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import {
  analyzeTransactions,
  autoDetectColumnMapping,
  calculatePromoPrice,
  computeComparison,
  generatePromoCopy,
  normalizeRows,
  type AnalysisSummary,
  type ColumnMapping,
  type ComparisonSummary,
  type RawRecord,
} from "@/core";

const RESEARCH_DIR = path.resolve(__dirname, "../../research");

function runCsvPipeline(csvFilename: string, periodLabel: string): AnalysisSummary {
  const csvPath = path.join(RESEARCH_DIR, "data", csvFilename);
  const rawCsv = fs.readFileSync(csvPath, "utf-8").replace(/\r?\n$/, "");

  const parsed = Papa.parse<RawRecord>(rawCsv, {
    header: true,
    skipEmptyLines: false,
  });

  const headers = parsed.meta.fields ?? [];
  const detected = autoDetectColumnMapping(headers) as ColumnMapping;
  const { rows, cleaning } = normalizeRows(parsed.data, detected);

  return analyzeTransactions(rows, {
    periodLabel,
    sourceFile: csvFilename,
    cleaning,
  });
}

function readFixture<T>(filename: string): T {
  const fixturePath = path.join(RESEARCH_DIR, "fixtures", filename);
  return JSON.parse(fs.readFileSync(fixturePath, "utf-8")) as T;
}

describe("Paritas Core Analytics Engine TypeScript vs Fixture Python", () => {
  it("mendeteksi kolom CSV kasir secara otomatis", () => {
    const mapping = autoDetectColumnMapping([
      "No Struk",
      "Tanggal",
      "Jam",
      "Nama Menu",
      "Kategori",
      "Qty",
      "Harga Satuan",
      "Subtotal",
    ]);

    expect(mapping).toEqual({
      receiptId: "No Struk",
      date: "Tanggal",
      time: "Jam",
      menuName: "Nama Menu",
      category: "Kategori",
      qty: "Qty",
      unitPrice: "Harga Satuan",
      subtotal: "Subtotal",
    });
  });

  it("hasil analisis September 2026 cocok persis dengan fixture Python", () => {
    const actual = runCsvPipeline("transaksi_september_2026.csv", "September 2026");
    const expected = readFixture<AnalysisSummary>("september_2026_summary.json");
    const { dailyActivity, ...timePatternWithoutDaily } = actual.timePattern;
    const { diagnostics, ...actualBase } = actual;
    const comparable = {
      ...actualBase,
      ...(expected.diagnostics ? { diagnostics } : {}),
      timePattern: expected.timePattern.dailyActivity
        ? actual.timePattern
        : timePatternWithoutDaily,
    };
    expect(comparable).toEqual(expected);
    expect(
      (dailyActivity ?? []).reduce((sum, item) => sum + item.receiptCount, 0)
    ).toBe(actual.kpi.totalReceipts);
  });

  it("hasil analisis Oktober 2026 cocok persis dengan fixture Python", () => {
    const actual = runCsvPipeline("transaksi_oktober_2026.csv", "Oktober 2026");
    const expected = readFixture<AnalysisSummary>("oktober_2026_summary.json");
    const { dailyActivity, ...timePatternWithoutDaily } = actual.timePattern;
    const { diagnostics, ...actualBase } = actual;
    const comparable = {
      ...actualBase,
      ...(expected.diagnostics ? { diagnostics } : {}),
      timePattern: expected.timePattern.dailyActivity
        ? actual.timePattern
        : timePatternWithoutDaily,
    };
    expect(comparable).toEqual(expected);
    expect(
      (dailyActivity ?? []).reduce((sum, item) => sum + item.receiptCount, 0)
    ).toBe(actual.kpi.totalReceipts);
  });

  it("hasil perbandingan September -> Oktober 2026 cocok persis dengan fixture Python", () => {
    const sep = runCsvPipeline("transaksi_september_2026.csv", "September 2026");
    const okt = runCsvPipeline("transaksi_oktober_2026.csv", "Oktober 2026");
    const actual = computeComparison(sep, okt);
    const expected = readFixture<ComparisonSummary>("comparison_sep_okt_2026.json");
    expect(actual).toEqual(expected);
  });

  it("menghitung harga diskon dan membuat teks promo dengan benar", () => {
    expect(calculatePromoPrice(50000, 15)).toBe(42500);
    const copy = generatePromoCopy({
      itemA: "Es Kopi Susu",
      itemB: "Croissant",
      normalPrice: 50000,
      discountPct: 15,
      quietWindowLabel: "14:00-17:00",
    });
    expect(copy).toContain("Rp 42.500");
    expect(copy).toContain("14:00-17:00");
  });
});
