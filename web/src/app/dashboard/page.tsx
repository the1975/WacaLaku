"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { Archive, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { CardCrosshairs } from "@/components/dashboard/card-crosshairs";
import type { ColumnMapping, PdfExportSelection } from "@/core";
import { computeComparison } from "@/core";
import { ColumnMappingModal } from "@/components/column-mapping-modal";
import { BundlingFeaturedCard } from "@/components/dashboard/bundling-featured-card";
import { BundlingTab } from "@/components/dashboard/bundling-tab";
import { CompareTab } from "@/components/dashboard/compare-tab";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { HourlyChart } from "@/components/dashboard/hourly-chart";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { ReportsArchiveModal } from "@/components/dashboard/reports-archive-modal";
import { SaveReportModal } from "@/components/dashboard/save-report-modal";
import { TimePatternTab } from "@/components/dashboard/time-pattern-tab";
import { ExportPdfModal } from "@/components/dashboard/export-pdf-modal";
import type { DashboardTab } from "@/components/dashboard/types";
import { useAuthConfig } from "@/components/providers";
import {
  readWorkspace,
  saveDemoWorkspace,
  saveUploadedWorkspace,
  saveWorkspace,
  type StoredWorkspace,
} from "@/lib/analysis-store";
import { formatNumberId, inferPeriodLabel } from "@/lib/format";
import { exportAnalysisPdf } from "@/lib/pdf-export";
import {
  deleteSavedReport,
  fetchSavedReports,
  saveReportToCloud,
  type SavedReportRecord,
} from "@/lib/reports-client";
import { AnalyticsWorkerClient } from "@/lib/worker-client";
import type { ParsedPayload } from "@/workers/analytics.worker";

type UploadTarget = "current" | "baseline";

