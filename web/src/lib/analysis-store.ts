import comparisonJson from "@/data/comparison_sep_okt_2026.json";
import oktoberJson from "@/data/oktober_2026_summary.json";
import septemberJson from "@/data/september_2026_summary.json";
import type { AnalysisSummary, ComparisonSummary } from "@/core";

const STORAGE_KEY = "wacalaku_workspace_v1";

export interface StoredWorkspace {
  isDemo: boolean;
  current: AnalysisSummary;
  baseline: AnalysisSummary | null;
  comparison: ComparisonSummary | null;
  savedAt: string;
}

export function getDemoWorkspace(): StoredWorkspace {
  return {
    isDemo: true,
    current: oktoberJson as unknown as AnalysisSummary,
    baseline: septemberJson as unknown as AnalysisSummary,
    comparison: comparisonJson as unknown as ComparisonSummary,
    savedAt: new Date().toISOString(),
  };
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Abaikan jika sessionStorage penuh atau diblokir browser
  }
}

export function saveDemoWorkspace(): StoredWorkspace {
  const demo = getDemoWorkspace();
  saveWorkspace(demo);
  return demo;
}

export function saveUploadedWorkspace(summary: AnalysisSummary): StoredWorkspace {
  const workspace: StoredWorkspace = {
    isDemo: false,
    current: summary,
    baseline: null,
    comparison: null,
    savedAt: new Date().toISOString(),
  };
  saveWorkspace(workspace);
  return workspace;
}

export function readWorkspace(): StoredWorkspace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredWorkspace;
  } catch {
    return null;
  }
}

export function clearWorkspace(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan
  }
}
