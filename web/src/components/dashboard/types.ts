export type DashboardTab = "ringkasan" | "bundling" | "pola" | "bandingkan";

export interface DashboardTabItem {
  id: DashboardTab;
  label: string;
  shortLabel: string;
}

export const DASHBOARD_TABS: DashboardTabItem[] = [
  { id: "ringkasan", label: "Ringkasan", shortLabel: "Ringkasan" },
  { id: "bundling", label: "Bundling", shortLabel: "Bundling" },
  { id: "pola", label: "Pola Waktu", shortLabel: "Pola" },
  { id: "bandingkan", label: "Bandingkan", shortLabel: "Banding" },
];