export default function DashboardPage() {
  const { data: session } = useSession();
  const { authEnabled } = useAuthConfig();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<AnalyticsWorkerClient | null>(null);
  const hasShownIntroRef = useRef(false);

  const [workspace, setWorkspace] = useState<StoredWorkspace | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("ringkasan");
  const [animateIntro, setAnimateIntro] = useState(true);
  const [grossMarginPct, setGrossMarginPct] = useState(50);
  const [forecastHorizonDays, setForecastHorizonDays] = useState<7 | 14>(14);

  const [uploadTarget, setUploadTarget] = useState<UploadTarget>("current");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPayload, setParsedPayload] = useState<ParsedPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [archivedReports, setArchivedReports] = useState<SavedReportRecord[]>([]);
  const [isLoadingArchive, setIsLoadingArchive] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null);

  const isAuthenticated = Boolean(session?.user?.id);

  useEffect(() => {
    const existing = readWorkspace();
    setWorkspace(existing);
    setIsHydrated(true);

    workerRef.current = new AnalyticsWorkerClient();
    return () => {
      workerRef.current?.dispose();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!workspace) return;
    if (!hasShownIntroRef.current) {
      hasShownIntroRef.current = true;
      const timer = setTimeout(() => setAnimateIntro(false), 700);
      return () => clearTimeout(timer);
    }
  }, [workspace]);

  const loadArchive = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingArchive(true);
    try {
      const list = await fetchSavedReports();
      setArchivedReports(list);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat arsip laporan."
      );
    } finally {
      setIsLoadingArchive(false);
    }
  }, [isAuthenticated]);

  const handleSignIn = () => {
    if (!authEnabled) {
      toast.info(
        "Isi AUTH_SECRET, AUTH_GOOGLE_ID, dan AUTH_GOOGLE_SECRET di .env.local dulu."
      );
      return;
    }
    void signIn("google", { callbackUrl: "/dashboard" });
  };

  const handleSignOut = () => {
    void signOut({ callbackUrl: "/dashboard" });
  };

  const handleOpenArchive = () => {
    setArchiveModalOpen(true);
    if (isAuthenticated) {
      void loadArchive();
    }
  };

  const handleSaveReport = async (label: string) => {
    if (!workspace) return;
    setIsSavingReport(true);
    const toastId = toast.loading("Menyimpan ringkasan ke arsip...");
    try {
      const created = await saveReportToCloud(label, workspace.current);
      setArchivedReports((prev) => [created, ...prev]);
      setSaveModalOpen(false);
      toast.success(`Laporan "${created.label}" tersimpan`, { id: toastId });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan laporan.",
        { id: toastId }
      );
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleDeleteReport = async (id: string) => {
    setDeletingReportId(id);
    const toastId = toast.loading("Menghapus laporan...");
    try {
      await deleteSavedReport(id);
      setArchivedReports((prev) => prev.filter((item) => item.id !== id));
      toast.success("Laporan dihapus dari arsip", { id: toastId });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus laporan.",
        { id: toastId }
      );
    } finally {
      setDeletingReportId(null);
    }
  };

  const handleOpenSavedAsCurrent = (report: SavedReportRecord) => {
    const updated = saveUploadedWorkspace(report.summaryJson);
    hasShownIntroRef.current = false;
    setAnimateIntro(true);
    setWorkspace(updated);
    setActiveTab("ringkasan");
    setArchiveModalOpen(false);
    toast.success(`Laporan "${report.label}" dibuka`);
  };

  const handleOpenSavedAsBaseline = (report: SavedReportRecord) => {
    if (!workspace) return;
    const updated: StoredWorkspace = {
      ...workspace,
      isDemo: false,
      baseline: report.summaryJson,
      comparison: computeComparison(report.summaryJson, workspace.current),
      savedAt: new Date().toISOString(),
    };
    saveWorkspace(updated);
    setWorkspace(updated);
    setActiveTab("bandingkan");
    setArchiveModalOpen(false);
    toast.success(`Pembanding "${report.label}" aktif`);
  };

  const openFilePicker = (target: UploadTarget) => {
    setUploadTarget(target);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file || !workerRef.current) return;

    const validExt = /\.(csv|xlsx|xls)$/i.test(file.name);
    if (!validExt) {
      toast.error("Format file belum didukung. Gunakan .csv, .xlsx, atau .xls.");
      return;
    }

    const toastId = toast.loading("Membaca file...");
    try {
      const payload = await workerRef.current.parseFile(file, (label) =>
        toast.loading(label, { id: toastId })
      );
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
      if (fileInputRef.current) fileInputRef.current.value = "";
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

      if (uploadTarget === "baseline" && workspace) {
        const updated: StoredWorkspace = {
          ...workspace,
          isDemo: false,
          baseline: summary,
          comparison: computeComparison(summary, workspace.current),
          savedAt: new Date().toISOString(),
        };
        saveWorkspace(updated);
        setWorkspace(updated);
        setActiveTab("bandingkan");
        toast.success(
          `Pembanding ${summary.periodLabel} siap (${formatNumberId(
            summary.kpi.totalReceipts
          )} struk)`,
          { id: toastId }
        );
      } else {
        const updated = saveUploadedWorkspace(summary);
        hasShownIntroRef.current = false;
        setAnimateIntro(true);
        setWorkspace(updated);
        setActiveTab("ringkasan");
        toast.success(
          `${formatNumberId(summary.kpi.totalReceipts)} struk siap · ${formatNumberId(
            summary.cleaning.skippedRows
          )} baris dilewati`,
          { id: toastId }
        );
      }

      setModalOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memproses analisis.",
        { id: toastId }
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadDemo = () => {
    const demo = saveDemoWorkspace();
    setWorkspace(demo);
    toast.success("Simulasi Oktober vs September 2026 aktif");
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-swiss-grid">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
          <div className="bento-card h-36 animate-pulse bg-white/80 p-4" />
          <div className="bento-card h-72 animate-pulse bg-white/80" />
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="min-h-screen bg-swiss-grid">
        <DashboardNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          periodLabel="Belum ada data"
          sourceLabel="Unggah file CSV atau Excel"
          isDemo={false}
          user={session?.user ?? null}
          onUploadClick={() => openFilePicker("current")}
          onSaveClick={() =>
            toast.info("Unggah data transaksi dulu sebelum menyimpan laporan.")
          }
          onArchiveClick={handleOpenArchive}
          onExportPdfClick={() =>
            toast.info("Unggah data transaksi dulu sebelum ekspor PDF.")
          }
          onSignInClick={handleSignIn}
          onSignOutClick={handleSignOut}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFileSelected(e.target.files?.[0])}
        />

        <main className="mx-auto flex max-w-6xl flex-col items-center justify-center px-4 pb-28 pt-12 sm:px-6 md:pt-20">
          <section className="bento-card relative w-full max-w-lg p-6 text-center sm:p-8">
            <CardCrosshairs />
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] text-[#141519]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>

            <p className="mt-4 font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[#7C3AED]">
              00 / WORKSPACE KOSONG
            </p>
            <h1 className="mt-1.5 text-lg font-bold tracking-[-0.02em] text-[#141519] sm:text-xl">
              Belum ada data transaksi
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#52525B] sm:text-[13px]">
              Unggah file ekspor kasir (.csv, .xlsx, .xls) untuk mulai membaca
              pola jam ramai, bundling menu, dan stok harian.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => openFilePicker("current")}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[2px] bg-[#141519] px-5 text-xs font-medium text-white transition hover:bg-[#27272A]"
              >
                <Upload className="h-3.5 w-3.5" />
                Unggah CSV / Excel
              </button>

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleOpenArchive}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[2px] border border-[#E4E4E7] bg-white px-4 text-xs font-medium text-[#141519] transition hover:bg-[#F8F8FA]"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Buka Arsip
                </button>
              )}
            </div>

            <div className="mt-5 border-t border-[#E4E4E7] pt-4">
              <button
                type="button"
                onClick={handleLoadDemo}
                className="font-mono-tech text-[11px] text-[#71717A] underline decoration-[#D4D4D8] underline-offset-4 transition hover:text-[#141519] hover:decoration-[#141519]"
              >
                Atau muat data simulasi (Demo)
              </button>
            </div>
          </section>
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

        <ReportsArchiveModal
          open={archiveModalOpen}
          isAuthenticated={isAuthenticated}
          authEnabled={authEnabled}
          reports={archivedReports}
          isLoading={isLoadingArchive}
          deletingId={deletingReportId}
          onClose={() => setArchiveModalOpen(false)}
          onSignIn={handleSignIn}
          onRefresh={() => void loadArchive()}
          onOpenReport={handleOpenSavedAsCurrent}
          onCompareReport={handleOpenSavedAsBaseline}
          onDeleteReport={(id) => void handleDeleteReport(id)}
        />
      </div>
    );
  }

  const { current, baseline, comparison, isDemo } = workspace;

  return (
    <div className="min-h-screen bg-swiss-grid">
      <DashboardNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        periodLabel={current.periodLabel}
        sourceLabel={current.sourceFile}
        isDemo={isDemo}
        user={session?.user ?? null}
        onUploadClick={() => openFilePicker("current")}
        onSaveClick={() => setSaveModalOpen(true)}
        onArchiveClick={handleOpenArchive}
        onExportPdfClick={() => setPdfModalOpen(true)}
        onSignInClick={handleSignIn}
        onSignOutClick={handleSignOut}
      />

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      <main className="mx-auto max-w-6xl px-3.5 pb-28 pt-4 sm:px-5 md:pb-10 md:pt-5 lg:px-6 lg:pt-6">
        {activeTab === "ringkasan" && (
          <div className="grid grid-cols-1 gap-3.5 md:gap-4 lg:grid-cols-12 lg:gap-5">
            <div className="lg:col-span-5">
              <KpiRow
                kpi={current.kpi}
                comparison={comparison}
                animateIntro={animateIntro}
              />
            </div>

            <div className="lg:col-span-7">
              <HourlyChart
                timePattern={current.timePattern}
                animateIntro={animateIntro}
              />
            </div>

            <div className="lg:col-span-12">
              <BundlingFeaturedCard
                bundling={current.bundling}
                quietWindow={current.timePattern.quietWindow}
                animateIntro={animateIntro}
                onOpenBundlingTab={() => setActiveTab("bundling")}
              />
            </div>
          </div>
        )}

        {activeTab === "bundling" && (
          <BundlingTab
            summary={current}
            comparison={comparison}
            grossMarginPct={grossMarginPct}
            onGrossMarginChange={setGrossMarginPct}
          />
        )}

        {activeTab === "pola" && (
          <TimePatternTab
            summary={current}
            forecastHorizonDays={forecastHorizonDays}
            onHorizonChange={setForecastHorizonDays}
          />
        )}

        {activeTab === "bandingkan" && (
          <CompareTab
            current={current}
            baseline={baseline}
            onUploadBaselineClick={() => openFilePicker("baseline")}
            onLoadDemoClick={handleLoadDemo}
          />
        )}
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

      <ExportPdfModal
        open={pdfModalOpen}
        periodLabel={current.periodLabel}
        grossMarginPct={grossMarginPct}
        forecastHorizonDays={forecastHorizonDays}
        isExporting={isExportingPdf}
        hasProAccess={true}
        onGrossMarginChange={setGrossMarginPct}
        onHorizonChange={setForecastHorizonDays}
        onClose={() => setPdfModalOpen(false)}
        onExport={async (selection: PdfExportSelection) => {
          setIsExportingPdf(true);
          const toastId = toast.loading("Menyusun laporan konsultan PDF A4...");
          try {
            const fileName = await exportAnalysisPdf(
              current,
              comparison,
              selection
            );
            setPdfModalOpen(false);
            toast.success(`PDF tersimpan · ${fileName}`, { id: toastId });
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Gagal membuat laporan PDF.",
              { id: toastId }
            );
          } finally {
            setIsExportingPdf(false);
          }
        }}
      />

      <SaveReportModal
        open={saveModalOpen}
        defaultLabel={`Laporan ${current.periodLabel}`}
        isAuthenticated={isAuthenticated}
        authEnabled={authEnabled}
        isSaving={isSavingReport}
        onClose={() => setSaveModalOpen(false)}
        onSignIn={handleSignIn}
        onSave={handleSaveReport}
      />

      <ReportsArchiveModal
        open={archiveModalOpen}
        isAuthenticated={isAuthenticated}
        authEnabled={authEnabled}
        reports={archivedReports}
        isLoading={isLoadingArchive}
        deletingId={deletingReportId}
        onClose={() => setArchiveModalOpen(false)}
        onSignIn={handleSignIn}
        onRefresh={() => void loadArchive()}
        onOpenReport={handleOpenSavedAsCurrent}
        onCompareReport={handleOpenSavedAsBaseline}
        onDeleteReport={(id) => void handleDeleteReport(id)}
      />
    </div>
  );
}
