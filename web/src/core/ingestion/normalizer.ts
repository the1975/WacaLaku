import type {
  CleaningSummary,
  ColumnMapping,
  NormalizedTransactionRow,
  RawRecord,
} from "../types/analytics";

export const LARGE_FILE_ROW_WARNING = 100_000;

const VOID_KEYWORDS = ["void", "batal", "cancel", "refund"] as const;

const HEADER_ALIASES: Record<keyof ColumnMapping, string[]> = {
  receiptId: [
    "no struk",
    "nomor struk",
    "receipt",
    "receipt_id",
    "receipt no",
    "invoice",
    "no invoice",
    "order id",
    "id transaksi",
    "no transaksi",
    "kode transaksi",
    "bill no",
  ],
  date: ["tanggal", "tgl", "date", "waktu transaksi", "created at", "tanggal transaksi"],
  time: ["jam", "waktu", "time", "pukul", "jam transaksi"],
  menuName: [
    "nama menu",
    "menu",
    "nama produk",
    "produk",
    "item",
    "nama item",
    "item name",
    "product name",
  ],
  category: ["kategori", "category", "grup", "group", "jenis"],
  qty: ["qty", "jumlah", "quantity", "jml", "kuantitas", "pcs"],
  unitPrice: [
    "harga satuan",
    "harga",
    "price",
    "unit price",
    "harga jual",
    "satuan",
  ],
  subtotal: ["subtotal", "sub total", "total harga", "total", "gross sales", "omzet"],
};

export function normalizeText(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function parsePrice(raw: unknown): number | null {
  let cleaned = String(raw ?? "").trim();
  if (!cleaned) return null;

  cleaned = cleaned.replace(/rp\.?/gi, "").trim();

  if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, "");
  } else {
    cleaned = cleaned.replace(/,/g, "");
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseQty(raw: unknown): number | null {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/,/g, ".");
  if (!cleaned) return null;

  const val = Number(cleaned);
  if (!Number.isFinite(val) || val <= 0 || !Number.isInteger(val)) {
    return null;
  }
  return val;
}

export function parseDate(raw: unknown): { dateStr: string; dayIndex: number } | null {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) return null;

  let year: number;
  let month: number;
  let day: number;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
  const localMatch = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(cleaned);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (localMatch) {
    day = Number(localMatch[1]);
    month = Number(localMatch[2]);
    year = Number(localMatch[3]);
  } else {
    return null;
  }

  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }

  const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  // Konversi JS UTC getUTCDay() (0=Min..6=Sab) -> 0=Sen..6=Min
  const dayIndex = (dt.getUTCDay() + 6) % 7;

  return { dateStr, dayIndex };
}

export function parseHour(raw: unknown): number | null {
  const cleaned = String(raw ?? "").trim();
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(cleaned);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
    return hour;
  }
  return null;
}

export function autoDetectColumnMapping(headers: string[]): Partial<ColumnMapping> {
  const normalizedHeaders = headers.map((h) => ({
    original: h,
    clean: h.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " "),
  }));

  const result: Partial<ColumnMapping> = {};
  const used = new Set<string>();

  (Object.keys(HEADER_ALIASES) as Array<keyof ColumnMapping>).forEach((field) => {
    const aliases = HEADER_ALIASES[field];

    // Prioritas 1: kecocokan persis
    const exact = normalizedHeaders.find(
      (h) => !used.has(h.original) && aliases.includes(h.clean)
    );
    if (exact) {
      result[field] = exact.original;
      used.add(exact.original);
      return;
    }

    // Prioritas 2: mengandung kata kunci
    const partial = normalizedHeaders.find(
      (h) =>
        !used.has(h.original) &&
        aliases.some((alias) => h.clean.includes(alias) || alias.includes(h.clean))
    );
    if (partial) {
      result[field] = partial.original;
      used.add(partial.original);
    }
  });

  return result;
}

export function normalizeRows(
  records: RawRecord[],
  mapping: ColumnMapping
): { rows: NormalizedTransactionRow[]; cleaning: CleaningSummary } {
  const validRows: NormalizedTransactionRow[] = [];
  let rawRows = 0;
  let skippedRows = 0;
  let fillDownRows = 0;

  let lastReceiptId = "";
  let lastDateStr = "";
  let lastTimeStr = "";

  for (const row of records) {
    rawRows += 1;

    const rawId = String(row[mapping.receiptId] ?? "").trim();
    const rawDate = String(row[mapping.date] ?? "").trim();
    const rawTime = String(row[mapping.time] ?? "").trim();
    const rawMenu = normalizeText(row[mapping.menuName]);
    const rawCategory = mapping.category
      ? normalizeText(row[mapping.category]) || "Lainnya"
      : "Lainnya";
    const rawQty = String(row[mapping.qty] ?? "").trim();
    const rawPrice = String(row[mapping.unitPrice] ?? "").trim();
    const rawSubtotal = mapping.subtotal ? String(row[mapping.subtotal] ?? "").trim() : "";

    if (!rawId && !rawDate && !rawTime && !rawMenu && !rawQty && !rawPrice) {
      skippedRows += 1;
      continue;
    }

    const lowerMenu = rawMenu.toLowerCase();
    if (!rawMenu || VOID_KEYWORDS.some((kw) => lowerMenu.includes(kw))) {
      skippedRows += 1;
      continue;
    }

    let usedFillDown = false;
    let receiptId = rawId;
    let dateStr = rawDate;
    let timeStr = rawTime;

    if (!receiptId && lastReceiptId) {
      receiptId = lastReceiptId;
      dateStr = dateStr || lastDateStr;
      timeStr = timeStr || lastTimeStr;
      usedFillDown = true;
    }

    const parsedDate = parseDate(dateStr);
    const hour = parseHour(timeStr);
    const qty = parseQty(rawQty);
    const unitPrice = parsePrice(rawPrice);
    let subtotal = parsePrice(rawSubtotal);

    if (
      !receiptId ||
      !parsedDate ||
      hour === null ||
      qty === null ||
      unitPrice === null ||
      unitPrice <= 0
    ) {
      skippedRows += 1;
      continue;
    }

    if (subtotal === null || subtotal <= 0) {
      subtotal = unitPrice * qty;
    }

    if (rawId) {
      lastReceiptId = receiptId;
      lastDateStr = dateStr;
      lastTimeStr = timeStr;
    }

    if (usedFillDown) {
      fillDownRows += 1;
    }

    validRows.push({
      receiptId,
      date: parsedDate.dateStr,
      dayIndex: parsedDate.dayIndex,
      hour,
      menuName: rawMenu,
      category: rawCategory,
      qty,
      unitPrice: roundTo(unitPrice, 2),
      subtotal: roundTo(subtotal, 2),
    });
  }

  return {
    rows: validRows,
    cleaning: {
      rawRows,
      validRows: validRows.length,
      skippedRows,
      fillDownRows,
    },
  };
}
