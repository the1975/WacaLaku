"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Sparkles,
  X,
} from "lucide-react";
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

  const allRequiredReady =
    missingStep1.length === 0 && missingStep2.length === 0;
  const canGoNext = missingStep1.length === 0;
  const canSubmit = Boolean(parsed) && allRequiredReady && !isSubmitting;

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

  const renderField = (field: FieldDef) => {
    const isFilled = Boolean(mapping[field.key]);
    return (
      <div key={field.key} className="space-y-1.5">
        <label
          htmlFor={`map-${field.key}`}
          className="flex items-center justify-between text-[11px] font-semibold text-slate-600 sm:text-xs"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-[2px]",
                isFilled
                  ? "bg-delta-posBright"
                  : field.required
                    ? "bg-slate-300"
                    : "bg-slate-200"
              )}
            />
            {field.label}
          </span>
          <span className="text-[10px] font-medium text-slate-400">
            {field.required ? "Wajib" : "Opsional"}
          </span>
        </label>
        <div className="relative">
          <select
            id={`map-${field.key}`}
            value={mapping[field.key] ?? ""}
            onChange={(e) =>
              setMapping((prev) => ({
                ...prev,
                [field.key]: e.target.value || undefined,
              }))
            }
            className="w-full appearance-none rounded-[3px] border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-xs font-medium text-[#141519] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 sm:text-sm"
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
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            strokeWidth={2}
          />
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && parsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-[3px]"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-[3px] border border-slate-200/80 bg-white shadow-bento-dark sm:max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="shrink-0 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3.5 sm:px-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#141519] sm:text-base">
                      Cocokkan Kolom
                    </h2>
                    {allRequiredReady && (
                      <span className="inline-flex items-center gap-1 rounded-[2px] bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                        <Sparkles className="h-2.5 w-2.5" />
                        Otomatis
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 tabular-nums">
                    {fileName} · {formatNumberId(parsed.totalRows)} baris
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="rounded-[3px] p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-graphite disabled:opacity-50"
                  aria-label="Tutup modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Segmented Stepper */}
              <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-[3px] bg-slate-200/60 p-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-[2px] py-1.5 text-[11px] font-semibold transition",
                    step === 1
                      ? "bg-graphite text-white shadow-sm"
                      : "text-slate-600 hover:text-[#141519]"
                  )}
                >
                  {step === 2 ? (
                    <Check className="h-3 w-3 text-delta-posBright" />
                  ) : (
                    <span>1.</span>
                  )}
                  <span>Identitas Struk</span>
                </button>
                <button
                  type="button"
                  onClick={() => canGoNext && setStep(2)}
                  disabled={!canGoNext}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-[2px] py-1.5 text-[11px] font-semibold transition disabled:opacity-45",
                    step === 2
                      ? "bg-graphite text-white shadow-sm"
                      : "text-slate-600 hover:text-[#141519]"
                  )}
                >
                  <span>2.</span>
                  <span>Menu &amp; Harga</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
                {parsed.isLargeFile && (
                  <div className="flex items-start gap-2 rounded-[3px] border border-brand/25 bg-brand-soft px-3 py-2 text-[11px] text-brand">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      File besar ({formatNumberId(parsed.totalRows)} baris),
                      diproses di background.
                    </span>
                  </div>
                )}

                {step === 1 ? (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="period-label"
                        className="block text-[11px] font-semibold text-slate-600 sm:text-xs"
                      >
                        Label Periode
                      </label>
                      <input
                        id="period-label"
                        type="text"
                        value={periodLabel}
                        onChange={(e) => setPeriodLabel(e.target.value)}
                        placeholder="Contoh: Oktober 2026"
                        className="w-full rounded-[3px] border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-[#141519] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 sm:text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {STEP_1_FIELDS.map(renderField)}
                    </div>

                    <div className="overflow-hidden rounded-[3px] border border-slate-200/80">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] tabular-nums">
                          <thead className="bg-slate-50 text-slate-500">
                            <tr>
                              {parsed.headers.slice(0, 5).map((h) => (
                                <th
                                  key={h}
                                  className="whitespace-nowrap border-b border-slate-200/80 px-2.5 py-2 font-semibold"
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
                                    className="max-w-[110px] truncate whitespace-nowrap px-2.5 py-1.5"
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
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {STEP_2_FIELDS.map(renderField)}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 sm:px-5">
                {(step === 1 ? missingStep1 : missingStep2).length > 0 && (
                  <p className="mb-2 text-[11px] font-medium text-delta-neg">
                    Belum dipilih:{" "}
                    {(step === 1 ? missingStep1 : missingStep2).join(", ")}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2">
                  {step === 1 ? (
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={isSubmitting}
                      className="rounded-[3px] border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Batal
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1 rounded-[3px] border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Kembali
                    </button>
                  )}

                  {step === 1 ? (
                    <button
                      type="submit"
                      disabled={!canGoNext}
                      className="inline-flex items-center gap-1.5 rounded-[3px] bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Lanjut
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="inline-flex items-center gap-1.5 rounded-[3px] bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSubmitting ? "Memproses..." : "Analisis Sekarang"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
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
