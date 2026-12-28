import type {
  AnalysisSummary,
  ComparisonSummary,
  PdfExportSelection,
} from "@/core";
import {
  buildStrategyReport,
  createDefaultPdfSelection,
  formatRupiah,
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
const FOOTER_LIMIT_Y = PAGE_H - 20;

type RGB = readonly [number, number, number];

const COLORS = {
  graphite: [31, 36, 45] as RGB,
  indigo: [79, 70, 229] as RGB,
  indigoBar: [99, 102, 241] as RGB,
  indigoSoft: [238, 242, 255] as RGB,
  amberBg: [255, 251, 235] as RGB,
  amberBorder: [253, 230, 138] as RGB,
  amberText: [146, 64, 14] as RGB,
  roseBg: [255, 241, 242] as RGB,
  roseBorder: [254, 205, 211] as RGB,
  border: [226, 232, 240] as RGB,
  rowAlt: [248, 250, 252] as RGB,
  textPrimary: [24, 28, 36] as RGB,
  textSecondary: [75, 85, 99] as RGB,
  textMuted: [148, 163, 184] as RGB,
  pos: [0, 168, 70] as RGB,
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

function cleanPdfText(text: string): string {
  return text
    .replace(/[–—]/g, "-")
    .replace(/·/g, "|")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/×/g, "x")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function truncateText(
  doc: { getTextWidth: (text: string) => number },
  text: string,
  maxWidth: number
): string {
  const safe = cleanPdfText(text);
  if (doc.getTextWidth(safe) <= maxWidth) return safe;
  let cut = safe;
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

  let y = MARGIN;

  const addNewPage = () => {
    doc.addPage();
    y = MARGIN;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > FOOTER_LIMIT_Y) {
      addNewPage();
    }
  };

  const drawSectionHeading = (title: string, rightNote?: string) => {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    setText(COLORS.graphite);
    doc.text(cleanPdfText(title), MARGIN, y);

    if (rightNote) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      setText(COLORS.textSecondary);
      doc.text(cleanPdfText(rightNote), PAGE_W - MARGIN, y, { align: "right" });
    }

    y += 2;
    setFill(COLORS.indigo);
    doc.rect(MARGIN, y, 16, 0.7, "F");
    setFill(COLORS.border);
    doc.rect(MARGIN + 16, y + 0.2, CONTENT_W - 16, 0.25, "F");
    y += 4.5;
  };

  const drawTableHeader = (
    cols: Array<{ label: string; x: number; align?: "left" | "right" }>
  ) => {
    ensureSpace(14);
    setFill(COLORS.rowAlt);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN, y, CONTENT_W, 6.8, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setText(COLORS.textSecondary);
    cols.forEach((c) => {
      doc.text(cleanPdfText(c.label), c.x, y + 4.5, {
        align: c.align ?? "left",
      });
    });
    y += 6.8;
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
    const dashLen = 1.6;
    const gapLen = 1.2;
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
  // HEADER HALAMAN 1: LOGO MASKOT WACALAKU + WORDMARK + PERIODE
  // =========================================================================
  const logoSize = 10.5;
  const logoX = MARGIN;
  const logoY = y - 1;
  const logoPng = await renderBrandLogoPng();

  if (logoPng) {
    doc.addImage(logoPng, "PNG", logoX, logoY, logoSize, logoSize);
  } else {
    setFill(COLORS.graphite);
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 2.6, 2.6, "F");
    setFill(COLORS.white);
    doc.roundedRect(logoX + 2.3, logoY + 1.8, 5.9, 6.9, 1.1, 1.1, "F");
    setFill(COLORS.graphite);
    doc.roundedRect(logoX + 3.1, logoY + 4.1, 1.0, 2.0, 0.4, 0.4, "F");
    doc.roundedRect(logoX + 6.4, logoY + 3.3, 1.0, 2.8, 0.4, 0.4, "F");
    setFill(COLORS.indigo);
    doc.roundedRect(logoX + 4.75, logoY + 5.2, 1.0, 1.8, 0.4, 0.4, "F");
  }

  const brandTextX = MARGIN + logoSize + 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  setText(COLORS.graphite);
  doc.text("Waca", brandTextX, y + 4);
  const wacaW = doc.getTextWidth("Waca");
  setText(COLORS.indigo);
  doc.text("Laku", brandTextX + wacaW, y + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  setText(COLORS.textSecondary);
  doc.text(
    "Laporan Analitik Transaksi & Rekomendasi Strategi Bisnis F&B",
    brandTextX,
    y + 9.2
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  const pillText = cleanPdfText(summary.periodLabel);
  const pillW = doc.getTextWidth(pillText) + 7;
  setFill(COLORS.indigoSoft);
  doc.roundedRect(PAGE_W - MARGIN - pillW, y - 1, pillW, 6.5, 3, 3, "F");
  setText(COLORS.indigo);
  doc.text(pillText, PAGE_W - MARGIN - pillW / 2, y + 3.3, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  setText(COLORS.textMuted);
  doc.text(
    `Dicetak ${printedDate} | Asumsi Margin ${grossMarginPct}%`,
    PAGE_W - MARGIN,
    y + 9.2,
    { align: "right" }
  );

  y += 13;
  setFill(COLORS.indigo);
  doc.rect(MARGIN, y, 24, 0.9, "F");
  setFill(COLORS.border);
  doc.rect(MARGIN + 24, y + 0.3, CONTENT_W - 24, 0.3, "F");
  y += 6;

  // =========================================================================
  // MODUL 1: RINGKASAN KPI & POLA JAM (GRATIS)
  // =========================================================================
  if (sections.kpi_overview) {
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

    ensureSpace(26);
    const cardGap = 3.2;
    const cardW = (CONTENT_W - cardGap * 3) / 4;
    const cardH = 21.5;

    kpiCards.forEach((card, idx) => {
      const x = MARGIN + idx * (cardW + cardGap);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cardW, cardH, 2.2, 2.2, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      setText(COLORS.textSecondary);
      doc.text(card.label, x + 3, y + 5.2);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, card.value, cardW - 6), x + 3, y + 12);

      doc.setFont("helvetica", card.isDelta ? "bold" : "normal");
      doc.setFontSize(7.2);
      if (card.isDelta) {
        setText(card.positive ? COLORS.pos : COLORS.neg);
      } else {
        setText(COLORS.textMuted);
      }
      doc.text(truncateText(doc, card.sub, cardW - 6), x + 3, y + 17.8);
    });

    y += cardH + 6.5;

    // Grafik Batang Pola Jam
    const peakLabel =
      summary.timePattern.peakHour !== null
        ? `${String(summary.timePattern.peakHour).padStart(2, "0")}:00`
        : "-";
    const quietLabel = summary.timePattern.quietWindow?.label ?? "-";
    drawSectionHeading(
      "Pola Jam Ramai & Sepi",
      `Jam Puncak: ${peakLabel} | Jam Sepi: ${quietLabel}`
    );

    ensureSpace(39);
    const chartBoxH = 35;
    setFill(COLORS.white);
    setDraw(COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, chartBoxH, 2.2, 2.2, "FD");

    const hourly = summary.timePattern.hourlyDistribution;
    if (hourly.length > 0) {
      const maxReceipts = Math.max(...hourly.map((h) => h.receiptCount), 1);
      const plotX = MARGIN + 6;
      const plotW = CONTENT_W - 12;
      const plotTop = y + 5;
      const plotH = 20;
      const baseY = plotTop + plotH;
      const stepW = plotW / hourly.length;
      const barW = Math.min(stepW * 0.56, 6.2);

      setDraw(COLORS.border);
      doc.setLineWidth(0.25);
      doc.line(plotX, baseY, plotX + plotW, baseY);

      hourly.forEach((point, i) => {
        const ratio = point.receiptCount / maxReceipts;
        const barH = Math.max(ratio * plotH, point.receiptCount > 0 ? 1.2 : 0);
        const bx = plotX + i * stepW + (stepW - barW) / 2;
        const by = baseY - barH;

        setFill(point.isQuietHour ? COLORS.indigoBar : COLORS.graphite);
        doc.roundedRect(bx, by, barW, barH, 0.7, 0.7, "F");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        setText(point.isQuietHour ? COLORS.indigo : COLORS.textMuted);
        doc.text(
          String(point.hour).padStart(2, "0"),
          bx + barW / 2,
          baseY + 3.8,
          { align: "center" }
        );
      });

      const legendY = y + chartBoxH - 2.8;
      setFill(COLORS.graphite);
      doc.circle(MARGIN + 7, legendY - 1, 1.0, "F");
      doc.setFontSize(6.8);
      setText(COLORS.textSecondary);
      doc.text("Normal / Ramai", MARGIN + 9.2, legendY);

      setFill(COLORS.indigoBar);
      doc.circle(MARGIN + 33, legendY - 1, 1.0, "F");
      setText(COLORS.indigo);
      doc.text(`Di Bawah 70% Rata-rata (${quietLabel})`, MARGIN + 35.2, legendY);
    }

    y += chartBoxH + 7;
  }

  // =========================================================================
  // MODUL 2: DIAGNOSIS EKSEKUTIF KONSULTAN (PRO)
  // =========================================================================
  if (sections.executive_diagnosis) {
    drawSectionHeading("Diagnosis Eksekutif Konsultan", report.focusLabel);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    const summaryLines = doc.splitTextToSize(
      cleanPdfText(report.executiveSummary),
      CONTENT_W - 8
    ) as string[];
    const boxH = summaryLines.length * 4.2 + 7;
    ensureSpace(boxH + 4);

    setFill(COLORS.indigoSoft);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 2, 2, "FD");
    setFill(COLORS.indigo);
    doc.rect(MARGIN, y, 1.8, boxH, "F");

    setText(COLORS.textPrimary);
    doc.text(summaryLines, MARGIN + 4.8, y + 5.2);
    y += boxH + 4.5;

    // 5 Indikator Kesehatan Bisnis
    ensureSpace(24);
    const indGap = 2.2;
    const indW = (CONTENT_W - indGap * 4) / 5;
    const indH = 19;

    report.indicators.forEach((ind, idx) => {
      const ix = MARGIN + idx * (indW + indGap);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(ix, y, indW, indH, 1.8, 1.8, "FD");

      const statusColor =
        ind.status === "sehat"
          ? COLORS.pos
          : ind.status === "perhatian"
            ? COLORS.amberText
            : COLORS.neg;
      setFill(statusColor);
      doc.circle(ix + indW - 3, y + 3.5, 1.0, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      setText(COLORS.textSecondary);
      const lblLines = doc.splitTextToSize(
        cleanPdfText(ind.label),
        indW - 6.5
      ) as string[];
      doc.text(lblLines.slice(0, 2), ix + 2.5, y + 4.2);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, ind.valueText, indW - 5), ix + 2.5, y + 13.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.2);
      setText(statusColor);
      doc.text(ind.status.toUpperCase(), ix + 2.5, y + 17.2);
    });

    y += indH + 7;
  }

  // =========================================================================
  // MODUL 3: PROYEKSI PERMINTAAN 7-14 HARI (PRO)
  // =========================================================================
  if (sections.forecast_chart) {
    const fc = report.forecast;
    drawSectionHeading(
      `Proyeksi Permintaan ${fc.horizonDays} Hari ke Depan`,
      fc.reliable ? "Pola Mingguan Valid" : "Indikasi Awal (< 14 Hari)"
    );

    if (fc.projected.length === 0) {
      ensureSpace(12);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textSecondary);
      doc.text(cleanPdfText(fc.confidenceNote), MARGIN, y + 3);
      y += 9;
    } else {
      const totalProjRec = fc.projected.reduce(
        (acc, p) => acc + p.predictedReceipts,
        0
      );
      const totalProjRev = fc.projected.reduce(
        (acc, p) => acc + p.predictedRevenue,
        0
      );

      ensureSpace(50);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      setText(COLORS.textSecondary);
      const noteLines = doc.splitTextToSize(
        cleanPdfText(
          `${fc.confidenceNote} Estimasi ${fc.horizonDays} hari: ~${formatNumberId(totalProjRec)} struk (~${formatCompactRupiah(totalProjRev)}), puncak diprediksi pada ${fc.peakPredictedDayLabel ?? "-"} ${fc.peakPredictedDate ?? ""} (~${formatNumberId(fc.peakPredictedReceipts)} struk).`
        ),
        CONTENT_W
      ) as string[];
      doc.text(noteLines, MARGIN, y + 2);
      y += noteLines.length * 3.8 + 2.5;

      // Grafik Garis Vektor (Aktual Solid + Proyeksi Putus-putus)
      const fcBoxH = 38;
      ensureSpace(fcBoxH + 5);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, fcBoxH, 2.2, 2.2, "FD");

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
      const plotX = MARGIN + 8;
      const plotW = CONTENT_W - 14;
      const plotTop = y + 5;
      const plotH = 22;
      const baseY = plotTop + plotH;
      const stepX =
        allPoints.length > 1 ? plotW / (allPoints.length - 1) : plotW;

      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(plotX, baseY, plotX + plotW, baseY);

      const coords = allPoints.map((pt, i) => ({
        x: plotX + i * stepX,
        y: baseY - (pt.val / maxVal) * plotH,
        yUp: baseY - (pt.upper / maxVal) * plotH,
        yLow: baseY - (pt.lower / maxVal) * plotH,
        isProj: pt.isProj,
        label: pt.label,
      }));

      // Arsir vertikal tipis untuk kisaran ketidakpastian proyeksi
      setDraw(COLORS.indigoSoft);
      doc.setLineWidth(1.6);
      coords.forEach((c) => {
        if (c.isProj) {
          doc.line(c.x, c.yUp, c.x, c.yLow);
        }
      });

      // Garis aktual & proyeksi
      for (let i = 1; i < coords.length; i += 1) {
        const prev = coords[i - 1];
        const curr = coords[i];
        if (curr.isProj) {
          setDraw(COLORS.indigo);
          doc.setLineWidth(0.6);
          drawDashedSegment(prev.x, prev.y, curr.x, curr.y);
        } else {
          setDraw(COLORS.graphite);
          doc.setLineWidth(0.55);
          doc.line(prev.x, prev.y, curr.x, curr.y);
        }
      }

      // Label X periodik
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.2);
      setText(COLORS.textMuted);
      const labelStep = Math.max(1, Math.ceil(coords.length / 8));
      coords.forEach((c, idx) => {
        if (idx % labelStep === 0 || idx === coords.length - 1) {
          doc.text(c.label, c.x, baseY + 3.8, { align: "center" });
        }
      });

      // Legenda bawah
      const legY = y + fcBoxH - 2.6;
      setDraw(COLORS.graphite);
      doc.setLineWidth(0.6);
      doc.line(MARGIN + 6, legY - 1, MARGIN + 12, legY - 1);
      doc.setFontSize(6.6);
      setText(COLORS.textSecondary);
      doc.text("Aktual (Struk/Hari)", MARGIN + 14, legY);

      setDraw(COLORS.indigo);
      drawDashedSegment(MARGIN + 46, legY - 1, MARGIN + 52, legY - 1);
      setText(COLORS.indigo);
      doc.text(
        `Proyeksi ${fc.horizonDays}H + Kisaran Variasi`,
        MARGIN + 54,
        legY
      );

      y += fcBoxH + 7;
    }
  }

  // =========================================================================
  // MODUL 4: STRATEGI STABILISASI, PERTUMBUHAN & GUARDRAIL BREAK-EVEN (PRO)
  // =========================================================================
  if (sections.growth_stabilization) {
    drawSectionHeading(
      "Strategi Stabilisasi, Pertumbuhan & Guardrail Harga",
      `Asumsi Margin Kotor: ${grossMarginPct}%`
    );

    // Strip Break-Even Table
    ensureSpace(19);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setText(COLORS.textPrimary);
    doc.text(
      "Simulasi Break-Even Volume Lift (Minimal Kenaikan Penjualan Agar Laba Kotor Tidak Turun):",
      MARGIN,
      y + 2
    );
    y += 4;

    const beGap = 2.4;
    const beW = (CONTENT_W - beGap * 4) / 5;
    const beH = 12;
    report.breakEvenTable.forEach((row, idx) => {
      const bx = MARGIN + idx * (beW + beGap);
      setFill(
        row.riskLevel === "aman"
          ? COLORS.rowAlt
          : row.riskLevel === "waspada"
            ? COLORS.amberBg
            : COLORS.roseBg
      );
      setDraw(
        row.riskLevel === "aman"
          ? COLORS.border
          : row.riskLevel === "waspada"
            ? COLORS.amberBorder
            : COLORS.roseBorder
      );
      doc.setLineWidth(0.25);
      doc.roundedRect(bx, y, beW, beH, 1.5, 1.5, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.8);
      setText(COLORS.textSecondary);
      doc.text(`Diskon ${row.discountPct}%`, bx + beW / 2, y + 4.3, {
        align: "center",
      });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.2);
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
        y + 9.4,
        { align: "center" }
      );
    });
    y += beH + 5;

    // Kartu Rekomendasi Konsultan (Teori, Alasan, Aksi, Risiko)
    for (const rec of report.recommendations) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);

      const menuListText =
        rec.recommendedMenus.length > 0
          ? ` | Menu Disarankan: ${rec.recommendedMenus.map((m) => `${m.name} (${m.role})`).join(", ")}`
          : "";
      const evLines = doc.splitTextToSize(
        cleanPdfText(`Temuan Data: ${rec.dataEvidence}${menuListText}`),
        CONTENT_W - 7
      ) as string[];
      const ratLines = doc.splitTextToSize(
        cleanPdfText(`Manfaat (${rec.theoryName}): ${rec.benefit} Cocok saat: ${rec.bestCondition}`),
        CONTENT_W - 7
      ) as string[];
      const stepText = rec.executionSteps
        .slice(0, 2)
        .map((s, idx) => `${idx + 1}. ${s}`)
        .join("  ");
      const stepLines = doc.splitTextToSize(
        cleanPdfText(`Langkah Utama: ${stepText}`),
        CONTENT_W - 7
      ) as string[];
      const riskLines = doc.splitTextToSize(
        cleanPdfText(`Risiko: ${rec.risks[0] ?? ""}`),
        CONTENT_W - 7
      ) as string[];

      const blockH =
        8 +
        (evLines.length +
          ratLines.length +
          stepLines.length +
          riskLines.length) *
          3.5 +
        5;

      ensureSpace(blockH + 3);

      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN, y, CONTENT_W, blockH, 2, 2, "FD");

      // Header kartu rekomendasi
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.3);
      setText(COLORS.graphite);
      doc.text(
        truncateText(
          doc,
          `[${rec.category.toUpperCase()}] ${rec.title}`,
          CONTENT_W - 42
        ),
        MARGIN + 3.5,
        y + 5.2
      );

      if (rec.simulatedMetric) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        setText(COLORS.indigo);
        doc.text(
          cleanPdfText(rec.simulatedMetric.value),
          MARGIN + CONTENT_W - 3.5,
          y + 5.2,
          { align: "right" }
        );
      }

      let curY = y + 9.2;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.4);

      setText(COLORS.textPrimary);
      doc.text(evLines, MARGIN + 3.5, curY);
      curY += evLines.length * 3.5 + 1;

      setText(COLORS.textSecondary);
      doc.text(ratLines, MARGIN + 3.5, curY);
      curY += ratLines.length * 3.5 + 1;

      setText(COLORS.graphite);
      doc.text(stepLines, MARGIN + 3.5, curY);
      curY += stepLines.length * 3.5 + 1;

      setText(COLORS.amberText);
      doc.text(riskLines, MARGIN + 3.5, curY);

      y += blockH + 3.2;
    }

    y += 3;
  }

  // =========================================================================
  // MODUL 5: REKOMENDASI BUNDLING & MENU MATRIX (GRATIS)
  // =========================================================================
  if (sections.bundling_breakeven) {
    drawSectionHeading(
      "Rekomendasi Bundling Penguat (MBA) & Penyelamat",
      `Min. Support: ${(summary.bundling.aprioriMinSupportUsed * 100).toFixed(1)}%`
    );

    const mbaRows = summary.bundling.strengthen.slice(0, 5);
    if (mbaRows.length > 0) {
      drawTableHeader([
        { label: "Paket Penguat (Market Basket)", x: MARGIN + 2.5 },
        { label: "Lift", x: MARGIN + 96, align: "right" },
        { label: "Conf", x: MARGIN + 112, align: "right" },
        { label: "Normal", x: MARGIN + 137, align: "right" },
        { label: "Promo (10%)", x: MARGIN + CONTENT_W - 2.5, align: "right" },
      ]);

      mbaRows.forEach((item, idx) => {
        ensureSpace(7);
        const rowH = 6.4;
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.8);
        setText(COLORS.textPrimary);
        doc.text(
          truncateText(doc, `${item.antecedent} + ${item.consequent}`, 80),
          MARGIN + 2.5,
          y + 4.4
        );

        setText(COLORS.indigo);
        doc.text(`${item.lift.toFixed(2)}x`, MARGIN + 96, y + 4.4, {
          align: "right",
        });

        doc.setFont("helvetica", "normal");
        setText(COLORS.textSecondary);
        doc.text(`${Math.round(item.confidence * 100)}%`, MARGIN + 112, y + 4.4, {
          align: "right",
        });
        doc.text(formatRupiah(item.normalPrice), MARGIN + 137, y + 4.4, {
          align: "right",
        });

        const safePromo = Math.round(item.normalPrice * 0.9);
        doc.setFont("helvetica", "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(safePromo),
          MARGIN + CONTENT_W - 2.5,
          y + 4.4,
          { align: "right" }
        );
        y += rowH;
      });
      y += 4;
    }

    const rescueRows = summary.bundling.rescue.slice(0, 4);
    if (rescueRows.length > 0) {
      drawTableHeader([
        { label: "Bundling Penyelamat (Uji Coba 14 Hari)", x: MARGIN + 2.5 },
        { label: "Kuadran", x: MARGIN + 104, align: "right" },
        { label: "Terjual", x: MARGIN + 122, align: "right" },
        { label: "Normal", x: MARGIN + 146, align: "right" },
        { label: "Promo (15%)", x: MARGIN + CONTENT_W - 2.5, align: "right" },
      ]);

      rescueRows.forEach((item, idx) => {
        ensureSpace(7);
        const rowH = 6.4;
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.8);
        setText(COLORS.textPrimary);
        doc.text(
          truncateText(doc, `${item.anchorItem} + ${item.slowItem}`, 80),
          MARGIN + 2.5,
          y + 4.4
        );

        doc.setFont("helvetica", "normal");
        setText(item.slowQuadrant === "Lambat" ? COLORS.neg : COLORS.indigo);
        doc.text(item.slowQuadrant, MARGIN + 104, y + 4.4, { align: "right" });

        setText(COLORS.textSecondary);
        doc.text(formatNumberId(item.slowQty), MARGIN + 122, y + 4.4, {
          align: "right",
        });
        doc.text(formatRupiah(item.normalPrice), MARGIN + 146, y + 4.4, {
          align: "right",
        });

        doc.setFont("helvetica", "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(item.promoPrice),
          MARGIN + CONTENT_W - 2.5,
          y + 4.4,
          { align: "right" }
        );
        y += rowH;
      });
      y += 5;
    }

    // Ringkasan Menu Matrix
    drawSectionHeading(
      "Ringkasan Menu Matrix",
      `Median Vol: ${formatNumberId(summary.menuMatrix.medianQty, 1)} | Median Harga: ${formatRupiah(summary.menuMatrix.medianPrice)}`
    );

    drawTableHeader([
      { label: "Menu", x: MARGIN + 2.5 },
      { label: "Kategori", x: MARGIN + 68 },
      { label: "Terjual", x: MARGIN + 106, align: "right" },
      { label: "Harga", x: MARGIN + 129, align: "right" },
      { label: "Omzet", x: MARGIN + 152, align: "right" },
      { label: "Kuadran", x: MARGIN + CONTENT_W - 2.5, align: "right" },
    ]);

    summary.menuMatrix.items.slice(0, 22).forEach((item, idx) => {
      ensureSpace(6.8);
      const rowH = 6.2;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.6);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, item.menuName, 60), MARGIN + 2.5, y + 4.3);

      doc.setFont("helvetica", "normal");
      setText(COLORS.textSecondary);
      doc.text(truncateText(doc, item.category, 26), MARGIN + 68, y + 4.3);
      doc.text(formatNumberId(item.totalQty), MARGIN + 106, y + 4.3, {
        align: "right",
      });
      doc.text(formatRupiah(item.avgUnitPrice), MARGIN + 129, y + 4.3, {
        align: "right",
      });

      doc.setFont("helvetica", "bold");
      setText(COLORS.graphite);
      doc.text(formatRupiah(item.totalRevenue), MARGIN + 152, y + 4.3, {
        align: "right",
      });

      if (item.quadrant === "Bintang") setText(COLORS.indigo);
      else if (item.quadrant === "Lambat") setText(COLORS.neg);
      else setText(COLORS.textSecondary);
      doc.text(item.quadrant, MARGIN + CONTENT_W - 2.5, y + 4.3, {
        align: "right",
      });

      y += rowH;
    });

    y += 6;
  }

  // =========================================================================
  // MODUL 6: PANDUAN STOK ABC-XYZ & EVALUASI HAPUS MENU (PRO)
  // =========================================================================
  if (sections.stock_pruning) {
    const plan = report.stockAndMenuPlan;
    drawSectionHeading(
      "Panduan Stok Harian (ABC-XYZ) & Evaluasi Hapus Menu",
      `Prioritas: ${plan.priorityCount} | Kandidat Hapus: ${plan.pruneCandidates.length}`
    );

    drawTableHeader([
      { label: "Menu", x: MARGIN + 2.5 },
      { label: "ABC-XYZ", x: MARGIN + 72, align: "right" },
      { label: "Share", x: MARGIN + 89, align: "right" },
      { label: "Tren", x: MARGIN + 106, align: "right" },
      { label: "Prep Krj/Wkn", x: MARGIN + 132, align: "right" },
      { label: "Rekomendasi Aksi", x: MARGIN + CONTENT_W - 2.5, align: "right" },
    ]);

    plan.items.slice(0, 22).forEach((item, idx) => {
      ensureSpace(6.8);
      const rowH = 6.2;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.6);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, item.menuName, 54), MARGIN + 2.5, y + 4.3);

      doc.setFont("helvetica", "bold");
      setText(COLORS.indigo);
      doc.text(item.abcXyzCode, MARGIN + 72, y + 4.3, { align: "right" });

      doc.setFont("helvetica", "normal");
      setText(COLORS.textSecondary);
      doc.text(`${item.revenueSharePct}%`, MARGIN + 89, y + 4.3, {
        align: "right",
      });

      setText(
        item.trendPct > 0
          ? COLORS.pos
          : item.trendPct < 0
            ? COLORS.neg
            : COLORS.textSecondary
      );
      doc.text(
        `${item.trendPct > 0 ? "+" : ""}${item.trendPct}%`,
        MARGIN + 106,
        y + 4.3,
        { align: "right" }
      );

      setText(COLORS.graphite);
      doc.text(
        `${item.weekdayPrepTarget} / ${item.weekendPrepTarget} porsi`,
        MARGIN + 132,
        y + 4.3,
        { align: "right" }
      );

      doc.setFont("helvetica", "bold");
      setText(
        item.lifecycleAction === "kandidat_hapus"
          ? COLORS.neg
          : item.lifecycleAction === "prioritas_stok"
            ? COLORS.indigo
            : COLORS.textSecondary
      );
      doc.text(
        truncateText(doc, item.actionLabel, 38),
        MARGIN + CONTENT_W - 2.5,
        y + 4.3,
        { align: "right" }
      );
      y += rowH;
    });

    y += 4;

    // Catatan khusus Kandidat Stop / Hapus Menu & Peringatan Halo Effect
    if (plan.pruneCandidates.length > 0) {
      const names = plan.pruneCandidates
        .map(
          (c) =>
            `${c.menuName} (${c.revenueSharePct}% omzet, tren ${c.trendPct}%${c.hasHaloSignal ? " - Sinyal Halo Effect" : ""})`
        )
        .join("; ");
      const warnText = cleanPdfText(
        `Kandidat Evaluasi Stop Stok / Hapus Menu: ${names}. Sebelum menghapus, pastikan menu tersebut bukan penarik rombongan (Halo/Veto Effect), tidak berbagi bahan baku dengan menu Kelas A, dan bukan menu yang baru rilis/sering kosong.`
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      const warnLines = doc.splitTextToSize(warnText, CONTENT_W - 7) as string[];
      const warnH = warnLines.length * 3.6 + 6;
      ensureSpace(warnH + 4);

      setFill(COLORS.roseBg);
      setDraw(COLORS.roseBorder);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN, y, CONTENT_W, warnH, 1.8, 1.8, "FD");
      setText(COLORS.neg);
      doc.text(warnLines, MARGIN + 3.5, y + 4.6);
      y += warnH + 5;
    } else {
      y += 2;
    }
  }

  // =========================================================================
  // MODUL 7: RENCANA AKSI 14 HARI & BATASAN DATA (PRO)
  // =========================================================================
  if (sections.action_plan_risks) {
    drawSectionHeading(
      "Rencana Eksekusi 14 Hari & Batasan Data",
      "Evaluasi ulang lewat tab Bandingkan"
    );

    for (const phase of report.actionPlan14Days) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      const taskLines = phase.tasks.flatMap(
        (t) =>
          doc.splitTextToSize(cleanPdfText(`- ${t}`), CONTENT_W - 7) as string[]
      );
      const pH = 7.5 + taskLines.length * 3.5 + 3;
      ensureSpace(pH + 3);

      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN, y, CONTENT_W, pH, 1.8, 1.8, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(COLORS.graphite);
      doc.text(cleanPdfText(phase.phase), MARGIN + 3.5, y + 4.8);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      setText(COLORS.indigo);
      doc.text(cleanPdfText(phase.focus), MARGIN + CONTENT_W - 3.5, y + 4.8, {
        align: "right",
      });

      doc.setFontSize(7.4);
      setText(COLORS.textSecondary);
      doc.text(taskLines, MARGIN + 3.5, y + 8.8);
      y += pH + 2.8;
    }

    // Kotak Transparansi Batasan Data & Risiko
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.3);
    const limLines = report.assumptions.dataLimitations.flatMap(
      (l) =>
        doc.splitTextToSize(cleanPdfText(`- ${l}`), CONTENT_W - 7) as string[]
    );
    const limH = 7 + limLines.length * 3.4 + 3;
    ensureSpace(limH + 14);

    setFill(COLORS.amberBg);
    setDraw(COLORS.amberBorder);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, limH, 1.8, 1.8, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    setText(COLORS.amberText);
    doc.text(
      "Catatan Transparansi & Batasan Data POS (Wajib Diverifikasi Lapangan)",
      MARGIN + 3.5,
      y + 4.7
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.text(limLines, MARGIN + 3.5, y + 8.5);
    y += limH + 4;
  }

  // Ringkasan sumber & data cleaning di bagian akhir
  ensureSpace(13);
  setFill(COLORS.rowAlt);
  setDraw(COLORS.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN, y, CONTENT_W, 10, 1.8, 1.8, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  setText(COLORS.textSecondary);
  doc.text(
    truncateText(
      doc,
      `Sumber: ${summary.sourceFile} | Baris valid: ${formatNumberId(summary.cleaning.validRows)} | Fill-Down: ${formatNumberId(summary.cleaning.fillDownRows)} | Dilewati: ${formatNumberId(summary.cleaning.skippedRows)}`,
      CONTENT_W - 7
    ),
    MARGIN + 3.5,
    y + 6.2
  );

  // =========================================================================
  // FOOTER SEMUA HALAMAN
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    setText(COLORS.textMuted);
    doc.text(
      "WacaLaku | Analitik & Konsultan Lokal di Browser (file mentah tidak dikirim ke server)",
      MARGIN,
      PAGE_H - 9.5
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 9.5, {
      align: "right",
    });
  }

  const fileName = `WacaLaku_Konsultan_${slugifyPeriod(summary.periodLabel)}.pdf`;
  doc.save(fileName);
  return fileName;
}
