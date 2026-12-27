"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ColumnMapping } from "@/core";
import { computeComparison } from "@/core";
import { ColumnMappingModal } from "@/components/column-mapping-modal";
import { BundlingFeaturedCard } from "@/components/dashboard/bundling-featured-card";
import { BundlingTab } from "@/components/dashboard/bundling-tab";
import { CompareTab } from "@/components/dashboard/compare-tab";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { HourlyChart } from "@/components/dashboard/hourly-chart";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { TimePatternTab } from "@/components/dashboard/time-pattern-tab";
import type { DashboardTab } from "@/components/dashboard/types";
import {
  getDemoWorkspace,
  readWorkspace,
  saveDemoWorkspace,
  saveUploadedWorkspace,
  saveWorkspace,
  type StoredWorkspace,
} from "@/lib/analysis-store";
import { formatNumberId, inferPeriodLabel } from "@/lib/format";
import { exportAnalysisPdf } from "@/lib/pdf-export";
import { AnalyticsWorkerClient } from "@/lib/worker-client";
import type { ParsedPayload } from "@/workers/analytics.worker";

type UploadTarget = "current" | "baseline";

export default function DashboardPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<AnalyticsWorkerClient | null>(null);
  const hasShownIntroRef = useRef(false);

  const [workspace, setWorkspace] = useState<StoredWorkspace | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>("ringkasan");
  const [animateIntro, setAnimateIntro] = useState(true);

  const [uploadTarget, setUploadTarget] = useState<UploadTarget>("current");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPayload, setParsedPayload] = useState<ParsedPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const existing = readWorkspace();
    setWorkspace(existing ?? getDemoWorkspace());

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
    if (!selectedFile || !workerRef.current || !workspace) return;

    setIsAnalyzing(true);
    const toastId = toast.loading("Membersihkan data...");

    try {
      const summary = await workerRef.current.analyze(
        mapping,
        periodLabel,
        selectedFile.name,
        (label) => toast.loading(label, { id: toastId })
      );

      if (uploadTarget === "baseline") {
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

  if (!workspace) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bento-card h-28 animate-pulse bg-white/70 p-4"
            />
          ))}
        </div>
        <div className="bento-card h-72 animate-pulse bg-white/70" />
      </div>
    );
  }

  const { current, baseline, comparison, isDemo } = workspace;

  return (
    <div className="min-h-screen">
      <DashboardNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        periodLabel={current.periodLabel}
        sourceLabel={current.sourceFile}
        isDemo={isDemo}
        onUploadClick={() => openFilePicker("current")}
        onSaveClick={() =>
          toast.info("Arsip laporan cloud akan aktif di tahap Neon + Auth.")
        }
        onExportPdfClick={async () => {
          const toastId = toast.loading("Menyiapkan laporan PDF A4...");
          try {
            const fileName = await exportAnalysisPdf(current, comparison);
            toast.success(`PDF tersimpan · ${fileName}`, { id: toastId });
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Gagal membuat laporan PDF.",
              { id: toastId }
            );
          }
        }}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:pb-10 lg:pt-6">
        {activeTab === "ringkasan" && (
          <div className="space-y-4 lg:space-y-5">
            <KpiRow
              kpi={current.kpi}
              comparison={comparison}
              animateIntro={animateIntro}
            />

            {/* Mobile: Kartu Bundling tampil dulu; Tablet/Desktop: Grafik kiri, Bundling kanan */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 lg:gap-5">
              <div className="order-2 md:order-1 md:col-span-7 lg:col-span-8">
                <HourlyChart
                  timePattern={current.timePattern}
                  animateIntro={animateIntro}
                />
              </div>
              <div className="order-1 md:order-2 md:col-span-5 lg:col-span-4">
                <BundlingFeaturedCard
                  bundling={current.bundling}
                  quietWindow={current.timePattern.quietWindow}
                  animateIntro={animateIntro}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "bundling" && (
          <BundlingTab
            bundling={current.bundling}
            quietWindow={current.timePattern.quietWindow}
          />
        )}

        {activeTab === "pola" && (
          <TimePatternTab
            timePattern={current.timePattern}
            menuMatrix={current.menuMatrix}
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
    </div>
  );
}
