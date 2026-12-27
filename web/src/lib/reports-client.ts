import type { AnalysisSummary } from "@/core";

export interface SavedReportRecord {
  id: string;
  label: string;
  periodLabel: string;
  summaryJson: AnalysisSummary;
  createdAt: string;
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchSavedReports(): Promise<SavedReportRecord[]> {
  const res = await fetch("/api/reports", {
    method: "GET",
    cache: "no-store",
  });
  const data = await parseJsonSafe<{
    reports?: SavedReportRecord[];
    error?: string;
  }>(res);

  if (!res.ok) {
    throw new Error(data?.error ?? "Gagal memuat daftar arsip laporan.");
  }
  return data?.reports ?? [];
}

export async function saveReportToCloud(
  label: string,
  summary: AnalysisSummary
): Promise<SavedReportRecord> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, summary }),
  });
  const data = await parseJsonSafe<{
    report?: SavedReportRecord;
    error?: string;
  }>(res);

  if (!res.ok || !data?.report) {
    throw new Error(data?.error ?? "Gagal menyimpan laporan ke arsip.");
  }
  return data.report;
}

export async function deleteSavedReport(id: string): Promise<void> {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await parseJsonSafe<{ error?: string }>(res);

  if (!res.ok) {
    throw new Error(data?.error ?? "Gagal menghapus laporan dari arsip.");
  }
}
