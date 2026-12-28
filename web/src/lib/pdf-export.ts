import type {
  AnalysisSummary,
  ComparisonSummary,
  MenuLifecycleAction,
  PdfExportSelection,
} from "@/core";
import {
  buildStrategyReport,
  createDefaultPdfSelection,
  formatRupiah,
  getPlainAbcLabel,
  getPlainXyzLabel,
} from "@/core";
import {
  formatCompactRupiah,
  formatNumberId,
  formatSignedDiff,
  formatSignedPercent,
} from "./format";

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 18;
const CONTENT_W = PAGE_W - MARGIN * 2; // 174mm
const FOOTER_LIMIT_Y = PAGE_H - 22;
const PT_TO_MM = 0.352778;

type RGB = readonly [number, number, number];
type FontStyle = "normal" | "bold";

const COLORS = {
  graphite: [31, 36, 45] as RGB,
  indigo: [79, 70, 229] as RGB,
  indigoBar: [99, 102, 241] as RGB,
  indigoSoft: [238, 242, 255] as RGB,
  emeraldBg: [236, 253, 245] as RGB,
  emeraldBorder: [167, 243, 208] as RGB,
  amberBg: [255, 251, 235] as RGB,
  amberBorder: [253, 230, 138] as RGB,
  amberText: [146, 64, 14] as RGB,
  roseBg: [255, 241, 242] as RGB,
  roseBorder: [254, 205, 211] as RGB,
  border: [226, 232, 240] as RGB,
  rowAlt: [248, 250, 252] as RGB,
  textPrimary: [24, 28, 36] as RGB,
  textSecondary: [71, 85, 105] as RGB,
  textMuted: [148, 163, 184] as RGB,
  pos: [5, 150, 105] as RGB,
  neg: [225, 29, 72] as RGB,
  white: [255, 255, 255] as RGB,
};

const BRAND_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="9" fill="#1F242D"/>
  <path d="M10.5 5.5H21.5C23.43 5.5 25 7.07 25 9V24.4C25 25.8 23.8 26.5 22.4 26.5C21.1 26.5 20.3 25.3 19 25.3C17.7 25.3 17.3 26.5 16 26.5C14.7 26.5 14.3 25.3 13 25.3C11.7 25.3 10.9 26.5 9.6 26.5C8.2 26.5 7 25.8 7 24.4V9C7 7.07 8.57 5.5 10.5 5.5Z" fill="#FFFFFF"/>
  <rect x="9.5" y="12.5" width="3" height="6" rx="1.5" fill="#1F242D"/>
  <rect x="19.5" y="10.2" width="3" height="8.3" rx="1.5" fill="#1F242D"/>
  <rect x="14.5" y="16" width="3" height="5.5" rx="1.5" fill="#5B52F0"/>
  <rect x="15.15" y="16.65" width="1.7" height="0.9" rx="0.45" fill="#A5B4FC"/>
