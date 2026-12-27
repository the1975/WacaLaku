"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ArrowLeftRight,
  BarChart3,
  Clock,
  Download,
  FolderDown,
  Home,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Tag,
  Upload,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { cn } from "@/lib/utils";
import { DASHBOARD_TABS, type DashboardTab } from "./types";

const TAB_ICONS: Record<DashboardTab, typeof BarChart3> = {
  ringkasan: BarChart3,
  bundling: Tag,
  pola: Clock,
  bandingkan: ArrowLeftRight,
};

export interface NavUserInfo {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface DashboardNavProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  periodLabel: string;
  sourceLabel: string;
  isDemo: boolean;
  user: NavUserInfo | null;
  onUploadClick: () => void;
  onSaveClick: () => void;
  onArchiveClick: () => void;
  onExportPdfClick: () => void;
  onSignInClick: () => void;
  onSignOutClick: () => void;
}

function shortPeriod(label: string): string {
  const parts = label.trim().split(/\s+/);
  if (parts.length < 2) return label;
  const month = parts[0].length > 4 ? parts[0].slice(0, 3) : parts[0];
  return `${month} ${parts.slice(1).join(" ")}`;
}

interface AvatarDropdownProps {
  user: NavUserInfo | null;
  isDemo: boolean;
  sourceLabel: string;
  compact?: boolean;
  showMobileActions?: boolean;
  onSaveClick: () => void;
  onArchiveClick: () => void;
  onExportPdfClick: () => void;
  onSignInClick: () => void;
  onSignOutClick: () => void;
}

