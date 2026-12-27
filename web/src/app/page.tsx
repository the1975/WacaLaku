"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  FileSpreadsheet,
  Lock,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type { ColumnMapping } from "@/core";
import { BrandLogo } from "@/components/brand-logo";
import { ColumnMappingModal } from "@/components/column-mapping-modal";
import { LandingDashboardPreview } from "@/components/landing-dashboard-preview";
import { useAuthConfig } from "@/components/providers";
import {
  saveDemoWorkspace,
  saveUploadedWorkspace,
} from "@/lib/analysis-store";
import { formatNumberId, inferPeriodLabel } from "@/lib/format";
import { AnalyticsWorkerClient } from "@/lib/worker-client";
import type { ParsedPayload } from "@/workers/analytics.worker";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { authEnabled } = useAuthConfig();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<AnalyticsWorkerClient | null>(null);
  const privacyRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPayload, setParsedPayload] = useState<ParsedPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    workerRef.current = new AnalyticsWorkerClient();
    return () => {
      workerRef.current?.dispose();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!privacyOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (privacyRef.current && !privacyRef.current.contains(e.target as Node)) {
        setPrivacyOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [privacyOpen]);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file || !workerRef.current) return;

    const validExt = /\.(csv|xlsx|xls)$/i.test(file.name);
    if (!validExt) {
      toast.error("Format file belum didukung. Gunakan .csv, .xlsx, atau .xls.");
      return;
    }

    setIsParsing(true);
    const toastId = toast.loading("Membaca file...");

    try {
      const payload = await workerRef.current.parseFile(file, (label) => {
        toast.loading(label, { id: toastId });
      });

      toast.dismiss(toastId);
      setSelectedFile(file);
      setParsedPayload(payload);
      setModalOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal membaca file transaksi.",
        { id: toastId }
      );
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleConfirmMapping = async (
    mapping: ColumnMapping,
    periodLabel: string
  ) => {
    if (!selectedFile || !workerRef.current) return;

    setIsAnalyzing(true);
    const toastId = toast.loading("Membersihkan data...");

    try {
      const summary = await workerRef.current.analyze(
        mapping,
        periodLabel,
        selectedFile.name,
        (label) => toast.loading(label, { id: toastId })
      );

      saveUploadedWorkspace(summary);
      toast.success(
        `${formatNumberId(summary.kpi.totalReceipts)} struk siap · ${formatNumberId(
          summary.cleaning.skippedRows
        )} baris dilewati`,
        { id: toastId }
      );
      setModalOpen(false);
      router.push("/dashboard");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memproses analisis.",
        { id: toastId }
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTryDemo = () => {
    saveDemoWorkspace();
    toast.success("Mode Demo aktif · Oktober vs September 2026");
    router.push("/dashboard");
  };

  const busy = isParsing || isAnalyzing;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between px-3.5 py-2.5 sm:h-15 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <a
              href="/data/template_wacalaku.csv"
              download="template_wacalaku.csv"
              className="inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-brand-soft hover:text-brand sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Template CSV</span>
            </a>
            {session?.user ? (
              <Link
                href="/dashboard"
                className="rounded-xl bg-graphite px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-graphite-hover sm:px-3 sm:py-2 sm:text-xs"
              >
                Dashboard
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!authEnabled) {
                    toast.info(
                      "Isi AUTH_SECRET, AUTH_GOOGLE_ID, dan AUTH_GOOGLE_SECRET di .env.local dulu."
                    );
                    return;
                  }
                  void signIn("google", { callbackUrl: "/dashboard" });
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-graphite transition hover:bg-slate-50 sm:px-3 sm:py-2 sm:text-xs"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="w-full text-center"
        >
          <h1 className="text-2xl font-bold tracking-tight text-[#181C24] sm:text-4xl lg:text-5xl sm:leading-[1.12]">
            Ubah CSV Kasir Jadi{" "}
            <span className="text-brand">Strategi Bundling</span>
          </h1>

          <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:mt-6 sm:flex-row sm:gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-graphite px-4 py-2.5 text-xs font-semibold text-white shadow-bento-dark transition hover:bg-graphite-hover disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3 sm:text-sm"
            >
              <Upload className="h-4 w-4" />
              <span>{isParsing ? "Membaca file..." : "Unggah CSV / Excel"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleTryDemo}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand/40 bg-white/90 px-4 py-2.5 text-xs font-semibold text-brand transition hover:bg-brand-soft disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3 sm:text-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span>Coba Data Demo</span>
            </button>
          </div>

          {/* Tanpa atribut accept agar file .csv di Android File Picker tidak abu-abu */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => !busy && fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !busy) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!busy) {
                handleFileSelected(e.dataTransfer.files?.[0]);
              }
            }}
            className={cn(
              "bento-card mt-5 flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-4 py-7 transition duration-200 sm:mt-7 sm:px-6 sm:py-10",
              isDragging
                ? "border-brand bg-brand-soft/80"
                : "border-slate-300/80 hover:border-brand/50 hover:bg-white"
            )}
          >
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl transition sm:h-12 sm:w-12 sm:rounded-2xl",
                isDragging ? "bg-brand text-white" : "bg-brand-soft text-brand"
              )}
            >
              <FileSpreadsheet className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
            </div>
            <p className="mt-2.5 text-xs font-semibold text-[#181C24] sm:mt-3 sm:text-sm">
              Tarik file ke sini atau klik untuk memilih
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
              Mendukung .csv, .xlsx, dan .xls
            </p>
          </div>

          <div ref={privacyRef} className="relative mt-4 inline-flex justify-center">
            <button
              type="button"
              onClick={() => setPrivacyOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 backdrop-blur-md transition hover:border-brand/30 hover:text-brand sm:text-xs"
            >
              <Lock className="h-3 w-3" />
              <span>Diproses lokal di browser</span>
            </button>

            <AnimatePresence>
              {privacyOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="absolute bottom-full mb-2 w-60 rounded-xl border border-slate-200/80 bg-white/95 p-3 text-left text-[11px] leading-relaxed text-slate-600 shadow-bento backdrop-blur-md sm:w-64 sm:text-xs"
                >
                  File CSV atau Excel mentah dihitung langsung di perangkatmu
                  lewat Web Worker dan tidak dikirim ke server.
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <LandingDashboardPreview onTryDemo={handleTryDemo} />
        </motion.div>
      </main>

      <ColumnMappingModal
        open={modalOpen}
        fileName={selectedFile?.name ?? ""}
        defaultPeriodLabel={inferPeriodLabel(selectedFile?.name ?? "")}
        parsed={parsedPayload}
        isSubmitting={isAnalyzing}
        onClose={() => setModalOpen(false)}
        onConfirm={handleConfirmMapping}
      />
    </div>
  );
}
