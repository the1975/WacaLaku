import type { AnalysisSummary, ComparisonSummary } from "@/core";
import { formatRupiah } from "@/core";
import {
  formatCompactRupiah,
  formatNumberId,
  formatSignedDiff,
  formatSignedPercent,
} from "./format";

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 20;
const CONTENT_W = PAGE_W - MARGIN * 2; // 170mm

type RGB = readonly [number, number, number];

const COLORS = {
  graphite: [31, 36, 45] as RGB,
  indigo: [79, 70, 229] as RGB,
  indigoBar: [99, 102, 241] as RGB,
  indigoSoft: [238, 242, 255] as RGB,
  border: [226, 232, 240] as RGB,
  rowAlt: [248, 250, 252] as RGB,
  textPrimary: [24, 28, 36] as RGB,
  textSecondary: [75, 85, 99] as RGB,
  textMuted: [148, 163, 184] as RGB,
  pos: [0, 168, 70] as RGB,
  neg: [225, 29, 72] as RGB,
  white: [255, 255, 255] as RGB,
};

function truncateText(
  doc: { getTextWidth: (text: string) => number },
  text: string,
  maxWidth: number
): string {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && doc.getTextWidth(`${cut}...`) > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

function slugifyPeriod(label: string): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "ringkasan"
  );
}

