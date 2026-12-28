"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, X } from "lucide-react";
import { toast } from "sonner";
import type { ColumnMapping } from "@/core";
import { ColumnMappingModal } from "@/components/column-mapping-modal";
import { ParametricWave } from "@/components/parametric-wave";
import { useAuthConfig } from "@/components/providers";
import {
  saveDemoWorkspace,
  saveUploadedWorkspace,
} from "@/lib/analysis-store";
import { formatNumberId, inferPeriodLabel } from "@/lib/format";
import { AnalyticsWorkerClient } from "@/lib/worker-client";
import type { ParsedPayload } from "@/workers/analytics.worker";

type DrawerTab = "fitur" | "privasi" | null;

function WacaLakuMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="7" width="2.2" height="10" rx="0.5" fill="currentColor" />
      <rect x="6.5" y="4" width="2.2" height="16" rx="0.5" fill="currentColor" />
      <rect x="11" y="7" width="2.2" height="12" rx="0.5" fill="currentColor" />
      <rect
        x="15.5"
        y="3"
        width="2.2"
        height="17"
        rx="0.5"
        fill="currentColor"
      />
      <rect x="20" y="8" width="2.2" height="8" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function PaperIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 1.75h5.5L12.75 5v9.25H4V1.75Z" />
      <path d="M9.25 1.75V5.25h3.5" />
    </svg>
  );
}