</svg>`;

const PLAIN_ACTION_LABEL: Record<MenuLifecycleAction, string> = {
  prioritas_stok: "Stok Penuh",
  stok_terukur: "Stok Terukur",
  kurangi_stok: "Kurangi Stok",
  uji_coba_14_hari: "Uji 14 Hari",
  kandidat_hapus: "Evaluasi Hapus",
};

function cleanPdfText(text: string): string {
  return text
    .replace(/[–—]/g, "-")
    .replace(/·/g, " - ")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/×/g, "x")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function slugifyPeriod(label: string): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "ringkasan"
  );
}

async function renderBrandLogoPng(): Promise<string | null> {
  if (typeof document === "undefined") return null;
  try {
    const blob = new Blob([BRAND_ICON_SVG], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("SVG load failed"));
        el.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, 128, 128);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

export async function exportAnalysisPdf(
  summary: AnalysisSummary,
  comparison?: ComparisonSummary | null,
  customSelection?: PdfExportSelection
): Promise<string> {
  const selection = customSelection ?? createDefaultPdfSelection(50, 14);
  const { sections, grossMarginPct, forecastHorizonDays } = selection;

  const report = buildStrategyReport(summary, {
    grossMarginPct,
    forecastHorizonDays,
    comparison,
  });

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const setText = (rgb: RGB) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const setFill = (rgb: RGB) => doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  const setDraw = (rgb: RGB) => doc.setDrawColor(rgb[0], rgb[1], rgb[2]);

  const setTypography = (sizePt: number, style: FontStyle = "normal") => {
    doc.setFont("helvetica", style);
    doc.setFontSize(sizePt);
  };

  // Ukur teks dengan font & ukuran persis sebelum splitTextToSize (anti meluber)
  const measureText = (
    text: string,
    maxWidthMm: number,
    sizePt: number,
    style: FontStyle = "normal",
    lineFactor = 1.32
  ) => {
    setTypography(sizePt, style);
    const safeMax = Math.max(10, maxWidthMm - 1.2);
    const lines = doc.splitTextToSize(cleanPdfText(text), safeMax) as string[];
    const lineH = sizePt * PT_TO_MM * lineFactor;
    const height = Math.max(lineH, lines.length * lineH);
    return { lines, lineH, height };
  };

  const truncate = (
    text: string,
    maxWidthMm: number,
    sizePt: number,
    style: FontStyle = "normal"
  ): string => {
    setTypography(sizePt, style);
    const safe = cleanPdfText(text);
    if (doc.getTextWidth(safe) <= maxWidthMm) return safe;
    let cut = safe;
    while (cut.length > 1 && doc.getTextWidth(`${cut}...`) > maxWidthMm) {
      cut = cut.slice(0, -1);
    }
    return `${cut}...`;
  };

  let y = MARGIN;

  const drawRunningHeader = () => {
    setTypography(8.5, "bold");
    setText(COLORS.graphite);
    doc.text("Waca", MARGIN, 12.5);
    const wW = doc.getTextWidth("Waca");
    setText(COLORS.indigo);
    doc.text("Laku", MARGIN + wW, 12.5);

    setTypography(8, "normal");
    setText(COLORS.textMuted);
    doc.text(
      cleanPdfText(`Laporan Bisnis Kafe  |  ${summary.periodLabel}`),
      PAGE_W - MARGIN,
      12.5,
      { align: "right" }
    );

    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, 15.5, PAGE_W - MARGIN, 15.5);
  };

  const addNewPage = () => {
    doc.addPage();
    drawRunningHeader();
    y = 23;
  };

  const ensureSpace = (neededMm: number): boolean => {
    if (y + neededMm > FOOTER_LIMIT_Y) {
      addNewPage();
      return true;
    }
    return false;
  };

  // Jaga agar section baru tidak terpotong di ujung bawah, tanpa memaksa halaman kosong
  const beginSectionSpace = (minOpeningMm: number, preferFreshIfPastY = 205) => {
    if (y > 32 && (y > preferFreshIfPastY || y + minOpeningMm > FOOTER_LIMIT_Y)) {
      addNewPage();
    } else if (y > 32) {
      y += 4;
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    const titleBlock = measureText(title, CONTENT_W, 11.5, "bold", 1.25);
    const subBlock = subtitle
      ? measureText(subtitle, CONTENT_W, 8.2, "normal", 1.28)
      : null;
    const totalH = titleBlock.height + (subBlock ? subBlock.height + 1.5 : 0) + 6;
    ensureSpace(totalH + 14);

    setTypography(11.5, "bold");
    setText(COLORS.graphite);
    doc.text(titleBlock.lines, MARGIN, y, { lineHeightFactor: 1.25 });
    y += titleBlock.height;

    if (subBlock) {
      y += 0.6;
      setTypography(8.2, "normal");
      setText(COLORS.textSecondary);
      doc.text(subBlock.lines, MARGIN, y, { lineHeightFactor: 1.28 });
      y += subBlock.height;
    }

    y += 1.2;
    setFill(COLORS.indigo);
    doc.rect(MARGIN, y, 18, 0.85, "F");
    setFill(COLORS.border);
    doc.rect(MARGIN + 18, y + 0.3, CONTENT_W - 18, 0.25, "F");
    y += 5.5;
  };

  // Kotak catatan / legenda yang tingginya otomatis mengikuti teks terbungkus
  const drawNoteBox = (opts: {
    title?: string;
    body: string;
    bg: RGB;
    border: RGB;
    titleColor?: RGB;
    bodyColor: RGB;
    fontSize?: number;
    leftAccent?: RGB;
  }) => {
    const padX = opts.leftAccent ? 6 : 4.5;
    const padY = 3.8;
    const fontSize = opts.fontSize ?? 7.8;
    const innerW = CONTENT_W - padX - 4.5;

    const titleM = opts.title
      ? measureText(opts.title, innerW, fontSize + 0.3, "bold", 1.25)
      : null;
    const bodyM = measureText(opts.body, innerW, fontSize, "normal", 1.32);

    const boxH =
      padY * 2 +
      (titleM ? titleM.height + 1.4 : 0) +
      bodyM.height -
      0.8;

    ensureSpace(boxH + 4);

    setFill(opts.bg);
    setDraw(opts.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 2.2, 2.2, "FD");

    if (opts.leftAccent) {
      setFill(opts.leftAccent);
      doc.rect(MARGIN, y, 2.2, boxH, "F");
    }

    let curY = y + padY + fontSize * PT_TO_MM * 0.92;
    if (titleM && opts.title) {
      setTypography(fontSize + 0.3, "bold");
      setText(opts.titleColor ?? opts.bodyColor);
      doc.text(titleM.lines, MARGIN + padX, curY, { lineHeightFactor: 1.25 });
      curY += titleM.height + 1.2;
    }

    setTypography(fontSize, "normal");
    setText(opts.bodyColor);
    doc.text(bodyM.lines, MARGIN + padX, curY, { lineHeightFactor: 1.32 });

    y += boxH + 4.5;
  };

  type TableCol = { label: string; x: number; align?: "left" | "right" };
  const drawTableHeader = (cols: TableCol[]) => {
    ensureSpace(17);
    setFill(COLORS.rowAlt);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, 8.2, 1.2, 1.2, "FD");

    setTypography(7.9, "bold");
    setText(COLORS.textSecondary);
    cols.forEach((c) => {
      doc.text(cleanPdfText(c.label), c.x, y + 5.4, {
        align: c.align ?? "left",
      });
    });
    y += 8.2;
  };

  const drawDashedSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.1) return;
    const dashLen = 1.8;
    const gapLen = 1.3;
    let covered = 0;
    while (covered < dist) {
      const start = covered / dist;
      const end = Math.min(covered + dashLen, dist) / dist;
      doc.line(
        x1 + dx * start,
        y1 + dy * start,
        x1 + dx * end,
        y1 + dy * end
      );
      covered += dashLen + gapLen;
    }
  };

  const printedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  // =========================================================================
  // HEADER HALAMAN 1: IDENTITAS LAPORAN EKSEKUTIF
  // =========================================================================
  const logoSize = 12;
  const logoX = MARGIN;
  const logoY = y - 1;
  const logoPng = await renderBrandLogoPng();

  if (logoPng) {
    doc.addImage(logoPng, "PNG", logoX, logoY, logoSize, logoSize);
  } else {
    setFill(COLORS.graphite);
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 2.8, 2.8, "F");
    setFill(COLORS.white);
    doc.roundedRect(logoX + 2.6, logoY + 2, 6.8, 8, 1.2, 1.2, "F");
    setFill(COLORS.indigo);
    doc.roundedRect(logoX + 5.4, logoY + 6, 1.2, 2.2, 0.5, 0.5, "F");
  }

  const brandTextX = MARGIN + logoSize + 3.5;
  setTypography(17, "bold");
  setText(COLORS.graphite);
  doc.text("Waca", brandTextX, y + 4.5);
  const wacaW = doc.getTextWidth("Waca");
  setText(COLORS.indigo);
  doc.text("Laku", brandTextX + wacaW, y + 4.5);

  setTypography(8.6, "normal");
  setText(COLORS.textSecondary);
  doc.text(
    "Laporan Evaluasi Penjualan & Panduan Strategi Kafe",
    brandTextX,
    y + 10.2
  );

  setTypography(8.8, "bold");
  const pillText = cleanPdfText(summary.periodLabel);
  const pillW = Math.min(54, doc.getTextWidth(pillText) + 9);
  setFill(COLORS.indigoSoft);
  doc.roundedRect(PAGE_W - MARGIN - pillW, y - 0.5, pillW, 7.2, 3.2, 3.2, "F");
  setText(COLORS.indigo);
  doc.text(
    truncate(pillText, pillW - 4, 8.8, "bold"),
    PAGE_W - MARGIN - pillW / 2,
    y + 4.2,
    { align: "center" }
  );

  setTypography(7.6, "normal");
  setText(COLORS.textMuted);
  doc.text(
    `Dicetak ${printedDate}  |  Estimasi Margin ${grossMarginPct}%`,
    PAGE_W - MARGIN,
    y + 10.4,
    { align: "right" }
  );

  y += 14.5;
  setFill(COLORS.indigo);
  doc.rect(MARGIN, y, 28, 1.0, "F");
  setFill(COLORS.border);
  doc.rect(MARGIN + 28, y + 0.35, CONTENT_W - 28, 0.3, "F");
  y += 7.5;

  // =========================================================================
  // BAGIAN 1: POTRET KINERJA UTAMA (4 KPI)
  // =========================================================================
  if (sections.kpi_overview) {
    const kpiCards = [
      {
        label: "Total Omzet",
        value: formatCompactRupiah(summary.kpi.totalRevenue),
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.totalRevenuePct, 1)} vs lalu`
          : formatRupiah(summary.kpi.totalRevenue),
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.totalRevenuePct ?? 0) >= 0,
      },
      {
        label: "Total Transaksi",
        value: `${formatNumberId(summary.kpi.totalReceipts)} struk`,
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.totalReceiptsPct, 1)} vs lalu`
          : `${formatNumberId(summary.kpi.totalItemsSold)} item terjual`,
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.totalReceiptsPct ?? 0) >= 0,
      },
      {
        label: "Rata-rata Struk",
        value: formatRupiah(summary.kpi.averageBasketValue),
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.averageBasketValuePct, 1)} vs lalu`
          : "Belanja per pelanggan",
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.averageBasketValuePct ?? 0) >= 0,
      },
      {
        label: "Item per Struk",
        value: `${summary.kpi.averageItemsPerReceipt.toFixed(2).replace(".", ",")} item`,
        sub: comparison
          ? `${formatSignedDiff(comparison.deltas.averageItemsPerReceiptDiff, 2)} item`
          : `${summary.kpi.uniqueMenuCount} menu aktif`,
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.averageItemsPerReceiptDiff ?? 0) >= 0,
      },
    ];

    ensureSpace(28);
    const cardGap = 3.2;
    const cardW = (CONTENT_W - cardGap * 3) / 4;
    const cardH = 24;

    kpiCards.forEach((card, idx) => {
      const x = MARGIN + idx * (cardW + cardGap);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cardW, cardH, 2.4, 2.4, "FD");

      setTypography(7.8, "normal");
      setText(COLORS.textSecondary);
      doc.text(card.label, x + 3.4, y + 6);

      setTypography(10.8, "bold");
      setText(COLORS.textPrimary);
      doc.text(truncate(card.value, cardW - 6.8, 10.8, "bold"), x + 3.4, y + 13.8);

      setTypography(7.3, card.isDelta ? "bold" : "normal");
      if (card.isDelta) {
        setText(card.positive ? COLORS.pos : COLORS.neg);
      } else {
        setText(COLORS.textMuted);
      }
      doc.text(
        truncate(card.sub, cardW - 6.8, 7.3, card.isDelta ? "bold" : "normal"),
        x + 3.4,
        y + 20.2
      );
    });

    y += cardH + 8;
  }

  // =========================================================================
  // BAGIAN 2: RINGKASAN KONDISI KAFE & SCORECARD KESEHATAN
  // =========================================================================
  if (sections.executive_diagnosis) {
    drawSectionHeading("Ringkasan Kondisi Kafe", report.focusLabel);

    drawNoteBox({
      body: report.executiveSummary,
      bg: COLORS.indigoSoft,
      border: COLORS.border,
      bodyColor: COLORS.textPrimary,
      fontSize: 8.8,
      leftAccent: COLORS.indigo,
    });

    const indCols: TableCol[] = [
      { label: "Indikator Kesehatan", x: MARGIN + 3 },
      { label: "Hasil Data", x: MARGIN + 47 },
      { label: "Status", x: MARGIN + 79 },
      { label: "Artinya untuk Kafe Kamu", x: MARGIN + 103 },
    ];
    drawTableHeader(indCols);

    for (let idx = 0; idx < report.indicators.length; idx += 1) {
      const ind = report.indicators[idx];
      const insightM = measureText(ind.insight, CONTENT_W - 106, 8, "normal", 1.3);
      const rowH = Math.max(10.5, insightM.height + 5);

      if (ensureSpace(rowH + 2)) {
        drawTableHeader(indCols);
      }
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      setTypography(8.1, "bold");
      setText(COLORS.textPrimary);
      doc.text(truncate(ind.label, 42, 8.1, "bold"), MARGIN + 3, y + 5.8);

      setTypography(8.1, "bold");
      setText(COLORS.graphite);
      doc.text(truncate(ind.valueText, 29, 8.1, "bold"), MARGIN + 47, y + 5.8);

      const pillBg =
        ind.status === "sehat"
          ? COLORS.emeraldBg
          : ind.status === "perhatian"
            ? COLORS.amberBg
            : COLORS.roseBg;
      const pillFg =
        ind.status === "sehat"
          ? COLORS.pos
          : ind.status === "perhatian"
            ? COLORS.amberText
            : COLORS.neg;
      const statusText =
        ind.status === "sehat"
          ? "Sehat"
          : ind.status === "perhatian"
            ? "Perhatian"
            : "Perlu Aksi";

      setFill(pillBg);
      doc.roundedRect(MARGIN + 79, y + 2.3, 20.5, 5.2, 2.2, 2.2, "F");
      setTypography(7.1, "bold");
      setText(pillFg);
      doc.text(statusText, MARGIN + 89.25, y + 5.8, { align: "center" });

      setTypography(8, "normal");
      setText(COLORS.textSecondary);
      doc.text(insightM.lines, MARGIN + 103, y + 5.5, { lineHeightFactor: 1.3 });

      y += rowH;
    }

    y += 7;
  }

  // =========================================================================
  // BAGIAN 3: POLA JAM & PROYEKSI PERMINTAAN
  // =========================================================================
  if (sections.kpi_overview) {
    beginSectionSpace(64, 195);
    const peakLabel =
      summary.timePattern.peakHour !== null
        ? `${String(summary.timePattern.peakHour).padStart(2, "0")}:00`
        : "-";
    const quietLabel = summary.timePattern.quietWindow?.label ?? "Tidak ada";

    drawSectionHeading(
      "Pola Jam Ramai & Jam Sepi",
      `Jam tersibuk pukul ${peakLabel}  |  Jendela lengang pukul ${quietLabel}`
    );

    const chartBoxH = 46;
    ensureSpace(chartBoxH + 6);
    setFill(COLORS.white);
    setDraw(COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, chartBoxH, 2.6, 2.6, "FD");

    const hourly = summary.timePattern.hourlyDistribution;
    if (hourly.length > 0) {
      const maxReceipts = Math.max(...hourly.map((h) => h.receiptCount), 1);
      const plotX = MARGIN + 8;
      const plotW = CONTENT_W - 16;
      const plotTop = y + 6.5;
      const plotH = 26.5;
      const baseY = plotTop + plotH;
      const stepW = plotW / hourly.length;
      const barW = Math.min(stepW * 0.56, 6.8);

      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(plotX, plotTop + plotH / 2, plotX + plotW, plotTop + plotH / 2);
      doc.line(plotX, baseY, plotX + plotW, baseY);

      hourly.forEach((point, i) => {
        const ratio = point.receiptCount / maxReceipts;
        const barH = Math.max(
          ratio * plotH,
          point.receiptCount > 0 ? 1.5 : 0
        );
        const bx = plotX + i * stepW + (stepW - barW) / 2;
        const by = baseY - barH;

        setFill(point.isQuietHour ? COLORS.indigoBar : COLORS.graphite);
        doc.roundedRect(bx, by, barW, barH, 0.9, 0.9, "F");

        setTypography(7.1, "normal");
        setText(point.isQuietHour ? COLORS.indigo : COLORS.textMuted);
        doc.text(
          String(point.hour).padStart(2, "0"),
          bx + barW / 2,
          baseY + 4.6,
          { align: "center" }
        );
      });

      const legendY = y + chartBoxH - 3.4;
      setFill(COLORS.graphite);
      doc.circle(MARGIN + 8, legendY - 1, 1.2, "F");
      setTypography(7.6, "normal");
      setText(COLORS.textSecondary);
      doc.text("Jam Normal / Ramai", MARGIN + 11, legendY);

      setFill(COLORS.indigoBar);
      doc.circle(MARGIN + 46, legendY - 1, 1.2, "F");
      setText(COLORS.indigo);
      doc.text(
        truncate(
          `Jam Sepi (di bawah 70% rata-rata: ${quietLabel})`,
          CONTENT_W - 55,
          7.6,
          "normal"
        ),
        MARGIN + 49,
        legendY
      );
    }

    y += chartBoxH + 7;
  }

  if (sections.forecast_chart) {
    beginSectionSpace(86, 175);
    const fc = report.forecast;
    drawSectionHeading(
      `Perkiraan Penjualan ${fc.horizonDays} Hari ke Depan`,
      fc.reliable
        ? `Berdasarkan pola mingguan dari ${fc.operatingDaysUsed} hari transaksi`
        : "Indikasi awal (data harian di bawah 14 hari)"
    );

    if (fc.projected.length === 0) {
      drawNoteBox({
        title: "Data Harian Belum Tersedia di Laporan Ini",
        body: "Unggah file CSV transaksi yang memuat kolom tanggal (atau muat ulang Data Demo) untuk menampilkan grafik perkiraan.",
        bg: COLORS.amberBg,
        border: COLORS.amberBorder,
        titleColor: COLORS.amberText,
        bodyColor: COLORS.amberText,
        fontSize: 8.1,
      });
    } else {
      const totalProjRec = fc.projected.reduce(
        (acc, p) => acc + p.predictedReceipts,
        0
      );
      const totalProjRev = fc.projected.reduce(
        (acc, p) => acc + p.predictedRevenue,
        0
      );

      ensureSpace(22);
      const pGap = 3.2;
      const pW = (CONTENT_W - pGap * 2) / 3;
      const pH = 17.5;
      const projCards = [
        {
          label: `Perkiraan Transaksi (${fc.horizonDays} Hari)`,
          val: `~${formatNumberId(totalProjRec)} struk`,
          accent: false,
        },
        {
          label: `Perkiraan Omzet (${fc.horizonDays} Hari)`,
          val: `~${formatCompactRupiah(totalProjRev)}`,
          accent: false,
        },
        {
          label: "Hari Paling Ramai Berikutnya",
          val: fc.peakPredictedDate
            ? `${fc.peakPredictedDayLabel}, ${fc.peakPredictedDate.slice(5)} (~${formatNumberId(fc.peakPredictedReceipts)} struk)`
            : "-",
          accent: true,
        },
      ];

      projCards.forEach((pc, idx) => {
        const px = MARGIN + idx * (pW + pGap);
        setFill(pc.accent ? COLORS.indigoSoft : COLORS.rowAlt);
        setDraw(pc.accent ? COLORS.indigo : COLORS.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(px, y, pW, pH, 2.2, 2.2, "FD");

        setTypography(7.4, "normal");
        setText(pc.accent ? COLORS.indigo : COLORS.textSecondary);
        doc.text(truncate(pc.label, pW - 6.5, 7.4, "normal"), px + 3.4, y + 5.8);

        setTypography(9.2, "bold");
        setText(COLORS.textPrimary);
        doc.text(truncate(pc.val, pW - 6.5, 9.2, "bold"), px + 3.4, y + 12.8);
      });

      y += pH + 4.5;

      const fcBoxH = 50;
      ensureSpace(fcBoxH + 6);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, fcBoxH, 2.6, 2.6, "FD");

      const histSlice = fc.historical.slice(-14);
      const allPoints = [
        ...histSlice.map((h) => ({
          label: h.date.slice(5),
          val: h.receipts,
          upper: h.receipts,
          lower: h.receipts,
          isProj: false,
        })),
        ...fc.projected.map((p) => ({
          label: p.date.slice(5),
          val: p.predictedReceipts,
          upper: p.upperReceipts,
          lower: p.lowerReceipts,
          isProj: true,
        })),
      ];

      const maxVal = Math.max(...allPoints.map((p) => p.upper), 1);
      const plotX = MARGIN + 9;
      const plotW = CONTENT_W - 18;
      const plotTop = y + 6.5;
      const plotH = 29;
      const baseY = plotTop + plotH;
      const stepX =
        allPoints.length > 1 ? plotW / (allPoints.length - 1) : plotW;

      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(plotX, plotTop + plotH / 2, plotX + plotW, plotTop + plotH / 2);
      doc.line(plotX, baseY, plotX + plotW, baseY);

      const coords = allPoints.map((pt, i) => ({
        x: plotX + i * stepX,
        y: baseY - (pt.val / maxVal) * plotH,
        yUp: baseY - (pt.upper / maxVal) * plotH,
        yLow: baseY - (pt.lower / maxVal) * plotH,
        isProj: pt.isProj,
        label: pt.label,
      }));

      setDraw(COLORS.indigoSoft);
      doc.setLineWidth(2.2);
      coords.forEach((c) => {
        if (c.isProj) doc.line(c.x, c.yUp, c.x, c.yLow);
      });

      for (let i = 1; i < coords.length; i += 1) {
        const prev = coords[i - 1];
        const curr = coords[i];
        if (curr.isProj) {
          setDraw(COLORS.indigo);
          doc.setLineWidth(0.75);
          drawDashedSegment(prev.x, prev.y, curr.x, curr.y);
        } else {
          setDraw(COLORS.graphite);
          doc.setLineWidth(0.7);
          doc.line(prev.x, prev.y, curr.x, curr.y);
        }
      }

      setTypography(7, "normal");
      setText(COLORS.textMuted);
      const labelStep = Math.max(1, Math.ceil(coords.length / 7));
      coords.forEach((c, idx) => {
        if (idx % labelStep === 0 || idx === coords.length - 1) {
          doc.text(c.label, c.x, baseY + 4.6, { align: "center" });
        }
      });

      const legY = y + fcBoxH - 3.4;
      setDraw(COLORS.graphite);
      doc.setLineWidth(0.7);
      doc.line(MARGIN + 8, legY - 1, MARGIN + 15, legY - 1);
      setTypography(7.5, "normal");
      setText(COLORS.textSecondary);
      doc.text("Penjualan Aktual (Struk/Hari)", MARGIN + 17, legY);

      setDraw(COLORS.indigo);
      drawDashedSegment(MARGIN + 64, legY - 1, MARGIN + 71, legY - 1);
      setText(COLORS.indigo);
      doc.text(
        `Perkiraan ${fc.horizonDays} Hari + Rentang Variasi`,
        MARGIN + 73,
        legY
      );

      y += fcBoxH + 7;
    }
  }

  // =========================================================================
  // BAGIAN 4: STRATEGI BISNIS & BATAS DISKON AMAN
  // =========================================================================
  if (sections.growth_stabilization) {
    beginSectionSpace(75, 165);
    drawSectionHeading(
      "Rekomendasi Strategi Bisnis & Batas Diskon Aman",
      `Disusun otomatis dari pola transaksi kafe kamu (asumsi margin kotor ${grossMarginPct}%)`
    );

    // Blok Batas Diskon Aman
    const beTitleM = measureText(
      "Batas Diskon Aman (Minimal Kenaikan Volume Agar Laba Kotor Tidak Turun):",
      CONTENT_W,
      8.5,
      "bold",
      1.25
    );
    ensureSpace(beTitleM.height + 24);
    setTypography(8.5, "bold");
    setText(COLORS.textPrimary);
    doc.text(beTitleM.lines, MARGIN, y + 1, { lineHeightFactor: 1.25 });
    y += beTitleM.height + 2.5;

    const beGap = 2.6;
    const beW = (CONTENT_W - beGap * 4) / 5;
    const beH = 15.5;
    report.breakEvenTable.forEach((row, idx) => {
      const bx = MARGIN + idx * (beW + beGap);
      setFill(
        row.riskLevel === "aman"
          ? COLORS.emeraldBg
          : row.riskLevel === "waspada"
            ? COLORS.amberBg
            : COLORS.roseBg
      );
      setDraw(
        row.riskLevel === "aman"
          ? COLORS.emeraldBorder
          : row.riskLevel === "waspada"
            ? COLORS.amberBorder
            : COLORS.roseBorder
      );
      doc.setLineWidth(0.25);
      doc.roundedRect(bx, y, beW, beH, 2, 2, "FD");

      setTypography(7.5, "normal");
      setText(COLORS.textSecondary);
      doc.text(`Diskon ${row.discountPct}%`, bx + beW / 2, y + 5.3, {
        align: "center",
      });

      setTypography(8.8, "bold");
      setText(
        row.riskLevel === "aman"
          ? COLORS.pos
          : row.riskLevel === "waspada"
            ? COLORS.amberText
            : COLORS.neg
      );
      doc.text(
        row.requiredVolumeLiftPct === null
          ? "Rugi"
          : `Min. +${row.requiredVolumeLiftPct}%`,
        bx + beW / 2,
        y + 11.7,
        { align: "center" }
      );
    });
    y += beH + 7;

    // Kartu Rekomendasi Strategis (Seluruh teks diukur dengan font & lebar persis)
    for (const rec of report.recommendations) {
      const pad = 5;
      const innerW = CONTENT_W - pad * 2; // 164mm
      const colGap = 4;
      const colW = (innerW - colGap) / 2; // 80mm

      const titleM = measureText(rec.title, innerW, 9.8, "bold", 1.25);
      const benefitM = measureText(rec.benefit, colW - 6, 7.9, "normal", 1.3);
      const condM = measureText(rec.bestCondition, colW - 6, 7.9, "normal", 1.3);
      const infoRowH = Math.max(benefitM.height, condM.height) + 9.2;

      const menuText =
        rec.recommendedMenus.length > 0
          ? `Menu Paling Disarankan: ${rec.recommendedMenus
              .map((m) => `${m.name} (${m.role})`)
              .join("  |  ")}`
          : "";
      const menuM = menuText
        ? measureText(menuText, innerW - 7, 7.8, "bold", 1.32)
        : null;
      const menuBoxH = menuM ? menuM.height + 5.2 : 0;

      const stepBlocks = rec.executionSteps.slice(0, 3).map((st, idx) =>
        measureText(`${idx + 1}. ${st}`, innerW - 2, 8.0, "normal", 1.32)
      );
      const stepsH =
        5.2 +
        stepBlocks.reduce((acc, b) => acc + b.height, 0) +
        Math.max(0, stepBlocks.length - 1) * 1.4;

      const riskM = measureText(
        `Perhatian & Risiko: ${rec.risks[0] ?? ""}`,
        innerW - 7,
        7.8,
        "normal",
        1.3
      );
      const riskBoxH = riskM.height + 5.4;

      const cardH =
        12.5 + // baris badge + jarak ke judul
        titleM.height +
        3.2 +
        infoRowH +
        3.2 +
        (menuBoxH > 0 ? menuBoxH + 3.2 : 0) +
        stepsH +
        2.6 +
        riskBoxH +
        4.5;

      ensureSpace(cardH + 4);

      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, cardH, 2.6, 2.6, "FD");

      // Badge Kategori
      const catBg =
        rec.category === "pertumbuhan"
          ? COLORS.emeraldBg
          : rec.category === "stabilisasi"
            ? COLORS.indigoSoft
            : COLORS.rowAlt;
      const catFg =
        rec.category === "pertumbuhan"
          ? COLORS.pos
          : rec.category === "stabilisasi"
            ? COLORS.indigo
            : COLORS.graphite;
      const catLabel =
        rec.category === "pertumbuhan"
          ? "PERTUMBUHAN"
          : rec.category === "stabilisasi"
            ? "STABILISASI"
            : "OPERASIONAL";

      setFill(catBg);
      doc.roundedRect(MARGIN + pad, y + 4.2, 26, 5.2, 2.2, 2.2, "F");
      setTypography(6.8, "bold");
      setText(catFg);
      doc.text(catLabel, MARGIN + pad + 13, y + 7.7, { align: "center" });

      // Target Metrik di kanan atas
      let metricW = 0;
      if (rec.simulatedMetric) {
        const valStr = cleanPdfText(rec.simulatedMetric.value);
        setTypography(8, "bold");
        metricW = Math.min(48, doc.getTextWidth(valStr) + 7);
        setFill(COLORS.indigoSoft);
        doc.roundedRect(
          MARGIN + CONTENT_W - pad - metricW,
          y + 3.9,
          metricW,
          5.8,
          2.2,
          2.2,
          "F"
        );
        setText(COLORS.indigo);
        doc.text(
          truncate(valStr, metricW - 4, 8, "bold"),
          MARGIN + CONTENT_W - pad - metricW / 2,
          y + 7.8,
          { align: "center" }
        );
      }

      // Nama Teori di antara badge & metrik
      const theoryMaxW = innerW - 29 - (metricW > 0 ? metricW + 4 : 0);
      setTypography(7.4, "normal");
      setText(COLORS.textMuted);
      doc.text(
        truncate(rec.theoryName, theoryMaxW, 7.4, "normal"),
        MARGIN + pad + 29,
        y + 7.7
      );

      // Judul Kartu
      let curY = y + 14;
      setTypography(9.8, "bold");
      setText(COLORS.graphite);
      doc.text(titleM.lines, MARGIN + pad, curY, { lineHeightFactor: 1.25 });
      curY += titleM.height + 1.8;

      // 2 Kolom Mini: Manfaat Utama | Cocok Saat Kondisi
      const leftX = MARGIN + pad;
      const rightX = MARGIN + pad + colW + colGap;

      setFill(COLORS.emeraldBg);
      doc.roundedRect(leftX, curY, colW, infoRowH, 1.8, 1.8, "F");
      setTypography(7.1, "bold");
      setText(COLORS.pos);
      doc.text("MANFAAT UTAMA", leftX + 3, curY + 4.4);
      setTypography(7.9, "normal");
      setText(COLORS.textPrimary);
      doc.text(benefitM.lines, leftX + 3, curY + 8.4, { lineHeightFactor: 1.3 });

      setFill(COLORS.indigoSoft);
      doc.roundedRect(rightX, curY, colW, infoRowH, 1.8, 1.8, "F");
      setTypography(7.1, "bold");
      setText(COLORS.indigo);
      doc.text("COCOK SAAT KONDISI", rightX + 3, curY + 4.4);
      setTypography(7.9, "normal");
      setText(COLORS.textPrimary);
      doc.text(condM.lines, rightX + 3, curY + 8.4, { lineHeightFactor: 1.3 });

      curY += infoRowH + 3.2;

      // Strip Menu Paling Disarankan (terbungkus rapi)
      if (menuM && menuBoxH > 0) {
        setFill(COLORS.rowAlt);
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.roundedRect(MARGIN + pad, curY, innerW, menuBoxH, 1.6, 1.6, "FD");
        setTypography(7.8, "bold");
        setText(COLORS.graphite);
        doc.text(menuM.lines, MARGIN + pad + 3.5, curY + 4.8, {
          lineHeightFactor: 1.32,
        });
        curY += menuBoxH + 3.2;
      }

      // Langkah Praktis
      setTypography(8, "bold");
      setText(COLORS.graphite);
      doc.text("Langkah Praktis:", MARGIN + pad, curY + 2.8);
      curY += 6.0;

      setTypography(8.0, "normal");
      setText(COLORS.textSecondary);
      stepBlocks.forEach((b) => {
        doc.text(b.lines, MARGIN + pad + 1, curY, { lineHeightFactor: 1.32 });
        curY += b.height + 1.4;
      });

      curY += 1.2;

      // Kotak Risiko Lembut
      setFill(COLORS.amberBg);
      setDraw(COLORS.amberBorder);
      doc.setLineWidth(0.2);
      doc.roundedRect(MARGIN + pad, curY, innerW, riskBoxH, 1.6, 1.6, "FD");
      setTypography(7.8, "normal");
      setText(COLORS.amberText);
      doc.text(riskM.lines, MARGIN + pad + 3.5, curY + 4.8, {
        lineHeightFactor: 1.3,
      });

      y += cardH + 5;
    }
  }

  // =========================================================================
  // BAGIAN 5: PELUANG PAKET BUNDLING & PETA MENU
  // =========================================================================
  if (sections.bundling_breakeven) {
    beginSectionSpace(65, 185);
    drawSectionHeading(
      "Peluang Paket Bundling Menu",
      "Pasangan menu yang sering dibeli bersama dan paket untuk membantu menu lambat"
    );

    const mbaRows = summary.bundling.strengthen.slice(0, 5);
    if (mbaRows.length > 0) {
      setTypography(9, "bold");
      setText(COLORS.graphite);
      doc.text("1. Paket Penguat (Sering Dibeli Bersama)", MARGIN, y);
      y += 3.8;

      const mbaCols: TableCol[] = [
        { label: "Pasangan Menu", x: MARGIN + 3 },
        { label: "Daya Tarik", x: MARGIN + 94, align: "right" },
        { label: "Beli Bareng", x: MARGIN + 117, align: "right" },
        { label: "Normal", x: MARGIN + 144, align: "right" },
        { label: "Paket (-10%)", x: MARGIN + CONTENT_W - 3, align: "right" },
      ];
      drawTableHeader(mbaCols);

      mbaRows.forEach((item, idx) => {
        const rowH = 8;
        if (ensureSpace(rowH + 2)) {
          drawTableHeader(mbaCols);
        }
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        setTypography(8.3, "bold");
        setText(COLORS.textPrimary);
        doc.text(
          truncate(`${item.antecedent} + ${item.consequent}`, 70, 8.3, "bold"),
          MARGIN + 3,
          y + 5.4
        );

        setText(COLORS.indigo);
        doc.text(`${item.lift.toFixed(1)}x`, MARGIN + 94, y + 5.4, {
          align: "right",
        });

        setTypography(8.3, "normal");
        setText(COLORS.textSecondary);
        doc.text(
          `${Math.round(item.confidence * 100)}%`,
          MARGIN + 117,
          y + 5.4,
          { align: "right" }
        );
        doc.text(formatRupiah(item.normalPrice), MARGIN + 144, y + 5.4, {
          align: "right",
        });

        setTypography(8.3, "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(Math.round(item.normalPrice * 0.9)),
          MARGIN + CONTENT_W - 3,
          y + 5.4,
          { align: "right" }
        );
        y += rowH;
      });

      y += 3;
      drawNoteBox({
        body: "Cara baca: Daya Tarik > 1,0x berarti kecenderungan dibeli bersama lebih kuat daripada kebetulan. Beli Bareng adalah persentase pembeli menu pertama yang ikut memesan pasangannya.",
        bg: COLORS.rowAlt,
        border: COLORS.border,
        bodyColor: COLORS.textSecondary,
        fontSize: 7.5,
      });
    }

    const rescueRows = summary.bundling.rescue.slice(0, 4);
    if (rescueRows.length > 0) {
      ensureSpace(26);
      setTypography(9, "bold");
      setText(COLORS.graphite);
      doc.text(
        "2. Paket Penyelamat (Uji Coba 14 Hari untuk Menu Lambat)",
        MARGIN,
        y
      );
      y += 3.8;

      const rescueCols: TableCol[] = [
        { label: "Menu Laris + Menu Target", x: MARGIN + 3 },
        { label: "Status", x: MARGIN + 98, align: "right" },
        { label: "Terjual", x: MARGIN + 118, align: "right" },
        { label: "Normal", x: MARGIN + 144, align: "right" },
        { label: "Paket (-15%)", x: MARGIN + CONTENT_W - 3, align: "right" },
      ];
      drawTableHeader(rescueCols);

      rescueRows.forEach((item, idx) => {
        const rowH = 8;
        if (ensureSpace(rowH + 2)) {
          drawTableHeader(rescueCols);
        }
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        setTypography(8.3, "bold");
        setText(COLORS.textPrimary);
        doc.text(
          truncate(`${item.anchorItem} + ${item.slowItem}`, 72, 8.3, "bold"),
          MARGIN + 3,
          y + 5.4
        );

        setText(item.slowQuadrant === "Lambat" ? COLORS.neg : COLORS.indigo);
        doc.text(item.slowQuadrant, MARGIN + 98, y + 5.4, { align: "right" });

        setTypography(8.3, "normal");
        setText(COLORS.textSecondary);
        doc.text(formatNumberId(item.slowQty), MARGIN + 118, y + 5.4, {
          align: "right",
        });
        doc.text(formatRupiah(item.normalPrice), MARGIN + 144, y + 5.4, {
          align: "right",
        });

        setTypography(8.3, "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(item.promoPrice),
          MARGIN + CONTENT_W - 3,
          y + 5.4,
          { align: "right" }
        );
        y += rowH;
      });
      y += 6;
    }

    // Peta Performa Menu (Menu Matrix)
    beginSectionSpace(55, 210);
    drawSectionHeading(
      "Peta Performa Menu",
      `Batas tengah periode ini: ${formatNumberId(summary.menuMatrix.medianQty, 1)} porsi terjual  |  Harga ${formatRupiah(summary.menuMatrix.medianPrice)}`
    );

    const matrixCols: TableCol[] = [
      { label: "Nama Menu", x: MARGIN + 3 },
      { label: "Kategori", x: MARGIN + 55 },
      { label: "Terjual", x: MARGIN + 98, align: "right" },
      { label: "Harga", x: MARGIN + 123, align: "right" },
      { label: "Total Omzet", x: MARGIN + 151, align: "right" },
      { label: "Performa", x: MARGIN + CONTENT_W - 3, align: "right" },
    ];
    drawTableHeader(matrixCols);

    summary.menuMatrix.items.slice(0, 22).forEach((item, idx) => {
      const rowH = 7.8;
      if (ensureSpace(rowH + 2)) {
        drawTableHeader(matrixCols);
      }
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      setTypography(8.1, "bold");
      setText(COLORS.textPrimary);
      doc.text(truncate(item.menuName, 49, 8.1, "bold"), MARGIN + 3, y + 5.2);

      setTypography(8.1, "normal");
      setText(COLORS.textSecondary);
      doc.text(truncate(item.category, 25, 8.1, "normal"), MARGIN + 55, y + 5.2);
      doc.text(formatNumberId(item.totalQty), MARGIN + 98, y + 5.2, {
        align: "right",
      });
      doc.text(formatRupiah(item.avgUnitPrice), MARGIN + 123, y + 5.2, {
        align: "right",
      });

      setTypography(8.1, "bold");
      setText(COLORS.graphite);
      doc.text(formatRupiah(item.totalRevenue), MARGIN + 151, y + 5.2, {
        align: "right",
      });

      if (item.quadrant === "Bintang") setText(COLORS.indigo);
      else if (item.quadrant === "Lambat") setText(COLORS.neg);
      else setText(COLORS.textSecondary);
      doc.text(item.quadrant, MARGIN + CONTENT_W - 3, y + 5.2, {
        align: "right",
      });
      y += rowH;
    });

    y += 3.5;
    drawNoteBox({
      body: "Arti Performa: Bintang = laris & harga tinggi  |  Stabil = laris & harga terjangkau  |  Potensial = harga tinggi namun perlu lebih disorot  |  Lambat = penjualan sepi, perlu evaluasi.",
      bg: COLORS.rowAlt,
      border: COLORS.border,
      bodyColor: COLORS.textSecondary,
      fontSize: 7.5,
    });
  }

  // =========================================================================
  // BAGIAN 6: PANDUAN PERSIAPAN STOK HARIAN & EVALUASI MENU
  // =========================================================================
  if (sections.stock_pruning) {
    beginSectionSpace(72, 185);
    const plan = report.stockAndMenuPlan;
    drawSectionHeading(
      "Panduan Persiapan Stok Harian & Evaluasi Menu",
      `${plan.priorityCount} menu prioritas stok penuh  |  ${plan.pruneCandidates.length} menu kandidat evaluasi penghentian`
    );

    drawNoteBox({
      title: "Cara Membaca Tabel Persiapan Stok:",
      body: "Peran Omzet: Utama (penyumbang terbesar), Penopang (menengah), Kecil (minim). Pola Laku: Stabil (rutin tiap hari), Musiman (naik di akhir pekan), Jarang (acak).",
      bg: COLORS.indigoSoft,
      border: COLORS.border,
      titleColor: COLORS.indigo,
      bodyColor: COLORS.textPrimary,
      fontSize: 7.7,
    });

    const stockCols: TableCol[] = [
      { label: "Nama Menu", x: MARGIN + 3 },
      { label: "Peran & Pola", x: MARGIN + 48 },
      { label: "Omzet", x: MARGIN + 94, align: "right" },
      { label: "Sen-Jum", x: MARGIN + 116, align: "right" },
      { label: "Sab-Min", x: MARGIN + 138, align: "right" },
      { label: "Saran Aksi", x: MARGIN + CONTENT_W - 3, align: "right" },
    ];
    drawTableHeader(stockCols);

    plan.items.slice(0, 22).forEach((item, idx) => {
      const rowH = 8;
      if (ensureSpace(rowH + 2)) {
        drawTableHeader(stockCols);
      }
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      setTypography(8.1, "bold");
      setText(COLORS.textPrimary);
      doc.text(truncate(item.menuName, 42, 8.1, "bold"), MARGIN + 3, y + 5.3);

      const plainProfile = `${getPlainAbcLabel(item.abcClass)} - ${getPlainXyzLabel(item.xyzClass)}`;
      setTypography(7.9, "normal");
      setText(COLORS.textSecondary);
      doc.text(truncate(plainProfile, 31, 7.9, "normal"), MARGIN + 48, y + 5.3);

      doc.text(
        `${item.revenueSharePct.toFixed(1).replace(".", ",")}%`,
        MARGIN + 94,
        y + 5.3,
        { align: "right" }
      );

      setTypography(8, "bold");
      setText(COLORS.graphite);
      doc.text(`${item.weekdayPrepTarget} porsi`, MARGIN + 116, y + 5.3, {
        align: "right",
      });
      doc.text(`${item.weekendPrepTarget} porsi`, MARGIN + 138, y + 5.3, {
        align: "right",
      });

      setText(
        item.lifecycleAction === "kandidat_hapus"
          ? COLORS.neg
          : item.lifecycleAction === "prioritas_stok"
            ? COLORS.indigo
            : item.lifecycleAction === "kurangi_stok"
              ? COLORS.amberText
              : COLORS.textSecondary
      );
      doc.text(
        PLAIN_ACTION_LABEL[item.lifecycleAction],
        MARGIN + CONTENT_W - 3,
        y + 5.3,
        { align: "right" }
      );

      y += rowH;
    });

    y += 4.5;

    if (plan.pruneCandidates.length > 0) {
      const names = plan.pruneCandidates
        .map(
          (c) =>
            `${c.menuName} (${c.revenueSharePct.toFixed(1)}% omzet${c.hasHaloSignal ? ", sering dibeli rombongan" : ""})`
        )
        .join("; ");
      drawNoteBox({
        title: "Menu Kandidat Kurangi / Hapus:",
        body: `${names}. Sebelum mencoret menu dari daftar, pastikan 3 hal: (1) bukan menu penarik rombongan (misal teman yang tidak minum kopi tetap mampir karena ada menu ini), (2) tidak memakai bahan yang sama dengan menu Utama, dan (3) bukan karena menu baru rilis atau kemarin sering habis.`,
        bg: COLORS.roseBg,
        border: COLORS.roseBorder,
        titleColor: COLORS.neg,
        bodyColor: COLORS.neg,
        fontSize: 7.9,
      });
    }
  }

  // =========================================================================
  // BAGIAN 7: RENCANA EKSEKUSI 14 HARI & CATATAN TRANSPARANSI
  // =========================================================================
  if (sections.action_plan_risks) {
    beginSectionSpace(75, 185);
    drawSectionHeading(
      "Rencana Langkah 14 Hari & Catatan Penting",
      "Panduan praktik bertahap lalu evaluasi hasilnya lewat tab Bandingkan di WacaLaku"
    );

    for (const phase of report.actionPlan14Days) {
      const taskBlocks = phase.tasks.map((t) =>
        measureText(`- ${t}`, CONTENT_W - 12, 8.2, "normal", 1.32)
      );
      const tasksH =
        taskBlocks.reduce((acc, b) => acc + b.height, 0) +
        Math.max(0, taskBlocks.length - 1) * 1.5;
      const pH = 9.5 + 4.5 + tasksH + 3.5;

      ensureSpace(pH + 4);

      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, pH, 2.4, 2.4, "FD");

      setFill(COLORS.rowAlt);
      doc.roundedRect(MARGIN, y, CONTENT_W, 9.2, 2.4, 2.4, "F");
      setDraw(COLORS.border);
      doc.line(MARGIN, y + 9.2, MARGIN + CONTENT_W, y + 9.2);

      setTypography(9, "bold");
      setText(COLORS.graphite);
      doc.text(truncate(phase.phase, 82, 9, "bold"), MARGIN + 5, y + 6.1);

      setTypography(7.8, "normal");
      setText(COLORS.indigo);
      doc.text(
        truncate(phase.focus, 78, 7.8, "normal"),
        MARGIN + CONTENT_W - 5,
        y + 6.1,
        { align: "right" }
      );

      let taskY = y + 14;
      setTypography(8.2, "normal");
      setText(COLORS.textSecondary);
      taskBlocks.forEach((b) => {
        doc.text(b.lines, MARGIN + 5.5, taskY, { lineHeightFactor: 1.32 });
        taskY += b.height + 1.5;
      });

      y += pH + 4.5;
    }

    // Kotak Transparansi & Batasan Data POS
    const limBlocks = report.assumptions.dataLimitations.map((l) =>
      measureText(`- ${l}`, CONTENT_W - 12, 7.9, "normal", 1.3)
    );
    const limTotalH =
      limBlocks.reduce((acc, b) => acc + b.height, 0) +
      Math.max(0, limBlocks.length - 1) * 1.4;
    const limH = 11 + limTotalH + 4;

    ensureSpace(limH + 14);

    setFill(COLORS.amberBg);
    setDraw(COLORS.amberBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, limH, 2.4, 2.4, "FD");

    setTypography(8.5, "bold");
    setText(COLORS.amberText);
    doc.text(
      "Catatan Transparansi & Batasan Data Kasir (Wajib Cek Lapangan)",
      MARGIN + 5,
      y + 6.2
    );

    let limY = y + 11.4;
    setTypography(7.9, "normal");
    limBlocks.forEach((b) => {
      doc.text(b.lines, MARGIN + 5.5, limY, { lineHeightFactor: 1.3 });
      limY += b.height + 1.4;
    });

    y += limH + 5;
  }

  // Strip Sumber Data (terbungkus aman)
  drawNoteBox({
    body: `Sumber file: ${summary.sourceFile}  |  Baris valid: ${formatNumberId(summary.cleaning.validRows)}  |  Fill-Down: ${formatNumberId(summary.cleaning.fillDownRows)}  |  Dilewati: ${formatNumberId(summary.cleaning.skippedRows)}`,
    bg: COLORS.rowAlt,
    border: COLORS.border,
    bodyColor: COLORS.textSecondary,
    fontSize: 7.6,
  });

  // =========================================================================
  // FOOTER SEMUA HALAMAN
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, PAGE_H - 15, PAGE_W - MARGIN, PAGE_H - 15);

    setTypography(7.5, "normal");
    setText(COLORS.textMuted);
    doc.text(
      "WacaLaku  |  Diproses 100% lokal di browser (file transaksi mentah tidak dikirim ke server)",
      MARGIN,
      PAGE_H - 10
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 10, {
      align: "right",
    });
  }

  const fileName = `WacaLaku_Laporan_${slugifyPeriod(summary.periodLabel)}.pdf`;
  doc.save(fileName);
  return fileName;
}
