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
const MARGIN = 20;
const CONTENT_W = PAGE_W - MARGIN * 2; // 170mm
const FOOTER_LIMIT_Y = PAGE_H - 22;

type RGB = readonly [number, number, number];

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
  let hasContentOnCurrentPage = false;

  const drawRunningHeader = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    setText(COLORS.graphite);
    doc.text("Waca", MARGIN, 13);
    const wW = doc.getTextWidth("Waca");
    setText(COLORS.indigo);
    doc.text("Laku", MARGIN + wW, 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setText(COLORS.textMuted);
    doc.text(
      cleanPdfText(`Laporan Bisnis Kafe  |  ${summary.periodLabel}`),
      PAGE_W - MARGIN,
      13,
      { align: "right" }
    );

    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, 16, PAGE_W - MARGIN, 16);
  };

  const addNewPage = () => {
    doc.addPage();
    drawRunningHeader();
    y = 24;
    hasContentOnCurrentPage = false;
  };

  const startSectionOnNewPage = () => {
    if (hasContentOnCurrentPage) {
      addNewPage();
    }
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > FOOTER_LIMIT_Y) {
      addNewPage();
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    setText(COLORS.graphite);
    doc.text(cleanPdfText(title), MARGIN, y);

    if (subtitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      setText(COLORS.textSecondary);
      doc.text(cleanPdfText(subtitle), MARGIN, y + 5.2);
      y += 7.5;
    } else {
      y += 2.6;
    }

    setFill(COLORS.indigo);
    doc.rect(MARGIN, y, 18, 0.85, "F");
    setFill(COLORS.border);
    doc.rect(MARGIN + 18, y + 0.3, CONTENT_W - 18, 0.25, "F");
    y += 6;
    hasContentOnCurrentPage = true;
  };

  const drawTableHeader = (
    cols: Array<{ label: string; x: number; align?: "left" | "right" }>
  ) => {
    ensureSpace(16);
    setFill(COLORS.rowAlt);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, 8.2, 1.2, 1.2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setText(COLORS.textSecondary);
    cols.forEach((c) => {
      doc.text(cleanPdfText(c.label), c.x, y + 5.3, {
        align: c.align ?? "left",
      });
    });
    y += 8.2;
    hasContentOnCurrentPage = true;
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
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  setText(COLORS.graphite);
  doc.text("Waca", brandTextX, y + 4.5);
  const wacaW = doc.getTextWidth("Waca");
  setText(COLORS.indigo);
  doc.text("Laku", brandTextX + wacaW, y + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  setText(COLORS.textSecondary);
  doc.text(
    "Laporan Evaluasi Penjualan & Panduan Strategi Kafe",
    brandTextX,
    y + 10.2
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const pillText = cleanPdfText(summary.periodLabel);
  const pillW = doc.getTextWidth(pillText) + 9;
  setFill(COLORS.indigoSoft);
  doc.roundedRect(PAGE_W - MARGIN - pillW, y - 0.5, pillW, 7.2, 3.2, 3.2, "F");
  setText(COLORS.indigo);
  doc.text(pillText, PAGE_W - MARGIN - pillW / 2, y + 4.2, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  setText(COLORS.textMuted);
  doc.text(
    `Dicetak ${printedDate}  |  Estimasi Margin ${grossMarginPct}%`,
    PAGE_W - MARGIN,
    y + 10.4,
    { align: "right" }
  );

  y += 15;
  setFill(COLORS.indigo);
  doc.rect(MARGIN, y, 28, 1.0, "F");
  setFill(COLORS.border);
  doc.rect(MARGIN + 28, y + 0.35, CONTENT_W - 28, 0.3, "F");
  y += 8;

  // =========================================================================
  // BAGIAN 1: POTRET KINERJA UTAMA (4 KPI)
  // =========================================================================
  if (sections.kpi_overview) {
    const kpiCards = [
      {
        label: "Total Omzet",
        value: formatCompactRupiah(summary.kpi.totalRevenue),
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.totalRevenuePct, 1)} vs sebelumnya`
          : formatRupiah(summary.kpi.totalRevenue),
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.totalRevenuePct ?? 0) >= 0,
      },
      {
        label: "Total Transaksi",
        value: `${formatNumberId(summary.kpi.totalReceipts)} struk`,
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.totalReceiptsPct, 1)} vs sebelumnya`
          : `${formatNumberId(summary.kpi.totalItemsSold)} item terjual`,
        isDelta: Boolean(comparison),
        positive: (comparison?.deltas.totalReceiptsPct ?? 0) >= 0,
      },
      {
        label: "Rata-rata Struk",
        value: formatRupiah(summary.kpi.averageBasketValue),
        sub: comparison
          ? `${formatSignedPercent(comparison.deltas.averageBasketValuePct, 1)} vs sebelumnya`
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

    ensureSpace(30);
    const cardGap = 3.5;
    const cardW = (CONTENT_W - cardGap * 3) / 4;
    const cardH = 25;

    kpiCards.forEach((card, idx) => {
      const x = MARGIN + idx * (cardW + cardGap);
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cardW, cardH, 2.6, 2.6, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textSecondary);
      doc.text(card.label, x + 3.5, y + 6.2);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, card.value, cardW - 7), x + 3.5, y + 14.2);

      doc.setFont("helvetica", card.isDelta ? "bold" : "normal");
      doc.setFontSize(7.5);
      if (card.isDelta) {
        setText(card.positive ? COLORS.pos : COLORS.neg);
      } else {
        setText(COLORS.textMuted);
      }
      doc.text(truncateText(doc, card.sub, cardW - 7), x + 3.5, y + 20.8);
    });

    y += cardH + 9;
    hasContentOnCurrentPage = true;
  }

  // =========================================================================
  // BAGIAN 2: RINGKASAN KONSULTAN & SCORECARD KESEHATAN (LAPANG)
  // =========================================================================
  if (sections.executive_diagnosis) {
    drawSectionHeading("Ringkasan Kondisi Kafe", report.focusLabel);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    const summaryLines = doc.splitTextToSize(
      cleanPdfText(report.executiveSummary),
      CONTENT_W - 12
    ) as string[];
    const boxH = summaryLines.length * 4.9 + 9;
    ensureSpace(boxH + 6);

    setFill(COLORS.indigoSoft);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 2.4, 2.4, "FD");
    setFill(COLORS.indigo);
    doc.rect(MARGIN, y, 2.2, boxH, "F");

    setText(COLORS.textPrimary);
    doc.text(summaryLines, MARGIN + 6, y + 6.5, { lineHeightFactor: 1.35 });
    y += boxH + 7;

    // Scorecard 5 Indikator (Tabel lega dengan arti langsung — bukan 5 kotak mini)
    drawTableHeader([
      { label: "Indikator Kesehatan", x: MARGIN + 3 },
      { label: "Hasil Data", x: MARGIN + 48 },
      { label: "Status", x: MARGIN + 80 },
      { label: "Artinya untuk Kafe Kamu", x: MARGIN + 104 },
    ]);

    for (let idx = 0; idx < report.indicators.length; idx += 1) {
      const ind = report.indicators[idx];
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      const insightLines = doc.splitTextToSize(
        cleanPdfText(ind.insight),
        CONTENT_W - 107
      ) as string[];
      const rowH = Math.max(10.5, insightLines.length * 4.1 + 4.5);

      ensureSpace(rowH + 2);
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.3);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, ind.label, 42), MARGIN + 3, y + 5.8);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.3);
      setText(COLORS.graphite);
      doc.text(truncateText(doc, ind.valueText, 29), MARGIN + 48, y + 5.8);

      // Pill status berwarna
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
      doc.roundedRect(MARGIN + 80, y + 2.3, 20, 5.2, 2.2, 2.2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.2);
      setText(pillFg);
      doc.text(statusText, MARGIN + 90, y + 5.8, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textSecondary);
      doc.text(insightLines, MARGIN + 104, y + 5.4, { lineHeightFactor: 1.28 });

      y += rowH;
    }

    y += 9;
  }

  // =========================================================================
  // BAGIAN 3: POLA JAM & PROYEKSI PERMINTAAN (HALAMAN KHUSUS VISUAL GRAFIK)
  // =========================================================================
  if (sections.kpi_overview || sections.forecast_chart) {
    // Jika halaman 1 sudah berisi KPI + Diagnosis, mulai grafik di halaman baru biar lega
    if (sections.kpi_overview && sections.executive_diagnosis) {
      startSectionOnNewPage();
    }

    if (sections.kpi_overview) {
      const peakLabel =
        summary.timePattern.peakHour !== null
          ? `${String(summary.timePattern.peakHour).padStart(2, "0")}:00`
          : "-";
      const quietLabel = summary.timePattern.quietWindow?.label ?? "Tidak ada";

      drawSectionHeading(
        "Pola Jam Ramai & Jam Sepi",
        `Jam tersibuk pukul ${peakLabel}  |  Jendela lengang pukul ${quietLabel}`
      );

      ensureSpace(54);
      const chartBoxH = 48;
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, chartBoxH, 2.6, 2.6, "FD");

      const hourly = summary.timePattern.hourlyDistribution;
      if (hourly.length > 0) {
        const maxReceipts = Math.max(...hourly.map((h) => h.receiptCount), 1);
        const plotX = MARGIN + 8;
        const plotW = CONTENT_W - 16;
        const plotTop = y + 7;
        const plotH = 28;
        const baseY = plotTop + plotH;
        const stepW = plotW / hourly.length;
        const barW = Math.min(stepW * 0.56, 6.8);

        // Garis bantu horizontal tengah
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

          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.2);
          setText(point.isQuietHour ? COLORS.indigo : COLORS.textMuted);
          doc.text(
            String(point.hour).padStart(2, "0"),
            bx + barW / 2,
            baseY + 4.8,
            { align: "center" }
          );
        });

        const legendY = y + chartBoxH - 3.6;
        setFill(COLORS.graphite);
        doc.circle(MARGIN + 8, legendY - 1, 1.2, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.8);
        setText(COLORS.textSecondary);
        doc.text("Jam Normal / Ramai", MARGIN + 11, legendY);

        setFill(COLORS.indigoBar);
        doc.circle(MARGIN + 46, legendY - 1, 1.2, "F");
        setText(COLORS.indigo);
        doc.text(
          `Jam Sepi (di bawah 70% rata-rata: ${quietLabel})`,
          MARGIN + 49,
          legendY
        );
      }

      y += chartBoxH + 10;
    }

    if (sections.forecast_chart) {
      const fc = report.forecast;
      drawSectionHeading(
        `Perkiraan Penjualan ${fc.horizonDays} Hari ke Depan`,
        fc.reliable
          ? `Berdasarkan pola mingguan dari ${fc.operatingDaysUsed} hari transaksi`
          : "Indikasi awal (data harian di bawah 14 hari)"
      );

      if (fc.projected.length === 0) {
        ensureSpace(22);
        setFill(COLORS.amberBg);
        setDraw(COLORS.amberBorder);
        doc.setLineWidth(0.25);
        doc.roundedRect(MARGIN, y, CONTENT_W, 18, 2.4, 2.4, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        setText(COLORS.amberText);
        doc.text("Data Harian Belum Tersedia di Laporan Ini", MARGIN + 5, y + 6.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.text(
          "Unggah file CSV transaksi yang memuat kolom tanggal (atau muat ulang Data Demo) untuk menampilkan grafik perkiraan.",
          MARGIN + 5,
          y + 12.2
        );
        y += 24;
      } else {
        const totalProjRec = fc.projected.reduce(
          (acc, p) => acc + p.predictedReceipts,
          0
        );
        const totalProjRev = fc.projected.reduce(
          (acc, p) => acc + p.predictedRevenue,
          0
        );

        // 3 Kotak Ringkasan Proyeksi
        ensureSpace(22);
        const pGap = 3.5;
        const pW = (CONTENT_W - pGap * 2) / 3;
        const pH = 18;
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

          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          setText(pc.accent ? COLORS.indigo : COLORS.textSecondary);
          doc.text(pc.label, px + 3.5, y + 6);

          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.5);
          setText(COLORS.textPrimary);
          doc.text(truncateText(doc, pc.val, pW - 7), px + 3.5, y + 13.2);
        });

        y += pH + 5;

        // Grafik Garis Proyeksi (Lega 52mm)
        const fcBoxH = 52;
        ensureSpace(fcBoxH + 8);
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
        const plotTop = y + 7;
        const plotH = 30;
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

        // Batas atas-bawah variasi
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

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        setText(COLORS.textMuted);
        const labelStep = Math.max(1, Math.ceil(coords.length / 7));
        coords.forEach((c, idx) => {
          if (idx % labelStep === 0 || idx === coords.length - 1) {
            doc.text(c.label, c.x, baseY + 4.8, { align: "center" });
          }
        });

        const legY = y + fcBoxH - 3.6;
        setDraw(COLORS.graphite);
        doc.setLineWidth(0.7);
        doc.line(MARGIN + 8, legY - 1, MARGIN + 15, legY - 1);
        doc.setFontSize(7.6);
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

        y += fcBoxH + 8;
      }
    }
  }

  // =========================================================================
  // BAGIAN 4: STRATEGI BISNIS & BATAS DISKON AMAN (HALAMAN BARU, LAPANG)
  // =========================================================================
  if (sections.growth_stabilization) {
    startSectionOnNewPage();
    drawSectionHeading(
      "Rekomendasi Strategi Bisnis & Batas Diskon Aman",
      `Disusun otomatis dari pola transaksi kafe kamu (asumsi margin kotor ${grossMarginPct}%)`
    );

    // Blok Batas Diskon Aman
    ensureSpace(28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    setText(COLORS.textPrimary);
    doc.text(
      "Batas Diskon Aman: Berapa Persen Penjualan Harus Naik Agar Laba Kotor Tidak Turun?",
      MARGIN,
      y + 1
    );
    y += 4.5;

    const beGap = 2.8;
    const beW = (CONTENT_W - beGap * 4) / 5;
    const beH = 16;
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

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);
      setText(COLORS.textSecondary);
      doc.text(`Diskon ${row.discountPct}%`, bx + beW / 2, y + 5.5, {
        align: "center",
      });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.2);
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
        y + 12,
        { align: "center" }
      );
    });
    y += beH + 8;

    // Kartu Rekomendasi Strategis (Lapang, Terstruktur, Langkah Per Baris)
    for (const rec of report.recommendations) {
      const colW = (CONTENT_W - 14) / 2;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);

      const benefitLines = doc.splitTextToSize(
        cleanPdfText(rec.benefit),
        colW - 5
      ) as string[];
      const condLines = doc.splitTextToSize(
        cleanPdfText(rec.bestCondition),
        colW - 5
      ) as string[];
      const infoRowH = Math.max(benefitLines.length, condLines.length) * 3.9 + 8.5;

      const menuText =
        rec.recommendedMenus.length > 0
          ? rec.recommendedMenus
              .map((m) => `${m.name} (${m.role})`)
              .join("  |  ")
          : "";
      const menuLines = menuText
        ? (doc.splitTextToSize(
            cleanPdfText(`Menu Paling Disarankan: ${menuText}`),
            CONTENT_W - 12
          ) as string[])
        : [];
      const menuBoxH = menuLines.length > 0 ? menuLines.length * 3.9 + 5 : 0;

      const stepBlocks = rec.executionSteps.slice(0, 3).map((st, idx) =>
        doc.splitTextToSize(
          cleanPdfText(`${idx + 1}. ${st}`),
          CONTENT_W - 12
        ) as string[]
      );
      const stepsTotalLines = stepBlocks.reduce((acc, b) => acc + b.length, 0);
      const stepsH = 5.5 + stepsTotalLines * 4.0 + (stepBlocks.length - 1) * 1.2;

      const riskLines = doc.splitTextToSize(
        cleanPdfText(`Perhatian & Risiko: ${rec.risks[0] ?? ""}`),
        CONTENT_W - 14
      ) as string[];
      const riskBoxH = riskLines.length * 3.9 + 5.5;

      const cardH =
        16 +
        infoRowH +
        (menuBoxH > 0 ? menuBoxH + 3 : 0) +
        stepsH +
        riskBoxH +
        10;

      ensureSpace(cardH + 4);

      // Bingkai Kartu Utama
      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, cardH, 2.8, 2.8, "FD");

      // Badge Kategori (bukan teks [PERTUMBUHAN])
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
      doc.roundedRect(MARGIN + 5, y + 4.5, 26, 5.2, 2.2, 2.2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      setText(catFg);
      doc.text(catLabel, MARGIN + 18, y + 8, { align: "center" });

      // Nama Teori di sebelah badge
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      setText(COLORS.textMuted);
      doc.text(
        truncateText(doc, rec.theoryName, 85),
        MARGIN + 34,
        y + 8
      );

      // Target Metrik di kanan atas
      if (rec.simulatedMetric) {
        const valStr = cleanPdfText(rec.simulatedMetric.value);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.2);
        const pillMetricW = Math.min(48, doc.getTextWidth(valStr) + 7);
        setFill(COLORS.indigoSoft);
        doc.roundedRect(
          MARGIN + CONTENT_W - 5 - pillMetricW,
          y + 4.2,
          pillMetricW,
          5.8,
          2.2,
          2.2,
          "F"
        );
        setText(COLORS.indigo);
        doc.text(
          truncateText(doc, valStr, pillMetricW - 4),
          MARGIN + CONTENT_W - 5 - pillMetricW / 2,
          y + 8.1,
          { align: "center" }
        );
      }

      // Judul Kartu
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.2);
      setText(COLORS.graphite);
      doc.text(truncateText(doc, rec.title, CONTENT_W - 10), MARGIN + 5, y + 15);

      let curY = y + 18.5;

      // 2 Kolom Mini: Manfaat Utama | Cocok Saat Kondisi
      const leftX = MARGIN + 5;
      const rightX = MARGIN + 5 + colW + 4;

      setFill(COLORS.emeraldBg);
      doc.roundedRect(leftX, curY, colW, infoRowH, 1.8, 1.8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.2);
      setText(COLORS.pos);
      doc.text("MANFAAT UTAMA", leftX + 2.8, curY + 4.5);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textPrimary);
      doc.text(benefitLines, leftX + 2.8, curY + 8.5, { lineHeightFactor: 1.25 });

      setFill(COLORS.indigoSoft);
      doc.roundedRect(rightX, curY, colW, infoRowH, 1.8, 1.8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.2);
      setText(COLORS.indigo);
      doc.text("COCOK SAAT KONDISI", rightX + 2.8, curY + 4.5);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textPrimary);
      doc.text(condLines, rightX + 2.8, curY + 8.5, { lineHeightFactor: 1.25 });

      curY += infoRowH + 3.2;

      // Strip Menu Paling Disarankan
      if (menuBoxH > 0) {
        setFill(COLORS.rowAlt);
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.roundedRect(MARGIN + 5, curY, CONTENT_W - 10, menuBoxH, 1.6, 1.6, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        setText(COLORS.graphite);
        doc.text(menuLines, MARGIN + 7.5, curY + 4.5, { lineHeightFactor: 1.25 });
        curY += menuBoxH + 3.2;
      }

      // Langkah Praktis (tiap langkah turun baris sendiri)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(COLORS.graphite);
      doc.text("Langkah Praktis:", MARGIN + 5, curY + 3);
      curY += 6.2;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      setText(COLORS.textSecondary);
      stepBlocks.forEach((lines) => {
        doc.text(lines, MARGIN + 6, curY, { lineHeightFactor: 1.28 });
        curY += lines.length * 4.0 + 1.2;
      });

      curY += 1.5;

      // Kotak Risiko Lembut
      setFill(COLORS.amberBg);
      setDraw(COLORS.amberBorder);
      doc.setLineWidth(0.2);
      doc.roundedRect(MARGIN + 5, curY, CONTENT_W - 10, riskBoxH, 1.6, 1.6, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.9);
      setText(COLORS.amberText);
      doc.text(riskLines, MARGIN + 7.5, curY + 4.6, { lineHeightFactor: 1.25 });

      y += cardH + 5.5;
    }
  }

  // =========================================================================
  // BAGIAN 5: PELUANG PAKET BUNDLING & PETA MENU (HALAMAN BARU, BAHASA AWAM)
  // =========================================================================
  if (sections.bundling_breakeven) {
    startSectionOnNewPage();
    drawSectionHeading(
      "Peluang Paket Bundling Menu",
      "Pasangan menu yang sering dibeli bersama dan paket untuk membantu menu lambat"
    );

    const mbaRows = summary.bundling.strengthen.slice(0, 5);
    if (mbaRows.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.2);
      setText(COLORS.graphite);
      doc.text("1. Paket Penguat (Sering Dibeli Bersama)", MARGIN, y);
      y += 4;

      drawTableHeader([
        { label: "Pasangan Menu", x: MARGIN + 3 },
        { label: "Daya Tarik", x: MARGIN + 92, align: "right" },
        { label: "Beli Bareng", x: MARGIN + 114, align: "right" },
        { label: "Normal", x: MARGIN + 141, align: "right" },
        { label: "Paket (-10%)", x: MARGIN + CONTENT_W - 3, align: "right" },
      ]);

      mbaRows.forEach((item, idx) => {
        ensureSpace(9);
        const rowH = 8;
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.4);
        setText(COLORS.textPrimary);
        doc.text(
          truncateText(doc, `${item.antecedent} + ${item.consequent}`, 68),
          MARGIN + 3,
          y + 5.4
        );

        setText(COLORS.indigo);
        doc.text(`${item.lift.toFixed(1)}x`, MARGIN + 92, y + 5.4, {
          align: "right",
        });

        doc.setFont("helvetica", "normal");
        setText(COLORS.textSecondary);
        doc.text(
          `${Math.round(item.confidence * 100)}%`,
          MARGIN + 114,
          y + 5.4,
          { align: "right" }
        );
        doc.text(formatRupiah(item.normalPrice), MARGIN + 141, y + 5.4, {
          align: "right",
        });

        doc.setFont("helvetica", "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(Math.round(item.normalPrice * 0.9)),
          MARGIN + CONTENT_W - 3,
          y + 5.4,
          { align: "right" }
        );
        y += rowH;
      });

      y += 2.8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);
      setText(COLORS.textMuted);
      doc.text(
        "Cara baca: Daya Tarik > 1,0x berarti kecenderungan dibeli bersama lebih kuat dari kebetulan. Beli Bareng = % pembeli menu awal yang ikut pesan pasangannya.",
        MARGIN,
        y + 2
      );
      y += 8.5;
    }

    const rescueRows = summary.bundling.rescue.slice(0, 4);
    if (rescueRows.length > 0) {
      ensureSpace(24);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.2);
      setText(COLORS.graphite);
      doc.text("2. Paket Penyelamat (Uji Coba 14 Hari untuk Menu Lambat)", MARGIN, y);
      y += 4;

      drawTableHeader([
        { label: "Menu Laris + Menu Target", x: MARGIN + 3 },
        { label: "Status", x: MARGIN + 96, align: "right" },
        { label: "Terjual", x: MARGIN + 116, align: "right" },
        { label: "Normal", x: MARGIN + 141, align: "right" },
        { label: "Paket (-15%)", x: MARGIN + CONTENT_W - 3, align: "right" },
      ]);

      rescueRows.forEach((item, idx) => {
        ensureSpace(9);
        const rowH = 8;
        if (idx % 2 === 1) {
          setFill(COLORS.rowAlt);
          doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
        }
        setDraw(COLORS.border);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.4);
        setText(COLORS.textPrimary);
        doc.text(
          truncateText(doc, `${item.anchorItem} + ${item.slowItem}`, 70),
          MARGIN + 3,
          y + 5.4
        );

        doc.setFont("helvetica", "bold");
        setText(item.slowQuadrant === "Lambat" ? COLORS.neg : COLORS.indigo);
        doc.text(item.slowQuadrant, MARGIN + 96, y + 5.4, { align: "right" });

        doc.setFont("helvetica", "normal");
        setText(COLORS.textSecondary);
        doc.text(formatNumberId(item.slowQty), MARGIN + 116, y + 5.4, {
          align: "right",
        });
        doc.text(formatRupiah(item.normalPrice), MARGIN + 141, y + 5.4, {
          align: "right",
        });

        doc.setFont("helvetica", "bold");
        setText(COLORS.graphite);
        doc.text(
          formatRupiah(item.promoPrice),
          MARGIN + CONTENT_W - 3,
          y + 5.4,
          { align: "right" }
        );
        y += rowH;
      });
      y += 9;
    }

    // Peta Performa Menu (Menu Matrix)
    drawSectionHeading(
      "Peta Performa Menu",
      `Batas tengah periode ini: ${formatNumberId(summary.menuMatrix.medianQty, 1)} porsi terjual  |  Harga ${formatRupiah(summary.menuMatrix.medianPrice)}`
    );

    drawTableHeader([
      { label: "Nama Menu", x: MARGIN + 3 },
      { label: "Kategori", x: MARGIN + 54 },
      { label: "Terjual", x: MARGIN + 96, align: "right" },
      { label: "Harga", x: MARGIN + 120, align: "right" },
      { label: "Total Omzet", x: MARGIN + 148, align: "right" },
      { label: "Performa", x: MARGIN + CONTENT_W - 3, align: "right" },
    ]);

    summary.menuMatrix.items.slice(0, 22).forEach((item, idx) => {
      ensureSpace(8.5);
      const rowH = 7.8;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.2);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, item.menuName, 48), MARGIN + 3, y + 5.2);

      doc.setFont("helvetica", "normal");
      setText(COLORS.textSecondary);
      doc.text(truncateText(doc, item.category, 24), MARGIN + 54, y + 5.2);
      doc.text(formatNumberId(item.totalQty), MARGIN + 96, y + 5.2, {
        align: "right",
      });
      doc.text(formatRupiah(item.avgUnitPrice), MARGIN + 120, y + 5.2, {
        align: "right",
      });

      doc.setFont("helvetica", "bold");
      setText(COLORS.graphite);
      doc.text(formatRupiah(item.totalRevenue), MARGIN + 148, y + 5.2, {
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

    y += 4;
    ensureSpace(12);
    setFill(COLORS.rowAlt);
    setDraw(COLORS.border);
    doc.setLineWidth(0.2);
    doc.roundedRect(MARGIN, y, CONTENT_W, 11, 1.8, 1.8, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    setText(COLORS.textSecondary);
    doc.text(
      "Arti Performa: Bintang = laris & harga tinggi  |  Stabil = laris & harga terjangkau  |  Potensial = harga tinggi, perlu disorot  |  Lambat = sepi, perlu evaluasi.",
      MARGIN + 3.5,
      y + 6.7
    );
    y += 14;
  }

  // =========================================================================
  // BAGIAN 6: PANDUAN STOK HARIAN (BAHASA AWAM, ANTI TABRAKAN) & HAPUS MENU
  // =========================================================================
  if (sections.stock_pruning) {
    startSectionOnNewPage();
    const plan = report.stockAndMenuPlan;
    drawSectionHeading(
      "Panduan Persiapan Stok Harian & Evaluasi Menu",
      `${plan.priorityCount} menu prioritas stok penuh  |  ${plan.pruneCandidates.length} menu kandidat evaluasi penghentian`
    );

    // Kotak Panduan Baca Singkat di atas tabel (supaya orang awam langsung paham)
    ensureSpace(18);
    setFill(COLORS.indigoSoft);
    setDraw(COLORS.border);
    doc.setLineWidth(0.2);
    doc.roundedRect(MARGIN, y, CONTENT_W, 14.5, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setText(COLORS.indigo);
    doc.text("Cara Membaca Tabel Persiapan Stok:", MARGIN + 4, y + 5.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    setText(COLORS.textPrimary);
    doc.text(
      "Peran Omzet: Utama (penyumbang terbesar), Penopang (menengah), Kecil (minim).  Pola Laku: Stabil (rutin tiap hari), Musiman (naik di akhir pekan), Jarang (acak).",
      MARGIN + 4,
      y + 10.6
    );
    y += 18.5;

    // Tabel Stok 6 Kolom dengan jarak lebar (ZERO OVERLAP)
    drawTableHeader([
      { label: "Nama Menu", x: MARGIN + 3 },
      { label: "Peran & Pola", x: MARGIN + 47 },
      { label: "Omzet", x: MARGIN + 92, align: "right" },
      { label: "Sen-Jum", x: MARGIN + 114, align: "right" },
      { label: "Sab-Min", x: MARGIN + 135, align: "right" },
      { label: "Saran Aksi", x: MARGIN + CONTENT_W - 3, align: "right" },
    ]);

    plan.items.slice(0, 22).forEach((item, idx) => {
      ensureSpace(8.5);
      const rowH = 8;
      if (idx % 2 === 1) {
        setFill(COLORS.rowAlt);
        doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
      }
      setDraw(COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.2);
      setText(COLORS.textPrimary);
      doc.text(truncateText(doc, item.menuName, 41), MARGIN + 3, y + 5.3);

      const plainProfile = `${getPlainAbcLabel(item.abcClass)} - ${getPlainXyzLabel(item.xyzClass)}`;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.textSecondary);
      doc.text(truncateText(doc, plainProfile, 31), MARGIN + 47, y + 5.3);

      doc.text(
        `${item.revenueSharePct.toFixed(1).replace(".", ",")}%`,
        MARGIN + 92,
        y + 5.3,
        { align: "right" }
      );

      doc.setFont("helvetica", "bold");
      setText(COLORS.graphite);
      doc.text(`${item.weekdayPrepTarget} porsi`, MARGIN + 114, y + 5.3, {
        align: "right",
      });
      doc.text(`${item.weekendPrepTarget} porsi`, MARGIN + 135, y + 5.3, {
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

    y += 6;

    // Peringatan Kandidat Stop / Hapus Menu dengan Bahasa Awam
    if (plan.pruneCandidates.length > 0) {
      const names = plan.pruneCandidates
        .map(
          (c) =>
            `${c.menuName} (${c.revenueSharePct.toFixed(1)}% omzet${c.hasHaloSignal ? ", sering dibeli rombongan" : ""})`
        )
        .join("; ");
      const warnLines = doc.splitTextToSize(
        cleanPdfText(
          `Menu Kandidat Kurangi / Hapus: ${names}. Sebelum mencoret menu dari daftar, pastikan 3 hal: (1) bukan menu penarik rombongan (misal teman yang tidak minum kopi tetap ikut mampir karena ada menu ini), (2) bukan memakai bahan yang sama dengan menu Utama, dan (3) bukan karena menu baru rilis atau kemarin sering habis.`
        ),
        CONTENT_W - 10
      ) as string[];
      const warnH = warnLines.length * 4.2 + 8;
      ensureSpace(warnH + 6);

      setFill(COLORS.roseBg);
      setDraw(COLORS.roseBorder);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN, y, CONTENT_W, warnH, 2.2, 2.2, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      setText(COLORS.neg);
      doc.text(warnLines, MARGIN + 5, y + 5.6, { lineHeightFactor: 1.3 });
      y += warnH + 8;
    }
  }

  // =========================================================================
  // BAGIAN 7: RENCANA EKSEKUSI 14 HARI & BATASAN DATA (UTUH 1 HALAMAN)
  // =========================================================================
  if (sections.action_plan_risks) {
    startSectionOnNewPage();
    drawSectionHeading(
      "Rencana Langkah 14 Hari & Catatan Penting",
      "Panduan praktik bertahap lalu evaluasi hasilnya lewat tab Bandingkan di WacaLaku"
    );

    for (const phase of report.actionPlan14Days) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.4);
      const taskBlocks = phase.tasks.map(
        (t) =>
          doc.splitTextToSize(cleanPdfText(`- ${t}`), CONTENT_W - 12) as string[]
      );
      const totalLines = taskBlocks.reduce((acc, b) => acc + b.length, 0);
      const pH = 14 + totalLines * 4.2 + (taskBlocks.length - 1) * 1.6 + 4;
      ensureSpace(pH + 5);

      setFill(COLORS.white);
      setDraw(COLORS.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, CONTENT_W, pH, 2.4, 2.4, "FD");

      // Header Fase
      setFill(COLORS.rowAlt);
      doc.roundedRect(MARGIN, y, CONTENT_W, 9.5, 2.4, 2.4, "F");
      setDraw(COLORS.border);
      doc.line(MARGIN, y + 9.5, MARGIN + CONTENT_W, y + 9.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.2);
      setText(COLORS.graphite);
      doc.text(cleanPdfText(phase.phase), MARGIN + 5, y + 6.3);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      setText(COLORS.indigo);
      doc.text(
        truncateText(doc, phase.focus, 80),
        MARGIN + CONTENT_W - 5,
        y + 6.3,
        { align: "right" }
      );

      let taskY = y + 14.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.4);
      setText(COLORS.textSecondary);
      taskBlocks.forEach((lines) => {
        doc.text(lines, MARGIN + 5.5, taskY, { lineHeightFactor: 1.3 });
        taskY += lines.length * 4.2 + 1.6;
      });

      y += pH + 5;
    }

    // Kotak Transparansi & Batasan Data POS
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    const limBlocks = report.assumptions.dataLimitations.map(
      (l) =>
        doc.splitTextToSize(cleanPdfText(`- ${l}`), CONTENT_W - 12) as string[]
    );
    const limLinesTotal = limBlocks.reduce((acc, b) => acc + b.length, 0);
    const limH = 12 + limLinesTotal * 4.1 + (limBlocks.length - 1) * 1.4 + 4;
    ensureSpace(limH + 16);

    setFill(COLORS.amberBg);
    setDraw(COLORS.amberBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, limH, 2.4, 2.4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    setText(COLORS.amberText);
    doc.text(
      "Catatan Transparansi & Batasan Data Kasir (Wajib Cek Lapangan)",
      MARGIN + 5,
      y + 6.5
    );

    let limY = y + 12;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.1);
    limBlocks.forEach((lines) => {
      doc.text(lines, MARGIN + 5.5, limY, { lineHeightFactor: 1.3 });
      limY += lines.length * 4.1 + 1.4;
    });

    y += limH + 6;
  }

  // Strip Sumber Data di akhir dokumen
  ensureSpace(14);
  setFill(COLORS.rowAlt);
  setDraw(COLORS.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN, y, CONTENT_W, 11, 2, 2, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  setText(COLORS.textSecondary);
  doc.text(
    truncateText(
      doc,
      `Sumber file: ${summary.sourceFile}  |  Baris valid: ${formatNumberId(summary.cleaning.validRows)}  |  Fill-Down: ${formatNumberId(summary.cleaning.fillDownRows)}  |  Dilewati: ${formatNumberId(summary.cleaning.skippedRows)}`,
      CONTENT_W - 10
    ),
    MARGIN + 5,
    y + 6.9
  );

  // =========================================================================
  // FOOTER SEMUA HALAMAN
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    setDraw(COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, PAGE_H - 15, PAGE_W - MARGIN, PAGE_H - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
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