function Crosshair({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none font-mono-tech text-[13px] font-light leading-none text-[#9CA3AF] ${className}`}
    >
      +
    </span>
  );
}

const FEATURES = [
  {
    code: "01",
    title: "100% Lokal",
    desc: "File CSV dan Excel mentah dibaca serta dihitung langsung di perangkat lewat Web Worker tanpa pernah dikirim ke server.",
  },
  {
    code: "02",
    title: "Peta Menu & Stok",
    desc: "Memetakan menu bintang vs lambat, rekomendasi paket bundling, pola jam ramai, serta target persiapan stok Sen–Jum dan Sab–Min.",
  },
  {
    code: "03",
    title: "Laporan PDF",
    desc: "Menghasilkan laporan eksekutif siap cetak berisi proyeksi penjualan 14 hari dan panduan batas diskon aman dalam satu klik.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { authEnabled } = useAuthConfig();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<AnalyticsWorkerClient | null>(null);
  const dragDepthRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPayload, setParsedPayload] = useState<ParsedPayload | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    workerRef.current = new AnalyticsWorkerClient();
    return () => {
      workerRef.current?.dispose();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!activeDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveDrawer(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeDrawer]);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file || !workerRef.current) return;

    const validExt = /\.(csv|xlsx|xls)$/i.test(file.name);
    if (!validExt) {
      toast.error(
        "Format file belum didukung. Gunakan .csv, .xlsx, atau .xls."
      );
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

  const openFilePicker = () => {
    if (!busy) {
      fileInputRef.current?.click();
    }
  };

  const busy = isParsing || isAnalyzing;

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        if (busy) return;
        dragDepthRef.current += 1;
        setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepthRef.current = 0;
        setIsDragging(false);
        if (!busy) {
          void handleFileSelected(e.dataTransfer.files?.[0]);
        }
      }}
      className="relative min-h-[100dvh] w-full bg-[#F8F8FA] text-[#141519] selection:bg-[#7C3AED]/15 selection:text-[#5B21B6]"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      {/* =================================================================
          DESKTOP LAYOUT (>= 1024px) — Left Rail + Vertical Pillar + Canvas
         ================================================================= */}
      <div className="hidden min-[900px]:grid min-[900px]:h-[100dvh] min-[900px]:min-h-[600px] min-[900px]:grid-cols-[170px_minmax(260px,32%)_1fr] xl:grid-cols-[215px_minmax(320px,32%)_1fr]">
        {/* Col 1: Left Navigation Rail */}
        <aside className="flex flex-col justify-between border-r border-[#E4E4E7] px-7 py-8 xl:px-9 xl:py-9">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[#141519] transition hover:opacity-80"
          >
            <WacaLakuMark className="h-[18px] w-[18px]" />
            <span className="text-[16px] font-bold tracking-[-0.025em]">
              WacaLaku
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex flex-col items-start gap-3"
          >
            <button
              type="button"
              onClick={() => setActiveDrawer("fitur")}
              className="text-[13px] font-normal text-[#6B7280] transition hover:text-[#141519]"
            >
              Fitur
            </button>
            <button
              type="button"
              onClick={() => setActiveDrawer("privasi")}
              className="text-[13px] font-normal text-[#6B7280] transition hover:text-[#141519]"
            >
              Privasi
            </button>
          </nav>

          <p className="font-mono-tech text-[11px] tracking-[-0.01em] text-[#6B7280]">
            WacaLaku © 2026
          </p>
        </aside>

        {/* Col 2: Vertical Generative Wave Pillar */}
        <div className="relative h-full border-r border-[#E4E4E7] bg-[#FAFAFC]">
          <ParametricWave lineCount={46} />
        </div>

        {/* Col 3: Main Editorial Canvas */}
        <main className="flex flex-col justify-between px-10 py-8 xl:px-14 xl:py-9">
          <div className="flex justify-end">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-[2px] bg-[#141519] px-5 py-2.5 text-[13px] font-medium tracking-[-0.01em] text-white transition hover:bg-[#27272A]"
            >
              Buka Dashboard
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="my-auto max-w-[540px] pl-2 xl:pl-6"
          >
            <h1 className="text-[42px] font-bold leading-[1.06] tracking-[-0.038em] text-[#141519] xl:text-[52px]">
              Baca pola kasir.
              <span className="block">Putuskan lebih cepat.</span>
            </h1>

            <p className="mt-4 text-[14px] leading-relaxed text-[#52525B] xl:text-[15px]">
              Analitik CSV kasir F&amp;B yang berjalan 100% lokal di browser.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleTryDemo}
                className="inline-flex h-11 items-center justify-center rounded-[2px] bg-[#141519] px-5 text-[13px] font-medium text-white transition hover:bg-[#27272A] disabled:opacity-55"
              >
                Coba Data Demo
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={openFilePicker}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[2px] border border-[#141519] bg-white px-5 text-[13px] font-medium text-[#141519] transition hover:bg-[#F4F4F5] disabled:opacity-55"
              >
                <span>{isParsing ? "Membaca file..." : "Unggah CSV"}</span>
                <PaperIcon className="h-[14px] w-[14px]" />
              </button>
            </div>
          </motion.div>

          <div className="flex justify-end">
            <ul className="space-y-1.5 text-right font-mono-tech text-[11px] tracking-[0.01em] text-[#52525B] xl:text-[12px]">
              {FEATURES.map((item) => (
                <li key={item.code}>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer("fitur")}
                    className="transition hover:text-[#141519]"
                  >
                    {item.code} / {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </main>
      </div>

      {/* =================================================================
          MOBILE & TABLET LAYOUT (< 1024px) — Asymmetric 68/32 Gallery Split
         ================================================================= */}
      <div className="grid min-h-[100dvh] grid-cols-[58%_42%] sm:grid-cols-[56%_44%] min-[900px]:hidden">
        {/* Left Architectural Column */}
        <div className="relative flex flex-col justify-between border-r border-[#E4E4E7]">
          {/* Top Brand Row */}
          <header className="relative flex h-[60px] items-center border-b border-[#E4E4E7] px-5 sm:h-[68px] sm:px-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[#141519]"
            >
              <WacaLakuMark className="h-[16px] w-[16px] sm:h-[18px] sm:w-[18px]" />
              <span className="text-[15px] font-bold tracking-[-0.025em] sm:text-[16px]">
                WacaLaku
              </span>
            </Link>
            <Crosshair className="absolute -bottom-[7px] -right-[4.5px] z-20" />
          </header>

          {/* Middle Links + Hero + Index */}
          <div className="flex flex-1 flex-col justify-between px-5 py-6 sm:px-8 sm:py-9">
            <nav
              aria-label="Navigasi mobile"
              className="flex flex-col items-start gap-2.5"
            >
              <button
                type="button"
                onClick={() => setActiveDrawer("fitur")}
                className="text-[12px] text-[#6B7280] transition hover:text-[#141519] sm:text-[13px]"
              >
                Fitur
              </button>
              <button
                type="button"
                onClick={() => setActiveDrawer("privasi")}
                className="text-[12px] text-[#6B7280] transition hover:text-[#141519] sm:text-[13px]"
              >
                Privasi
              </button>
            </nav>

            <motion.main
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="my-10 sm:my-12"
            >
              <h1 className="text-[19px] font-bold leading-[1.14] tracking-[-0.03em] text-[#141519] min-[390px]:text-[21px] sm:text-[32px] sm:leading-[1.09]">
                Baca pola kasir.
                <span className="block">Putuskan lebih cepat.</span>
              </h1>

              <p className="mt-2.5 max-w-[230px] text-[12px] leading-[1.55] text-[#52525B] sm:mt-3.5 sm:max-w-[320px] sm:text-[14px]">
                Analitik CSV kasir F&amp;B yang berjalan 100% lokal di browser.
              </p>

              <div className="mt-5 flex w-full max-w-[168px] flex-col gap-2.5 sm:mt-6 sm:max-w-[196px]">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTryDemo}
                  className="inline-flex h-10 w-full items-center justify-center rounded-[2px] bg-[#141519] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#27272A] disabled:opacity-55 sm:h-11 sm:text-[13px]"
                >
                  Coba Data Demo
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={openFilePicker}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[2px] border border-[#141519] bg-white px-3.5 text-[12px] font-medium text-[#141519] transition hover:bg-[#F4F4F5] disabled:opacity-55 sm:h-11 sm:text-[13px]"
                >
                  <span>{isParsing ? "Membaca..." : "Unggah CSV"}</span>
                  <PaperIcon className="h-[13px] w-[13px]" />
                </button>
              </div>
            </motion.main>

            <ul className="space-y-1.5 font-mono-tech text-[10px] tracking-[0.01em] text-[#52525B] sm:text-[11px]">
              {FEATURES.map((item) => (
                <li key={item.code}>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer("fitur")}
                    className="text-left transition hover:text-[#141519]"
                  >
                    {item.code} / {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Bottom Dashboard & Copyright Row */}
          <footer className="relative border-t border-[#E4E4E7] px-5 py-5 sm:px-8 sm:py-6">
            <Crosshair className="absolute -right-[4.5px] -top-[7px] z-20" />
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center justify-center rounded-[2px] bg-[#141519] px-4 text-[12px] font-medium text-white transition hover:bg-[#27272A] sm:h-10 sm:px-5 sm:text-[13px]"
            >
              Buka Dashboard
            </Link>
            <p className="mt-3 font-mono-tech text-[10px] text-[#6B7280] sm:text-[11px]">
              WacaLaku © 2026
            </p>
          </footer>
        </div>

        {/* Right Uninterrupted Vertical Wave Gallery */}
        <div className="relative h-full bg-[#FAFAFC]">
          {/* Subtle continuation hairlines behind wave to align with crosshairs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[60px] border-t border-[#E4E4E7]/70 sm:top-[68px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[101px] border-t border-[#E4E4E7]/70 sm:bottom-[115px]"
          />
          <ParametricWave lineCount={36} className="relative z-10" />
        </div>
      </div>

      {/* =================================================================
          DRAG-AND-DROP OVERLAY (Invisible until file is dragged over page)
         ================================================================= */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#F8F8FA]/90 p-6 backdrop-blur-sm"
          >
            <div className="flex max-w-md flex-col items-center border border-dashed border-[#7C3AED] bg-white px-10 py-12 text-center">
              <PaperIcon className="h-7 w-7 text-[#7C3AED]" />
              <p className="mt-4 text-base font-semibold tracking-tight text-[#141519]">
                Lepaskan file CSV atau Excel di sini
              </p>
              <p className="mt-1.5 font-mono-tech text-[11px] text-[#6B7280]">
                Diproses 100% lokal di browser (.csv · .xlsx · .xls)
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================
          MINIMALIST SWISS DRAWER — Fitur & Privasi
         ================================================================= */}
      <AnimatePresence>
        {activeDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setActiveDrawer(null)}
              className="fixed inset-0 z-40 bg-[#141519]/20 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col justify-between border-l border-[#E4E4E7] bg-[#F8F8FA] p-6 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveDrawer("fitur")}
                      className={`font-mono-tech text-[12px] transition ${
                        activeDrawer === "fitur"
                          ? "font-semibold text-[#141519]"
                          : "text-[#6B7280] hover:text-[#141519]"
                      }`}
                    >
                      01 / Fitur
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer("privasi")}
                      className={`font-mono-tech text-[12px] transition ${
                        activeDrawer === "privasi"
                          ? "font-semibold text-[#141519]"
                          : "text-[#6B7280] hover:text-[#141519]"
                      }`}
                    >
                      02 / Privasi
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Tutup panel"
                    onClick={() => setActiveDrawer(null)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#E4E4E7] bg-white text-[#52525B] transition hover:text-[#141519]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {activeDrawer === "fitur" ? (
                  <div className="mt-6 space-y-6">
                    <div>
                      <h2 className="text-xl font-bold tracking-[-0.03em] text-[#141519]">
                        Analitik POS tanpa kirim data mentah.
                      </h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#52525B]">
                        Kompatibel dengan ekspor CSV &amp; Excel dari Moka,
                        Majoo, Qasir, ESB, maupun format kasir kustom.
                      </p>
                    </div>

                    <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                      {FEATURES.map((item) => (
                        <div key={item.code} className="py-4">
                          <p className="font-mono-tech text-[11px] text-[#7C3AED]">
                            {item.code} / {item.title}
                          </p>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-[#52525B]">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>

                    <a
                      href="/data/template_wacalaku.csv"
                      download="template_wacalaku.csv"
                      className="inline-flex items-center gap-2 font-mono-tech text-[12px] text-[#141519] underline decoration-[#D4D4D8] underline-offset-4 transition hover:decoration-[#141519]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Unduh template_wacalaku.csv</span>
                    </a>
                  </div>
                ) : (
                  <div className="mt-6 space-y-5">
                    <div>
                      <h2 className="text-xl font-bold tracking-[-0.03em] text-[#141519]">
                        Arsitektur 100% Local-First.
                      </h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#52525B]">
                        Seluruh pembacaan file, pembersihan baris, perhitungan
                        bundling, dan proyeksi stok dieksekusi di Web Worker
                        browser milikmu.
                      </p>
                    </div>

                    <div className="space-y-3 border-y border-[#E4E4E7] py-4 text-[13px] leading-relaxed text-[#52525B]">
                      <p>
                        <span className="font-mono-tech text-[11px] font-semibold text-[#141519]">
                          0 KB
                        </span>{" "}
                        — Data transaksi mentah tidak pernah diunggah ke server.
                      </p>
                      <p>
                        <span className="font-mono-tech text-[11px] font-semibold text-[#141519]">
                          OPSIONAL
                        </span>{" "}
                        — Login Google hanya dipakai jika kamu ingin menyimpan
                        ringkasan laporan arsip antar perangkat.
                      </p>
                    </div>

                    {session?.user ? (
                      <div className="flex items-center justify-between border border-[#E4E4E7] bg-white px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[10px] text-[#6B7280]">
                            MASUK SEBAGAI
                          </p>
                          <p className="truncate text-[13px] font-medium text-[#141519]">
                            {session.user.email ?? session.user.name}
                          </p>
                        </div>
                        <Link
                          href="/dashboard"
                          className="ml-3 shrink-0 rounded-[2px] bg-[#141519] px-3 py-1.5 text-[12px] font-medium text-white"
                        >
                          Dashboard
                        </Link>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!authEnabled) {
                            toast.info(
                              "Konfigurasi Google Auth belum aktif di environment."
                            );
                            return;
                          }
                          void signIn("google", { callbackUrl: "/dashboard" });
                        }}
                        className="inline-flex h-10 w-full items-center justify-center rounded-[2px] border border-[#141519] bg-white px-4 text-[13px] font-medium text-[#141519] transition hover:bg-[#F4F4F5]"
                      >
                        Masuk dengan Google (Opsional)
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-8 flex items-center gap-2.5 border-t border-[#E4E4E7] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setActiveDrawer(null);
                    handleTryDemo();
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-[2px] bg-[#141519] px-4 text-[12px] font-medium text-white transition hover:bg-[#27272A]"
                >
                  Coba Data Demo
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setActiveDrawer(null);
                    openFilePicker();
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#141519] bg-white px-4 text-[12px] font-medium text-[#141519] transition hover:bg-[#F4F4F5]"
                >
                  <span>Unggah CSV</span>
                  <PaperIcon className="h-[13px] w-[13px]" />
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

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
