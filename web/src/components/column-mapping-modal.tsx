"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import type { ColumnMapping } from "@/core";
import type { ParsedPayload } from "@/workers/analytics.worker";
import { formatNumberId } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FieldDef {
  key: keyof ColumnMapping;
  label: string;
  required: boolean;
}

const STEP_1_FIELDS: FieldDef[] = [
  { key: "receiptId", label: "No Struk", required: true },
  { key: "date", label: "Tanggal", required: true },
  { key: "time", label: "Jam", required: true },
];

const STEP_2_FIELDS: FieldDef[] = [
  { key: "menuName", label: "Nama Menu", required: true },
  { key: "qty", label: "Qty", required: true },
  { key: "unitPrice", label: "Harga Satuan", required: true },
  { key: "category", label: "Kategori", required: false },
  { key: "subtotal", label: "Subtotal", required: false },
];

interface ColumnMappingModalProps {
  open: boolean;
  fileName: string;
  defaultPeriodLabel: string;
  parsed: ParsedPayload | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (mapping: ColumnMapping, periodLabel: string) => void;
}

export function ColumnMappingModal({
  open,
  fileName,
  defaultPeriodLabel,
  parsed,
  isSubmitting,
  onClose,
  onConfirm,
}: ColumnMappingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [mapping, setMapping] = useState<Partial<ColumnMapping>>({});
  const [periodLabel, setPeriodLabel] = useState(defaultPeriodLabel);

  useEffect(() => {
    if (open && parsed) {
      setStep(1);
      setMapping(parsed.detectedMapping);
      setPeriodLabel(defaultPeriodLabel);
    }
  }, [open, parsed, defaultPeriodLabel]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isSubmitting, onClose]);

  const missingStep1 = STEP_1_FIELDS.filter(
    (f) => f.required && !mapping[f.key]
  ).map((f) => f.label);

  const missingStep2 = STEP_2_FIELDS.filter(
    (f) => f.required && !mapping[f.key]
  ).map((f) => f.label);

  const canGoNext = missingStep1.length === 0;
  const canSubmit =
    Boolean(parsed) &&
    missingStep1.length === 0 &&
    missingStep2.length === 0 &&
    !isSubmitting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (canGoNext) setStep(2);
      return;
    }
    if (!canSubmit) return;
    onConfirm(
      {
        receiptId: mapping.receiptId ?? "",
        date: mapping.date ?? "",
        time: mapping.time ?? "",
        menuName: mapping.menuName ?? "",
        qty: mapping.qty ?? "",
        unitPrice: mapping.unitPrice ?? "",
        category: mapping.category || undefined,
        subtotal: mapping.subtotal || undefined,
      },
      periodLabel.trim() || defaultPeriodLabel
    );
  };

  const renderField = (field: FieldDef) => (
    <div key={field.key}>
      <label
        htmlFor={`map-${field.key}`}
        className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-600 sm:text-xs"
      >
        <span>{field.label}</span>
        <span className="text-[10px] text-slate-400">
          {field.required ? "Wajib" : "Opsional"}
        </span>
      </label>
      <select
        id={`map-${field.key}`}
        value={mapping[field.key] ?? ""}
        onChange={(e) =>
          setMapping((prev) => ({
            ...prev,
            [field.key]: e.target.value || undefined,
          }))
        }
        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-[#181C24] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 sm:px-3 sm:text-sm"
      >
        <option value="">
          {field.required ? "— Pilih kolom —" : "— Lewati —"}
        </option>
        {parsed?.headers.map((header) => (
          <option key={header} value={header}>
            {header}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <AnimatePresence>
      {open && parsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-3 backdrop-blur-[2px] sm:p-4"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="flex max-h-[84dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-bento-dark backdrop-blur-xl sm:max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header + Indikator 2 Tahap */}
            <div className="border-b border-slate-200/80 px-4 py-3 sm:px-5 sm:py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#181C24] sm:text-base">
                    Cocokkan Kolom Data
                  </h2>
                  <p className="truncate text-[11px] text-slate-500 tabular-nums sm:text-xs">
                    {fileName} · {formatNumberId(parsed.totalRows)} baris
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="rounded-xl p-1 text-slate-500 transition hover:bg-slate-100 hover:text-graphite disabled:opacity-50"
                  aria-label="Tutup modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                    step === 1
                      ? "bg-graphite text-white"
                      : "bg-brand-soft text-brand"
                  )}
                >
                  {step === 2 ? <Check className="h-3 w-3" /> : <span>1</span>}
                  <span>Identitas Struk</span>
                </button>
                <span className="h-px w-4 bg-slate-300" />
                <button
                  type="button"
                  onClick={() => canGoNext && setStep(2)}
                  disabled={!canGoNext}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50",
                    step === 2
                      ? "bg-graphite text-white"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  <span>2</span>
                  <span>Menu &amp; Harga</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
                {parsed.isLargeFile && (
                  <div className="flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-soft px-3 py-2 text-[11px] text-brand sm:text-xs">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      File besar ({formatNumberId(parsed.totalRows)} baris),
                      diproses di background.
                    </span>
                  </div>
                )}

                {step === 1 ? (
                  <>
                    <div>
                      <label
                        htmlFor="period-label"
                        className="mb-1 block text-[11px] font-medium text-slate-600 sm:text-xs"
                      >
                        Label Periode
                      </label>
                      <input
                        id="period-label"
                        type="text"
                        value={periodLabel}
                        onChange={(e) => setPeriodLabel(e.target.value)}
                        placeholder="Contoh: Oktober 2026"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-[#181C24] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 sm:px-3 sm:text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {STEP_1_FIELDS.map(renderField)}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200/80">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] tabular-nums">
                          <thead className="bg-slate-50 text-slate-500">
                            <tr>
                              {parsed.headers.slice(0, 5).map((h) => (
                                <th
                                  key={h}
                                  className="whitespace-nowrap border-b border-slate-200/80 px-2.5 py-1.5 font-medium"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                            {parsed.previewRows.slice(0, 2).map((row, idx) => (
                              <tr key={idx}>
                                {parsed.headers.slice(0, 5).map((h) => (
                                  <td
                                    key={h}
                                    className="max-w-[120px] truncate whitespace-nowrap px-2.5 py-1.5"
                                  >
                                    {String(row[h] ?? "") || "—"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {STEP_2_FIELDS.map(renderField)}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 sm:px-5">
                <p className="text-[11px] text-slate-500">
                  {step === 1
                    ? missingStep1.length > 0
                      ? `Lengkapi: ${missingStep1.join(", ")}`
                      : "Tahap 1 siap, lanjut ke Menu & Harga."
                    : missingStep2.length > 0
                      ? `Lengkapi: ${missingStep2.join(", ")}`
                      : "Semua kolom wajib siap diproses."}
                </p>

                <div className="flex items-center gap-2">
                  {step === 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={!canGoNext}
                        className="inline-flex items-center gap-1 rounded-xl bg-graphite px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-graphite-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Lanjut
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali
                      </button>
                      <button
                        type="submit"
                        disabled={!canSubmit}
                        className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSubmitting ? "Memproses..." : "Analisis"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
