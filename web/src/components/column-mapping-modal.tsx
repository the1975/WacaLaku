"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, X } from "lucide-react";
import type { ColumnMapping } from "@/core";
import type { ParsedPayload } from "@/workers/analytics.worker";
import { formatNumberId } from "@/lib/format";

interface FieldDef {
  key: keyof ColumnMapping;
  label: string;
  required: boolean;
}

const FIELDS: FieldDef[] = [
  { key: "receiptId", label: "No Struk", required: true },
  { key: "date", label: "Tanggal", required: true },
  { key: "time", label: "Jam", required: true },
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
  const [mapping, setMapping] = useState<Partial<ColumnMapping>>({});
  const [periodLabel, setPeriodLabel] = useState(defaultPeriodLabel);

  useEffect(() => {
    if (open && parsed) {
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

  const missingRequired = FIELDS.filter(
    (f) => f.required && !mapping[f.key]
  ).map((f) => f.label);

  const canSubmit = Boolean(parsed) && missingRequired.length === 0 && !isSubmitting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <AnimatePresence>
      {open && parsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200/80 bg-white/95 shadow-bento-dark backdrop-blur-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-[#181C24]">
                  Cocokkan Kolom Data
                </h2>
                <p className="truncate text-xs text-slate-500 tabular-nums">
                  {fileName} · {formatNumberId(parsed.totalRows)} baris
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-graphite disabled:opacity-50"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {parsed.isLargeFile && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-brand/25 bg-brand-soft px-3.5 py-2.5 text-xs text-brand">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      File cukup besar ({formatNumberId(parsed.totalRows)} baris).
                      Proses dilakukan di background agar halaman tetap responsif.
                    </span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="period-label"
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    Label Periode
                  </label>
                  <input
                    id="period-label"
                    type="text"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    placeholder="Contoh: Oktober 2026"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#181C24] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {FIELDS.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`map-${field.key}`}
                        className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600"
                      >
                        <span>{field.label}</span>
                        <span className="text-[11px] text-slate-400">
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
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#181C24] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                      >
                        <option value="">
                          {field.required ? "— Pilih kolom —" : "— Lewati —"}
                        </option>
                        {parsed.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200/80">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          {parsed.headers.slice(0, 6).map((h) => (
                            <th
                              key={h}
                              className="whitespace-nowrap border-b border-slate-200/80 px-3 py-2 font-medium"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                        {parsed.previewRows.map((row, idx) => (
                          <tr key={idx}>
                            {parsed.headers.slice(0, 6).map((h) => (
                              <td
                                key={h}
                                className="max-w-[160px] truncate whitespace-nowrap px-3 py-1.5"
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
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
                <p className="text-xs text-slate-500">
                  {missingRequired.length > 0
                    ? `Belum dipilih: ${missingRequired.join(", ")}`
                    : "Semua kolom wajib siap diproses."}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? "Memproses..." : "Analisis Sekarang"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
