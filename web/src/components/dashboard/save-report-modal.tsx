"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FolderDown, LogIn, X } from "lucide-react";

interface SaveReportModalProps {
  open: boolean;
  defaultLabel: string;
  isAuthenticated: boolean;
  authEnabled: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSave: (label: string) => void;
}

export function SaveReportModal({
  open,
  defaultLabel,
  isAuthenticated,
  authEnabled,
  isSaving,
  onClose,
  onSignIn,
  onSave,
}: SaveReportModalProps) {
  const [label, setLabel] = useState(defaultLabel);

  useEffect(() => {
    if (open) {
      setLabel(defaultLabel);
    }
  }, [open, defaultLabel]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isSaving, onClose]);

  const trimmed = label.trim();
  const canSave = isAuthenticated && trimmed.length >= 2 && !isSaving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave(trimmed);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => {
            if (!isSaving) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="w-full max-w-md overflow-hidden rounded-t-2xl border border-slate-200/80 bg-white/95 shadow-bento-dark backdrop-blur-xl sm:rounded-[3px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <h2 className="text-base font-semibold text-[#141519]">
                Simpan ke Arsip
              </h2>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                aria-label="Tutup modal"
                className="rounded-[3px] p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-graphite disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isAuthenticated ? (
              <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
                <div>
                  <label
                    htmlFor="report-label-input"
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    Nama Laporan
                  </label>
                  <input
                    id="report-label-input"
                    type="text"
                    maxLength={80}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Contoh: Cabang Utama — Oktober 2026"
                    className="w-full rounded-[3px] border border-slate-200 bg-white px-3 py-2 text-sm text-[#141519] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Hanya ringkasan KPI, pola jam, dan rekomendasi bundling yang
                    disimpan—bukan file CSV mentah.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="rounded-[3px] border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!canSave}
                    className="inline-flex items-center gap-1.5 rounded-[3px] bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FolderDown className="h-3.5 w-3.5" />
                    {isSaving ? "Menyimpan..." : "Simpan Laporan"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 px-5 py-5">
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Masuk dengan akun Google untuk menyimpan ringkasan laporan ke
                  arsip cloud dan membandingkannya antarbulan kapan saja.
                </p>
                {!authEnabled && (
                  <p className="rounded-[3px] border border-brand/20 bg-brand-soft px-3 py-2 text-xs text-brand">
                    Variabel <code>AUTH_GOOGLE_ID</code>,{" "}
                    <code>AUTH_GOOGLE_SECRET</code>, dan <code>AUTH_SECRET</code>{" "}
                    belum diisi di <code>.env.local</code>.
                  </p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[3px] border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 rounded-[3px] bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Masuk Google
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
