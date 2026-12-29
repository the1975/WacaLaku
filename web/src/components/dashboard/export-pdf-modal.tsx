"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Crown, FileDown, Lock, X } from "lucide-react";
import { toast } from "sonner";
import {
  createDefaultPdfSelection,
  PDF_SECTION_CATALOG,
  type PdfExportSelection,
  type PdfSectionId,
} from "@/core";
import { cn } from "@/lib/utils";

interface ExportPdfModalProps {
  open: boolean;
  periodLabel: string;
  grossMarginPct: number;
  forecastHorizonDays: 7 | 14;
  isExporting: boolean;
  /** Saat ini true agar semua modul bisa diuji; nanti hubungkan ke status langganan user */
  hasProAccess?: boolean;
  onGrossMarginChange: (value: number) => void;
  onHorizonChange: (days: 7 | 14) => void;
  onClose: () => void;
  onExport: (selection: PdfExportSelection) => void;
}

export function ExportPdfModal({
  open,
  periodLabel,
  grossMarginPct,
  forecastHorizonDays,
  isExporting,
  hasProAccess = true,
  onGrossMarginChange,
  onHorizonChange,
  onClose,
  onExport,
}: ExportPdfModalProps) {
  const [sections, setSections] = useState<Record<PdfSectionId, boolean>>(
    () => createDefaultPdfSelection(grossMarginPct, forecastHorizonDays).sections
  );

  useEffect(() => {
    if (!open) return;
    if (!hasProAccess) {
      setSections((prev) => {
        const next = { ...prev };
        for (const item of PDF_SECTION_CATALOG) {
          if (item.tier === "pro") next[item.id] = false;
        }
        return next;
      });
    }
  }, [open, hasProAccess]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isExporting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isExporting, onClose]);

  const freeSections = useMemo(
    () => PDF_SECTION_CATALOG.filter((s) => s.tier === "free"),
    []
  );
  const proSections = useMemo(
    () => PDF_SECTION_CATALOG.filter((s) => s.tier === "pro"),
    []
  );

  const selectedCount = useMemo(
    () => Object.values(sections).filter(Boolean).length,
    [sections]
  );

  const toggleSection = (id: PdfSectionId, tier: "free" | "pro") => {
    if (tier === "pro" && !hasProAccess) {
      toast.info("Fitur ini tersedia pada paket Pro.");
      return;
    }
    setSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const applyPreset = (preset: "all" | "free" | "ops") => {
    if (preset === "all") {
      const next = {} as Record<PdfSectionId, boolean>;
      for (const item of PDF_SECTION_CATALOG) {
        next[item.id] = item.tier === "free" ? true : hasProAccess;
      }
      setSections(next);
      return;
    }

    if (preset === "free") {
      const next = {} as Record<PdfSectionId, boolean>;
      for (const item of PDF_SECTION_CATALOG) {
        next[item.id] = item.tier === "free";
      }
      setSections(next);
      return;
    }

    // Fokus operasional: KPI + Prediksi + Stok ABC-XYZ + Rencana 14 Hari
    const opsIds: PdfSectionId[] = [
      "kpi_overview",
      "forecast_chart",
      "stock_pruning",
      "action_plan_risks",
    ];
    const next = {} as Record<PdfSectionId, boolean>;
    for (const item of PDF_SECTION_CATALOG) {
      const want = opsIds.includes(item.id);
      next[item.id] = want && (item.tier === "free" || hasProAccess);
    }
    setSections(next);
  };

  const marginProgress = ((grossMarginPct - 25) / (80 - 25)) * 100;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !isExporting && onClose()}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200/80 bg-white shadow-bento-dark sm:rounded-[3px]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#141519]">
                  Kustomisasi Laporan PDF
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pilih modul analisis konsultan untuk periode{" "}
                  <strong className="text-[#141519]">{periodLabel}</strong>.
                </p>
              </div>
              <button
                type="button"
                disabled={isExporting}
                onClick={onClose}
                aria-label="Tutup modal export PDF"
                className="rounded-[2px] p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-graphite disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Preset Cepat */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-slate-500">
                  Preset:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset("all")}
                  className="rounded-[2px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-brand/40 hover:text-brand"
                >
                  Konsultan Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("free")}
                  className="rounded-[2px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-brand/40 hover:text-brand"
                >
                  Ringkas (Dasar)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("ops")}
                  className="rounded-[2px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-brand/40 hover:text-brand"
                >
                  Fokus Stok &amp; Prediksi
                </button>
              </div>

              {/* Parameter Asumsi Laporan */}
              <div className="grid grid-cols-1 gap-3 rounded-[3px] border border-slate-200/80 bg-slate-50/80 p-3 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="pdf-margin-slider"
                      className="font-semibold text-[#141519]"
                    >
                      Asumsi Margin Kotor
                    </label>
                    <span className="font-bold text-brand tabular-nums">
                      {grossMarginPct}%
                    </span>
                  </div>
                  <input
                    id="pdf-margin-slider"
                    type="range"
                    min={25}
                    max={80}
                    step={5}
                    value={grossMarginPct}
                    onChange={(e) =>
                      onGrossMarginChange(Number(e.target.value))
                    }
                    className="wacalaku-slider mt-2 w-full"
                    style={{
                      background: `linear-gradient(to right, #7C3AED 0%, #7C3AED ${marginProgress}%, #CBD5E1 ${marginProgress}%, #CBD5E1 100%)`,
                    }}
                  />
                </div>

                <div className="sm:col-span-5 sm:border-l sm:border-slate-200/80 sm:pl-3">
                  <p className="text-[11px] font-semibold text-[#141519]">
                    Horizon Proyeksi
                  </p>
                  <div className="mt-1.5 inline-flex w-full rounded-[2px] border border-slate-200 bg-white p-0.5">
                    {([7, 14] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => onHorizonChange(days)}
                        className={cn(
                          "flex-1 rounded-md py-1 text-[11px] font-semibold transition tabular-nums",
                          forecastHorizonDays === days
                            ? "bg-graphite text-white"
                            : "text-slate-600 hover:text-[#141519]"
                        )}
                      >
                        {days} Hari
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Kelompok 1: Modul Dasar (Gratis) */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Modul Dasar (Gratis)
                </p>
                <div className="space-y-2">
                  {freeSections.map((item) => {
                    const checked = sections[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSection(item.id, item.tier)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-[3px] border p-3 text-left transition",
                          checked
                            ? "border-brand/40 bg-brand-soft/35"
                            : "border-slate-200/80 bg-white hover:bg-slate-50"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                            checked
                              ? "border-brand bg-brand text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#141519]">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kelompok 2: Modul Konsultan (Siap Monetisasi Pro) */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand">
                    <Crown className="h-3.5 w-3.5" />
                    <span>Modul Konsultan Bisnis (Pro)</span>
                  </p>
                  <span className="rounded-[2px] bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                    {hasProAccess ? "Akses Preview Aktif" : "Perlu Langganan"}
                  </span>
                </div>

                <div className="space-y-2">
                  {proSections.map((item) => {
                    const checked = sections[item.id];
                    const locked = !hasProAccess;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSection(item.id, item.tier)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-[3px] border p-3 text-left transition",
                          locked
                            ? "cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-75"
                            : checked
                              ? "border-brand/40 bg-brand-soft/35"
                              : "border-slate-200/80 bg-white hover:bg-slate-50"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                            locked
                              ? "border-slate-200 bg-slate-100 text-slate-400"
                              : checked
                                ? "border-brand bg-brand text-white"
                                : "border-slate-300 bg-white"
                          )}
                        >
                          {locked ? (
                            <Lock className="h-2.5 w-2.5" />
                          ) : (
                            checked && <Check className="h-3 w-3" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#141519]">
                              {item.label}
                            </p>
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-indigo-700">
                              Pro
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
              <p className="text-xs text-slate-600 tabular-nums">
                <strong className="text-[#141519]">{selectedCount}</strong> dari{" "}
                {PDF_SECTION_CATALOG.length} modul dipilih
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onClose}
                  className="rounded-[3px] border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isExporting || selectedCount === 0}
                  onClick={() =>
                    onExport({
                      sections,
                      grossMarginPct,
                      forecastHorizonDays,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-[3px] bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>
                    {isExporting ? "Menyiapkan PDF..." : "Unduh PDF"}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