function AvatarDropdown({
  user,
  isDemo,
  sourceLabel,
  compact = false,
  showMobileActions = false,
  onSaveClick,
  onArchiveClick,
  onExportPdfClick,
  onSignInClick,
  onSignOutClick,
}: AvatarDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Menu akun dan arsip"
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-brand-soft text-brand transition hover:border-brand/40",
          compact ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        {user?.image ? (
          <img
            src={user.image}
            alt={user.name ?? "Profil"}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <User className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-bento-dark backdrop-blur-xl"
          >
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <p className="truncate text-xs font-semibold text-[#181C24]">
                {user?.name ?? (isDemo ? "Mode Demo" : "Sesi Tamu")}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {user?.email ?? sourceLabel}
              </p>
            </div>

            <div className="my-1.5 h-px bg-slate-200/70" />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onArchiveClick();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-brand-soft hover:text-brand"
            >
              <Archive className="h-3.5 w-3.5" />
              Arsip Laporan
            </button>

            {showMobileActions && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSaveClick();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-brand-soft hover:text-brand"
                >
                  <FolderDown className="h-3.5 w-3.5" />
                  Simpan Laporan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onExportPdfClick();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-brand-soft hover:text-brand"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
              </>
            )}

            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <Home className="h-3.5 w-3.5" />
              Kembali ke Beranda
            </Link>

            <div className="my-1.5 h-px bg-slate-200/70" />

            {user ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSignOutClick();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-delta-neg transition hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar Akun
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSignInClick();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-brand transition hover:bg-brand-soft"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk Google
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DashboardNav({
  activeTab,
  onTabChange,
  periodLabel,
  sourceLabel,
  isDemo,
  user,
  onUploadClick,
  onSaveClick,
  onArchiveClick,
  onExportPdfClick,
  onSignInClick,
  onSignOutClick,
}: DashboardNavProps) {
  const [tabletMenuOpen, setTabletMenuOpen] = useState(false);
  const tabletMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tabletMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTabletMenuOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        tabletMenuRef.current &&
        !tabletMenuRef.current.contains(e.target as Node)
      ) {
        setTabletMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [tabletMenuOpen]);

  const compactPeriod = shortPeriod(periodLabel);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/[0.86] backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Desktop >= 1024px: Dual-Row Header Tabs (ala Vercel) */}
          <div className="hidden lg:block">
            <div className="flex h-16 items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link href="/" className="transition hover:opacity-85">
                  <BrandLogo />
                </Link>
                <span className="text-slate-300">/</span>
                <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                  {periodLabel}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onUploadClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-graphite transition hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload CSV
                </button>
                <button
                  type="button"
                  onClick={onSaveClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-graphite transition hover:bg-slate-50"
                >
                  <FolderDown className="h-3.5 w-3.5" />
                  Simpan Laporan
                </button>
                <button
                  type="button"
                  onClick={onExportPdfClick}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-graphite px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
                <AvatarDropdown
                  user={user}
                  isDemo={isDemo}
                  sourceLabel={sourceLabel}
                  onSaveClick={onSaveClick}
                  onArchiveClick={onArchiveClick}
                  onExportPdfClick={onExportPdfClick}
                  onSignInClick={onSignInClick}
                  onSignOutClick={onSignOutClick}
                />
              </div>
            </div>

            <nav className="flex items-center gap-6" aria-label="Navigasi utama">
              {DASHBOARD_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={cn(
                      "relative pb-3 pt-1 text-sm font-medium transition-colors duration-150",
                      isActive
                        ? "font-semibold text-[#181C24]"
                        : "text-slate-500 hover:text-[#181C24]"
                    )}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.span
                        layoutId="desktop-tab-underline"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Tablet 768px - 1023px: Single-Row Header + Menu Dropdown Kaca */}
          <div
            ref={tabletMenuRef}
            className="relative hidden h-16 items-center justify-between gap-3 md:flex lg:hidden"
          >
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTabletMenuOpen((v) => !v)}
                aria-label="Buka menu navigasi"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-graphite transition hover:bg-slate-50"
              >
                {tabletMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
              <Link href="/" className="transition hover:opacity-85">
                <BrandLogo />
              </Link>
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                {compactPeriod}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onUploadClick}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-graphite transition hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload CSV
              </button>
              <button
                type="button"
                onClick={onExportPdfClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-graphite px-3 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover"
              >
                <Download className="h-3.5 w-3.5" />
                Export PDF
              </button>
              <AvatarDropdown
                user={user}
                isDemo={isDemo}
                sourceLabel={sourceLabel}
                onSaveClick={onSaveClick}
                onArchiveClick={onArchiveClick}
                onExportPdfClick={onExportPdfClick}
                onSignInClick={onSignInClick}
                onSignOutClick={onSignOutClick}
              />
            </div>

            <AnimatePresence>
              {tabletMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-bento-dark backdrop-blur-xl"
                >
                  <div className="space-y-0.5">
                    {DASHBOARD_TABS.map((tab) => {
                      const Icon = TAB_ICONS[tab.id];
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            onTabChange(tab.id);
                            setTabletMenuOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                            isActive
                              ? "bg-brand-soft font-semibold text-brand"
                              : "text-slate-700 hover:bg-slate-100/80"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="my-2 h-px bg-slate-200/70" />

                  <button
                    type="button"
                    onClick={() => {
                      setTabletMenuOpen(false);
                      onSaveClick();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <FolderDown className="h-3.5 w-3.5" />
                    Simpan Laporan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTabletMenuOpen(false);
                      onArchiveClick();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Arsip Laporan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTabletMenuOpen(false);
                      onExportPdfClick();
                    }}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl bg-graphite px-3 py-2 text-xs font-semibold text-white transition hover:bg-graphite-hover"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile < 768px: Minimal Top Header */}
          <div className="flex h-14 items-center justify-between md:hidden">
            <div className="flex items-center gap-2">
              <Link href="/" className="transition hover:opacity-85">
                <BrandLogo />
              </Link>
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                {compactPeriod}
              </span>
            </div>

            <AvatarDropdown
              user={user}
              isDemo={isDemo}
              sourceLabel={sourceLabel}
              compact
              showMobileActions
              onSaveClick={onSaveClick}
              onArchiveClick={onArchiveClick}
              onExportPdfClick={onExportPdfClick}
              onSignInClick={onSignInClick}
              onSignOutClick={onSignOutClick}
            />
          </div>
        </div>
      </header>

      {/* Mobile < 768px: Floating Dark-Graphite Glass Dock */}
      <nav
        aria-label="Navigasi bawah mobile"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
        className="fixed left-1/2 z-40 -translate-x-1/2 md:hidden"
      >
        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-graphite/[0.88] p-1.5 shadow-bento-dark backdrop-blur-xl">
          {DASHBOARD_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-label={tab.label}
                title={tab.label}
                className={cn(
                  "relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150",
                  isActive ? "text-white" : "text-slate-300 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-active"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 34,
                    }}
                    className="absolute inset-0 rounded-full bg-brand-bar shadow-sm"
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px]" strokeWidth={2} />
              </button>
            );
          })}

          <div className="mx-0.5 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={onUploadClick}
            aria-label="Upload CSV"
            title="Upload CSV"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      </nav>
    </>
  );
}
