"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  getDemoWorkspace,
  readWorkspace,
  type StoredWorkspace,
} from "@/lib/analysis-store";
import { formatCompactRupiah, formatNumberId } from "@/lib/format";

export default function DashboardPlaceholderPage() {
  const [workspace, setWorkspace] = useState<StoredWorkspace | null>(null);

  useEffect(() => {
    setWorkspace(readWorkspace() ?? getDemoWorkspace());
  }, []);

  if (!workspace) {
    return null;
  }

  const { current, isDemo } = workspace;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
              {current.periodLabel}
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-graphite hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="bento-card p-6">
          <h1 className="text-lg font-bold text-[#181C24]">
            Data siap ditampilkan ({isDemo ? "Mode Demo" : current.sourceFile})
          </h1>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs text-slate-500">Total Omzet</p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {formatCompactRupiah(current.kpi.totalRevenue)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs text-slate-500">Total Struk</p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {formatNumberId(current.kpi.totalReceipts)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs text-slate-500">Top Bundling</p>
              <p className="mt-1 text-sm font-semibold">
                {current.bundling.strengthen[0]
                  ? `${current.bundling.strengthen[0].antecedent} + ${current.bundling.strengthen[0].consequent}`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs text-slate-500">Jam Sepi</p>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {current.timePattern.quietWindow?.label ?? "—"}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Tahap berikutnya: mengganti halaman sementara ini dengan UI dashboard
            penuh (Dual-Row Tabs, Dropdown Kaca Tablet, Floating Glass Dock
            Mobile, grafik Recharts, &amp; simulator diskon).
          </p>
        </div>
      </main>
    </div>
  );
}
