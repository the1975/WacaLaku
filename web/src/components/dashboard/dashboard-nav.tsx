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
          "flex items-center justify-center overflow-hidden rounded-full border border-[#E4E4E7] bg-[#F5F3FF] text-brand transition hover:border-brand/40",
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
            className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[4px] border border-[#E4E4E7] bg-white p-1.5 shadow-bento-dark"
          >
            <div className="rounded-[2px] border border-[#E4E4E7]/70 bg-[#F8F8FA] px-3 py-2">
              <p className="truncate text-xs font-semibold text-[#141519]">
                {user?.name ?? (isDemo ? "Mode Demo" : "Sesi Tamu")}
              </p>
              <p className="mt-0.5 truncate font-mono-tech text-[10px] text-[#71717A]">
                {user?.email ?? sourceLabel}
              </p>
            </div>

            <div className="my-1.5 h-px bg-[#E4E4E7]" />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onArchiveClick();
              }}
              className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-brand-soft hover:text-brand"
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-brand-soft hover:text-brand"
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-brand-soft hover:text-brand"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
              </>
            )}

            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5]"
            >
              <Home className="h-3.5 w-3.5" />
              Kembali ke Beranda
            </Link>

            <div className="my-1.5 h-px bg-[#E4E4E7]" />

            {user ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSignOutClick();
                }}
                className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-medium text-delta-neg transition hover:bg-rose-50"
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
                className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 text-xs font-semibold text-brand transition hover:bg-brand-soft"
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
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Desktop >= 1024px */}
          <div className="hidden lg:block">
            <div className="flex h-16 items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link href="/" className="transition hover:opacity-85">
                  <BrandLogo />
                </Link>
                <span className="font-mono-tech text-[#D4D4D8]">/</span>
                <span className="rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-2.5 py-1 font-mono-tech text-[11px] font-medium uppercase tracking-[0.02em] text-[#141519]">
                  {periodLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onUploadClick}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#141519] transition hover:border-[#141519]/30 hover:bg-[#F8F8FA]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload CSV
                </button>
                <button
                  type="button"
                  onClick={onSaveClick}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#141519] transition hover:border-[#141519]/30 hover:bg-[#F8F8FA]"
                >
                  <FolderDown className="h-3.5 w-3.5" />
                  Simpan Laporan
                </button>
                <button
                  type="button"
                  onClick={onExportPdfClick}
                  className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#141519] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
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
                        ? "font-semibold text-[#141519]"
                        : "text-[#71717A] hover:text-[#141519]"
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
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-brand"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Tablet 768px - 1023px */}
          <div
            ref={tabletMenuRef}
            className="relative hidden h-16 items-center justify-between gap-3 md:flex lg:hidden"
          >
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTabletMenuOpen((v) => !v)}
                aria-label="Buka menu navigasi"
                className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#E4E4E7] bg-white text-[#141519] transition hover:bg-[#F8F8FA]"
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
              <span className="rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-2.5 py-0.5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.02em] text-[#141519]">
                {compactPeriod}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onUploadClick}
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#141519] transition hover:bg-[#F8F8FA]"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload CSV
              </button>
              <button
                type="button"
                onClick={onExportPdfClick}
                className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#141519] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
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
                  className="absolute left-0 top-full z-50 mt-2 w-60 rounded-[4px] border border-[#E4E4E7] bg-white p-1.5 shadow-bento-dark"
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
                            "flex w-full items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-sm font-medium transition",
                            isActive
                              ? "bg-brand-soft font-semibold text-brand"
                              : "text-[#3F3F46] hover:bg-[#F4F4F5]"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="my-2 h-px bg-[#E4E4E7]" />

                  <button
                    type="button"
                    onClick={() => {
                      setTabletMenuOpen(false);
                      onSaveClick();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5]"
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
                    className="flex w-full items-center gap-2.5 rounded-[2px] px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5]"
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
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#141519] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile < 768px */}
          <div className="flex h-[54px] items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <Link href="/" className="transition hover:opacity-85">
                <BrandLogo compact />
              </Link>
              <span className="rounded-[2px] border border-[#E4E4E7] bg-[#F8F8FA] px-2 py-0.5 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.02em] text-[#141519]">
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

      {/* Mobile < 768px: Crisp Matte Charcoal Floating Dock */}
      <nav
        aria-label="Navigasi bawah mobile"
        style={{ bottom: "max(0.9rem, env(safe-area-inset-bottom))" }}
        className="fixed left-1/2 z-40 -translate-x-1/2 md:hidden"
      >
        <div className="flex items-center gap-1.5 rounded-[5px] border border-[#2E2F36] bg-[#141519]/[0.96] p-1.5 shadow-bento-dark backdrop-blur-md">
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
                  "relative flex h-9 w-9 items-center justify-center rounded-[3px] transition-colors duration-150",
                  isActive ? "text-white" : "text-[#A1A1AA] hover:text-white"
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
                    className="absolute inset-0 rounded-[3px] bg-brand"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" strokeWidth={1.85} />
              </button>
            );
          })}

          <div className="mx-0.5 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={onUploadClick}
            aria-label="Upload CSV"
            title="Upload CSV"
            className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/20 bg-white/[0.06] text-white transition hover:bg-white/15"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </nav>
    </>
  );
}
