import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  LARGE_FILE_ROW_WARNING,
  analyzeTransactions,
  autoDetectColumnMapping,
  normalizeRows,
  type AnalysisSummary,
  type ColumnMapping,
  type RawRecord,
} from "@/core";

export type WorkerRequest =
  | {
      type: "parse";
      buffer: ArrayBuffer;
      fileName: string;
    }
  | {
      type: "analyze";
      mapping: ColumnMapping;
      periodLabel: string;
      fileName: string;
    };

export interface ParsedPayload {
  headers: string[];
  previewRows: RawRecord[];
  totalRows: number;
  detectedMapping: Partial<ColumnMapping>;
  isLargeFile: boolean;
}

export type WorkerResponse =
  | { type: "progress"; label: string }
  | { type: "parsed"; payload: ParsedPayload }
  | { type: "result"; summary: AnalysisSummary }
  | { type: "error"; message: string };

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

let cachedRecords: RawRecord[] = [];

function parseFileBuffer(buffer: ArrayBuffer, fileName: string): {
  headers: string[];
  records: RawRecord[];
} {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".csv")) {
    const decoder = new TextDecoder("utf-8");
    const rawText = decoder
      .decode(buffer)
      .replace(/^\uFEFF/, "")
      .replace(/\r?\n$/, "");

    const parsed = Papa.parse<RawRecord>(rawText, {
      header: true,
      skipEmptyLines: false,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error("Format CSV tidak terbaca. Pastikan memakai pemisah koma atau titik koma yang valid.");
    }

    const headers = (parsed.meta.fields ?? []).filter((h) => h.trim().length > 0);
    return { headers, records: parsed.data };
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const workbook = XLSX.read(new Uint8Array(buffer), { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("File Excel tidak memiliki sheet yang dapat dibaca.");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const records = XLSX.utils.sheet_to_json<RawRecord>(sheet, {
      defval: "",
      raw: false,
    });
    const headerRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    });
    const headers = (headerRows[0] ?? [])
      .map((cell) => String(cell ?? "").trim())
      .filter((h) => h.length > 0);

    return { headers, records };
  }

  throw new Error("Format file belum didukung. Unggah file .csv, .xlsx, atau .xls.");
}

ctx.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === "parse") {
      ctx.postMessage({ type: "progress", label: "Membaca file..." } satisfies WorkerResponse);
      const { headers, records } = parseFileBuffer(msg.buffer, msg.fileName);

      if (headers.length === 0 || records.length === 0) {
        throw new Error("File kosong atau baris header tidak ditemukan.");
      }

      cachedRecords = records;
      const detectedMapping = autoDetectColumnMapping(headers);
      const previewRows = records.slice(0, 3);

      ctx.postMessage({
        type: "parsed",
        payload: {
          headers,
          previewRows,
          totalRows: records.length,
          detectedMapping,
          isLargeFile: records.length > LARGE_FILE_ROW_WARNING,
        },
      } satisfies WorkerResponse);
      return;
    }

    if (msg.type === "analyze") {
      if (cachedRecords.length === 0) {
        throw new Error("Data file belum dimuat. Silakan unggah ulang file.");
      }

      ctx.postMessage({
        type: "progress",
        label: "Fill-Down & normalisasi...",
      } satisfies WorkerResponse);

      const { rows, cleaning } = normalizeRows(cachedRecords, msg.mapping);
      if (rows.length === 0) {
        throw new Error("Tidak ada baris transaksi valid setelah pembersihan. Cek kembali pemetaan kolom.");
      }

      ctx.postMessage({
        type: "progress",
        label: "Menghitung bundling...",
      } satisfies WorkerResponse);

      const summary = analyzeTransactions(rows, {
        periodLabel: msg.periodLabel.trim() || "Periode Utama",
        sourceFile: msg.fileName,
        cleaning,
      });

      ctx.postMessage({ type: "result", summary } satisfies WorkerResponse);
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan saat memproses file.";
    ctx.postMessage({ type: "error", message } satisfies WorkerResponse);
  }
});