export async function exportAnalysisPdf(
  summary: AnalysisSummary,
  comparison?: ComparisonSummary | null
): Promise<string> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const setText = (rgb: RGB) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const setFill = (rgb: RGB) => doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  const setDraw = (rgb: RGB) => doc.setDrawColor(rgb[0], rgb[1], rgb[2]);

  const printedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  // --- HALAMAN 1: HEADER ---
  let y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  setText(COLORS.graphite);
  doc.text("WacaLaku", MARGIN, y + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  setText(COLORS.textSecondary);
  doc.text("Laporan Analitik Transaksi & Strategi Bundling", MARGIN, y + 9.5);

  // Pill periode di kanan atas
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const pillText = summary.periodLabel;
  const pillW = doc.getTextWidth(pillText) + 7;
  setFill(COLORS.indigoSoft);
  doc.roundedRect(PAGE_W - MARGIN - pillW, y - 1, pillW, 6.5, 3, 3, "F");
  setText(COLORS.indigo);
  doc.text(pillText, PAGE_W - MARGIN - pillW / 2, y + 3.4, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  setText(COLORS.textMuted);
  doc.text(`Dicetak ${printedDate}`, PAGE_W - MARGIN, y + 9.5, {
    align: "right",
  });

  y += 13;
  setFill(COLORS.indigo);
  doc.rect(MARGIN, y, 22, 0.9, "F");
  setFill(COLORS.border);
  doc.rect(MARGIN + 22, y + 0.3, CONTENT_W - 22, 0.3, "F");
  y += 6;

  // --- 4 KARTU KPI ---
  const kpiCards = [
    {
      label: "Total Omzet",
      value: formatCompactRupiah(summary.kpi.totalRevenue),
      sub: comparison
        ? formatSignedPercent(comparison.deltas.totalRevenuePct, 1)
        : formatRupiah(summary.kpi.totalRevenue),
      isDelta: Boolean(comparison),
      positive: (comparison?.deltas.totalRevenuePct ?? 0) >= 0,
    },
    {
      label: "Total Struk",
      value: formatNumberId(summary.kpi.totalReceipts),
      sub: comparison
        ? formatSignedPercent(comparison.deltas.totalReceiptsPct, 1)
        : `${formatNumberId(summary.kpi.totalItemsSold)} item terjual`,
      isDelta: Boolean(comparison),
      positive: (comparison?.deltas.totalReceiptsPct ?? 0) >= 0,
    },
    {
      label: "Rata-rata Struk",
      value: formatRupiah(summary.kpi.averageBasketValue),
      sub: comparison
        ? formatSignedPercent(comparison.deltas.averageBasketValuePct, 1)
        : "Per transaksi",
      isDelta: Boolean(comparison),
      positive: (comparison?.deltas.averageBasketValuePct ?? 0) >= 0,
    },
    {
      label: "Item per Struk",
      value: summary.kpi.averageItemsPerReceipt.toFixed(2).replace(".", ","),
      sub: comparison
        ? formatSignedDiff(comparison.deltas.averageItemsPerReceiptDiff, 2)
        : `${summary.kpi.uniqueMenuCount} menu aktif`,
      isDelta: Boolean(comparison),
      positive: (comparison?.deltas.averageItemsPerReceiptDiff ?? 0) >= 0,
    },
  ];

  const cardGap = 3.5;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 22;

  kpiCards.forEach((card, idx) => {
    const x = MARGIN + idx * (cardW + cardGap);
    setFill(COLORS.white);
    setDraw(COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setText(COLORS.textSecondary);
    doc.text(card.label, x + 3, y + 5.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    setText(COLORS.textPrimary);
    doc.text(truncateText(doc, card.value, cardW - 6), x + 3, y + 12.5);

    doc.setFont("helvetica", card.isDelta ? "bold" : "normal");
    doc.setFontSize(7.5);
    if (card.isDelta) {
      setText(card.positive ? COLORS.pos : COLORS.neg);
    } else {
      setText(COLORS.textMuted);
    }
    doc.text(truncateText(doc, card.sub, cardW - 6), x + 3, y + 18.2);
  });

  y += cardH + 7;

  // --- POLA JAM RAMAI & SEPI (GRAFIK VEKTOR RINGKAS) ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  setText(COLORS.textPrimary);
  doc.text("Pola Jam Ramai & Sepi", MARGIN, y);

  const peakLabel =
    summary.timePattern.peakHour !== null
      ? `${String(summary.timePattern.peakHour).padStart(2, "0")}:00`
      : "—";
  const quietLabel = summary.timePattern.quietWindow?.label ?? "—";

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  setText(COLORS.textSecondary);
  doc.text(
    `Jam Puncak: ${peakLabel}   |   Target Promo Jam Sepi: ${quietLabel}`,
    PAGE_W - MARGIN,
    y,
    { align: "right" }
  );
  y += 3.5;

  const chartBoxH = 38;
  setFill(COLORS.white);
  setDraw(COLORS.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, y, CONTENT_W, chartBoxH, 2.5, 2.5, "FD");

  const hourly = summary.timePattern.hourlyDistribution;
  if (hourly.length > 0) {
    const maxReceipts = Math.max(...hourly.map((h) => h.receiptCount), 1);
    const plotX = MARGIN + 6;
    const plotW = CONTENT_W - 12;
    const plotTop = y + 6;
    const plotH = 22;
    const baseY = plotTop + plotH;
    const stepW = plotW / hourly.length;
    const barW = Math.min(stepW * 0.58, 6.5);

    // Garis dasar
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(plotX, baseY, plotX + plotW, baseY);

    hourly.forEach((point, i) => {
      const ratio = point.receiptCount / maxReceipts;
      const barH = Math.max(ratio * plotH, point.receiptCount > 0 ? 1.2 : 0);
      const bx = plotX + i * stepW + (stepW - barW) / 2;
      const by = baseY - barH;

      setFill(point.isQuietHour ? COLORS.indigoBar : COLORS.graphite);
      doc.roundedRect(bx, by, barW, barH, 0.8, 0.8, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      setText(point.isQuietHour ? COLORS.indigo : COLORS.textMuted);
      doc.text(
        String(point.hour).padStart(2, "0"),
        bx + barW / 2,
        baseY + 4,
        { align: "center" }
      );
    });

    // Legenda kecil di bawah grafik
    const legendY = y + chartBoxH - 3.2;
    setFill(COLORS.graphite);
    doc.circle(MARGIN + 7, legendY - 1, 1.1, "F");
    doc.setFontSize(7);
    setText(COLORS.textSecondary);
    doc.text("Ramai", MARGIN + 9.5, legendY);

    setFill(COLORS.indigoBar);
    doc.circle(MARGIN + 24, legendY - 1, 1.1, "F");
    setText(COLORS.indigo);
    doc.text(`Sepi (${quietLabel})`, MARGIN + 26.5, legendY);
  }

  y += chartBoxH + 8;

  // --- REKOMENDASI BUNDLING PENGUAT (MBA) ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  setText(COLORS.textPrimary);
  doc.text("Rekomendasi Bundling Penguat (MBA)", MARGIN, y);
  y += 3.5;

  const mbaRows = summary.bundling.strengthen.slice(0, 5);
  const drawTableHeader = (
    cols: Array<{ label: string; x: number; align?: "left" | "right" }>
  ) => {
    setFill(COLORS.rowAlt);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN, y, CONTENT_W, 7, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setText(COLORS.textSecondary);
    cols.forEach((c) => {
      doc.text(c.label, c.x, y + 4.7, { align: c.align ?? "left" });
    });
    y += 7;
  };

  if (mbaRows.length > 0) {
    drawTableHeader([
      { label: "Paket Menu", x: MARGIN + 2.5 },
      { label: "Lift", x: MARGIN + 92, align: "right" },
      { label: "Conf", x: MARGIN + 109, align: "right" },
      { label: "Normal", x: MARGIN + 134, align: "right" },
      { label: "Diskon", x: MARGIN + 147, align: "right" },
      { label: "Promo", x: MARGIN + CONTENT_W - 2.5, align: "right" },
    ]);

    mbaRows.forEach((item, idx) => {
      const rowH = 6.8;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(COLORS.textPrimary);
      doc.text(
        truncateText(doc, `${item.antecedent} + ${item.consequent}`, 76),
        MARGIN + 2.5,
        y + 4.6
      );

      doc.setFont("helvetica", "bold");
      setText(COLORS.indigo);
      doc.text(`${item.lift.toFixed(2)}x`, MARGIN + 92, y + 4.6, {
        align: "right",
      });

      doc.setFont("helvetica", "normal");
      setText(COLORS.textSecondary);
      doc.text(`${Math.round(item.confidence * 100)}%`, MARGIN + 109, y + 4.6, {
        align: "right",
      });
      doc.text(formatRupiah(item.normalPrice), MARGIN + 134, y + 4.6, {
        align: "right",
      });
      doc.text(`${item.defaultDiscountPct}%`, MARGIN + 147, y + 4.6, {
        align: "right",
      });

      doc.setFont("helvetica", "bold");
      setText(COLORS.graphite);
      doc.text(
        formatRupiah(item.promoPrice),
        MARGIN + CONTENT_W - 2.5,
        y + 4.6,
        { align: "right" }
      );

      y += rowH;
    });
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    setText(COLORS.textSecondary);
    doc.text(
      "Belum ada pasangan MBA memenuhi ambang minimum. Gunakan Bundling Penyelamat di bawah.",
      MARGIN,
      y + 4
    );
    y += 9;
  }

  y += 7;

  // --- REKOMENDASI BUNDLING PENYELAMAT ---
  const rescueRows = summary.bundling.rescue.slice(0, 4);
  if (rescueRows.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    setText(COLORS.textPrimary);
    doc.text("Bundling Penyelamat (Menu Lambat)", MARGIN, y);
    y += 3.5;

    drawTableHeader([
      { label: "Menu Jangkar + Target", x: MARGIN + 2.5 },
      { label: "Kuadran", x: MARGIN + 104, align: "right" },
      { label: "Terjual", x: MARGIN + 122, align: "right" },
      { label: "Normal", x: MARGIN + 145, align: "right" },
      { label: "Promo (15%)", x: MARGIN + CONTENT_W - 2.5, align: "right" },
    ]);

    rescueRows.forEach((item, idx) => {
      const rowH = 6.8;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(COLORS.textPrimary);
      doc.text(
        truncateText(doc, `${item.anchorItem} + ${item.slowItem}`, 80),
        MARGIN + 2.5,
        y + 4.6
      );

      doc.setFont("helvetica", "normal");
      setText(item.slowQuadrant === "Lambat" ? COLORS.neg : COLORS.indigo);
      doc.text(item.slowQuadrant, MARGIN + 104, y + 4.6, { align: "right" });

      setText(COLORS.textSecondary);
      doc.text(formatNumberId(item.slowQty), MARGIN + 122, y + 4.6, {
        align: "right",
      });
      doc.text(formatRupiah(item.normalPrice), MARGIN + 145, y + 4.6, {
        align: "right",
      });

      doc.setFont("helvetica", "bold");
      setText(COLORS.graphite);
      doc.text(
        formatRupiah(item.promoPrice),
        MARGIN + CONTENT_W - 2.5,
        y + 4.6,
        { align: "right" }
      );

      y += rowH;
    });
  }

  // --- HALAMAN 2: RINGKASAN MENU MATRIX (MAKSIMAL 2 HALAMAN PADAT) ---
  doc.addPage();
  y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  setText(COLORS.graphite);
  doc.text("Ringkasan Menu Matrix", MARGIN, y + 3);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  setText(COLORS.textSecondary);
  doc.text(
    `Median Volume: ${formatNumberId(summary.menuMatrix.medianQty, 1)}   |   Median Harga: ${formatRupiah(summary.menuMatrix.medianPrice)}`,
    PAGE_W - MARGIN,
    y + 3,
    { align: "right" }
  );

  y += 7;
  setFill(COLORS.indigo);
  doc.rect(MARGIN, y, 18, 0.7, "F");
  setFill(COLORS.border);
  doc.rect(MARGIN + 18, y + 0.2, CONTENT_W - 18, 0.25, "F");
  y += 5;

  drawTableHeader([
    { label: "Nama Menu", x: MARGIN + 2.5 },
    { label: "Kategori", x: MARGIN + 68 },
    { label: "Terjual", x: MARGIN + 106, align: "right" },
    { label: "Harga", x: MARGIN + 127, align: "right" },
    { label: "Omzet", x: MARGIN + 150, align: "right" },
    { label: "Kuadran", x: MARGIN + CONTENT_W - 2.5, align: "right" },
  ]);

  const MAX_MATRIX_ROWS = 30;
  const visibleItems = summary.menuMatrix.items.slice(0, MAX_MATRIX_ROWS);
  const hiddenCount = summary.menuMatrix.items.length - visibleItems.length;

  visibleItems.forEach((item, idx) => {
    const rowH = 6.6;
    if (idx % 2 === 1) {
      setFill(COLORS.rowAlt);
      doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
    }
    setDraw(COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setText(COLORS.textPrimary);
    doc.text(truncateText(doc, item.menuName, 60), MARGIN + 2.5, y + 4.5);

    doc.setFont("helvetica", "normal");
    setText(COLORS.textSecondary);
    doc.text(truncateText(doc, item.category, 26), MARGIN + 68, y + 4.5);
    doc.text(formatNumberId(item.totalQty), MARGIN + 106, y + 4.5, {
      align: "right",
    });
    doc.text(formatRupiah(item.avgUnitPrice), MARGIN + 127, y + 4.5, {
      align: "right",
    });

    doc.setFont("helvetica", "bold");
    setText(COLORS.graphite);
    doc.text(formatRupiah(item.totalRevenue), MARGIN + 150, y + 4.5, {
      align: "right",
    });

    doc.setFont("helvetica", "bold");
    if (item.quadrant === "Bintang") setText(COLORS.indigo);
    else if (item.quadrant === "Lambat") setText(COLORS.neg);
    else setText(COLORS.textSecondary);
    doc.text(item.quadrant, MARGIN + CONTENT_W - 2.5, y + 4.5, {
      align: "right",
    });

    y += rowH;
  });

  if (hiddenCount > 0) {
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setText(COLORS.textMuted);
    doc.text(
      `+ ${formatNumberId(hiddenCount)} menu lainnya tersedia di tampilan dashboard interaktif.`,
      MARGIN,
      y
    );
  }

  // --- RINGKASAN DATA CLEANING DI BAGIAN BAWAH HALAMAN 2 ---
  const infoY = Math.min(y + 8, PAGE_H - MARGIN - 16);
  setFill(COLORS.rowAlt);
  setDraw(COLORS.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN, infoY, CONTENT_W, 11, 2, 2, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  setText(COLORS.textSecondary);
  doc.text(
    `Sumber: ${summary.sourceFile}  ·  Baris valid: ${formatNumberId(summary.cleaning.validRows)}  ·  Fill-Down: ${formatNumberId(summary.cleaning.fillDownRows)}  ·  Dilewati: ${formatNumberId(summary.cleaning.skippedRows)}`,
    MARGIN + 3.5,
    infoY + 6.7
  );

  // --- FOOTER SEMUA HALAMAN ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setText(COLORS.textMuted);
    doc.text(
      "WacaLaku · Analitik lokal di browser (file mentah tidak dikirim ke server)",
      MARGIN,
      PAGE_H - 9.5
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 9.5, {
      align: "right",
    });
  }

  const fileName = `WacaLaku_Laporan_${slugifyPeriod(summary.periodLabel)}.pdf`;
  doc.save(fileName);
  return fileName;
}
