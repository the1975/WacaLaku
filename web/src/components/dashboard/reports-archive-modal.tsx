"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  FolderOpen,
  LogIn,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { formatCompactRupiah, formatNumberId } from "@/lib/format";
import type { SavedReportRecord } from "@/lib/reports-client";

interface ReportsArchiveModalProps {
  open: boolean;
  isAuthenticated: boolean;
  authEnabled: boolean;
  reports: SavedReportRecord[];
  isLoading: boolean;
  deletingId: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onRefresh: () => void;
  onOpenReport: (report: SavedReportRecord) => void;
  onCompareReport: (report: SavedReportRecord) => void;
  onDeleteReport: (id: string) => void;
}

function formatSavedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function ReportsArchiveModal({
  open,
  isAuthenticated,
  authEnabled,
  reports,
  isLoading,
  deletingId,
  onClose,
  onSignIn,
  onRefresh,
  onOpenReport,
  onCompareReport,
  onDeleteReport,
}: ReportsArchiveModalProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDeleteId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200/80 bg-white/95 shadow-bento-dark backdrop-blur-xl sm:rounded-[3px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#141519]">
                  Arsip Laporan
                </h2>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isLoading}
                    aria-label="Muat ulang arsip"
                    className="rounded-[2px] p-1 text-slate-400 transition hover:bg-slate-100 hover:text-graphite disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal"
                className="rounded-[3px] p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-graphite"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!isAuthenticated ? (
                <div className="space-y-4 py-3 text-center">
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Masuk dengan akun Google untuk melihat laporan bulanan yang
                    pernah kamu simpan.
                  </p>
                  {!authEnabled && (
                    <p className="rounded-[3px] border border-brand/20 bg-brand-soft px-3 py-2 text-xs text-brand">
                      Konfigurasi Google OAuth &amp; Neon di <code>.env.local</code>{" "}
                      dibutuhkan untuk arsip cloud.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 rounded-[3px] bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Masuk Google
                  </button>
                </div>
              ) : isLoading ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-20 animate-pulse rounded-[3px] border border-slate-200/70 bg-slate-50"
                    />
                  ))}
                </div>
              ) : reports.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-semibold text-[#141519]">
                    Belum ada laporan tersimpan
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Klik tombol Simpan Laporan di dashboard untuk mengarsipkan
                    ringkasan periode aktif.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {reports.map((report) => {
                    const isConfirming = confirmDeleteId === report.id;
                    const isDeleting = deletingId === report.id;
                    const kpi = report.summaryJson.kpi;

                    return (
                      <div
                        key={report.id}
                        className="rounded-[3px] border border-slate-200/80 bg-white p-3.5 transition hover:border-slate-300"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#141519]">
                              {report.label}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {report.periodLabel} ·{" "}
                              {formatCompactRupiah(kpi.totalRevenue)} ·{" "}
                              {formatNumberId(kpi.totalReceipts)} struk
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {formatSavedDate(report.createdAt)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReport(report)}
                              className="inline-flex items-center gap-1 rounded-[2px] bg-brand px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              Buka
                            </button>
                            <button
                              type="button"
                              onClick={() => onCompareReport(report)}
                              className="inline-flex items-center gap-1 rounded-[2px] border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-graphite transition hover:bg-slate-50"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                              Bandingkan
                            </button>
                          </div>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-[2px] border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => onDeleteReport(report.id)}
                                className="rounded-[2px] bg-delta-neg px-2.5 py-1 text-[11px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                              >
                                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(report.id)}
                              aria-label={`Hapus ${report.label}`}
                              className="inline-flex items-center gap-1 rounded-[2px] px-2 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-rose-50 hover:text-delta-neg"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
