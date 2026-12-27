import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MAX_REPORT_PAYLOAD_BYTES,
  isWithinPayloadLimit,
  reportIdSchema,
  saveReportSchema,
} from "@/lib/validation";

const OKTOBER_FIXTURE_PATH = path.resolve(
  __dirname,
  "../src/data/oktober_2026_summary.json"
);

describe("Validasi Payload Arsip Laporan (/api/reports)", () => {
  it("menerima payload AnalysisSummary valid di bawah 150 KB", () => {
    const summary = JSON.parse(fs.readFileSync(OKTOBER_FIXTURE_PATH, "utf-8"));
    const payload = { label: "Laporan Oktober 2026", summary };
    const serialized = JSON.stringify(payload);

    expect(isWithinPayloadLimit(serialized)).toBe(true);
    expect(saveReportSchema.safeParse(payload).success).toBe(true);
  });

  it("menolak payload yang labelnya kosong atau KPI hilang", () => {
    expect(saveReportSchema.safeParse({ label: "", summary: {} }).success).toBe(
      false
    );
  });

  it("menolak payload mentah yang melebihi batas 150 KB", () => {
    const oversized = "a".repeat(MAX_REPORT_PAYLOAD_BYTES + 1);
    expect(isWithinPayloadLimit(oversized)).toBe(false);
  });

  it("memvalidasi format UUID pada parameter ID laporan", () => {
    expect(
      reportIdSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success
    ).toBe(true);
    expect(reportIdSchema.safeParse("bukan-uuid").success).toBe(false);
  });
});
