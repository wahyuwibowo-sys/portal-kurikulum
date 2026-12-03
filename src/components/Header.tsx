import { RefObject, useEffect } from 'react';
import {
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from 'lucide-react';

interface HeaderProps {
  isAdmin: boolean;
  activeCategoryName: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  isSidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenAddModal: () => void;
  onOpenAdminLogin: () => void;
  onLogoutAdmin: () => void;
}

export function Header({
  isAdmin,
  activeCategoryName,
  searchQuery,
  onSearchChange,
  searchInputRef,
  isSidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  onOpenAddModal,
  onOpenAdminLogin,
  onLogoutAdmin,
}: HeaderProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchInputRef]);

  return (
    <header className="relative z-30 border-b border-emerald-800/30 bg-emerald-700 text-white lg:sticky lg:top-0 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:gap-6">
        {/* Left: Sidebar toggle + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Buka menu navigasi"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden dark:border-slate-700 dark:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            aria-label={isSidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            title={isSidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:flex dark:border-slate-700 dark:bg-slate-800"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <div className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
            <span className="whitespace-nowrap text-emerald-100/80 dark:text-slate-400">
              Menu
            </span>
            <span className="text-emerald-200/50 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="truncate font-semibold text-white">
              {activeCategoryName}
            </span>
          </div>
        </div>

        {/* Right: Instant Search + Role Action */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-2.5">
          <div className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-100/80 dark:text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari aplikasi..."
              aria-label="Cari aplikasi kurikulum"
              className="h-9 w-full rounded-xl border border-white/25 bg-white/15 pr-8 pl-9 text-sm text-white transition-all duration-150 placeholder:text-emerald-100/80 focus:border-white/60 focus:bg-white focus:text-slate-900 focus:ring-2 focus:ring-white/25 focus:placeholder:text-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 dark:focus:text-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus kata kunci pencarian"
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-emerald-100 hover:text-white dark:text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-emerald-800 shadow-xs transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-3.5 sm:text-sm dark:bg-emerald-500 dark:text-white dark:hover:bg-emerald-600"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden whitespace-nowrap sm:inline">Tambah Aplikasi</span>
                <span className="whitespace-nowrap sm:hidden">Tambah</span>
              </button>
              <button
                type="button"
                onClick={onLogoutAdmin}
                title="Keluar dari Mode Admin"
                aria-label="Keluar dari Mode Admin"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white sm:px-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden whitespace-nowrap md:inline">Kunci Admin</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              title="Masuk Mode Admin untuk mengedit portal"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
