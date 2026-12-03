import { useState } from 'react';
import {
  Check,
  DatabaseBackup,
  FolderCog,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CategoryItem, SchoolIdentity, ThemeMode } from '../types/portal';
import { CategoryIcon } from './CategoryIcon';
import { PortalEmblem } from './PortalEmblem';

interface SidebarProps {
  isAdmin: boolean;
  adminEmail?: string | null;
  identity: SchoolIdentity;
  onUpdateIdentity: (next: SchoolIdentity) => void;
  categories: CategoryItem[];
  categoryCounts: Record<string, number>;
  totalAppsCount: number;
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCategoryManager: () => void;
  onOpenBackupModal: () => void;
  onOpenAdminLogin: () => void;
  onOpenChangePin: () => void;
  onLogoutAdmin: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Sidebar({
  isAdmin,
  adminEmail,
  identity,
  onUpdateIdentity,
  categories,
  categoryCounts,
  totalAppsCount,
  selectedCategoryId,
  onSelectCategory,
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
  onOpenCategoryManager,
  onOpenBackupModal,
  onOpenAdminLogin,
  onOpenChangePin,
  onLogoutAdmin,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [isEditingIdentity, setIsEditingIdentity] = useState(false);
  const [draftPortalTitle, setDraftPortalTitle] = useState(identity.portalTitle);
  const [draftSchoolName, setDraftSchoolName] = useState(identity.schoolName);
  const [draftAcademicYear, setDraftAcademicYear] = useState(identity.academicYear);

  const startEditing = () => {
    if (!isAdmin) return;
    setDraftPortalTitle(identity.portalTitle);
    setDraftSchoolName(identity.schoolName);
    setDraftAcademicYear(identity.academicYear);
    setIsEditingIdentity(true);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateIdentity({
      portalTitle: draftPortalTitle.trim() || identity.portalTitle,
      schoolName: draftSchoolName.trim() || identity.schoolName,
      academicYear: draftAcademicYear.trim() || identity.academicYear,
    });
    setIsEditingIdentity(false);
  };

  const handleSelectNav = (categoryId: string) => {
    onSelectCategory(categoryId);
    onCloseMobile();
  };

  const renderSidebarContent = (layoutScope: 'desktop' | 'mobile') => {
    const showLabels = !isCollapsed || layoutScope === 'mobile';

    return (
      <div className="flex h-full flex-col bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100">
        {/* Portal Identity Header */}
        <div className="border-b border-slate-200 px-4 py-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <PortalEmblem className="h-10 w-10 shrink-0 rounded-xl shadow-xs" />
              {showLabels && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                    {identity.portalTitle}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {isAdmin ? adminEmail || 'Mode Admin Kurikulum' : 'Portal Pengguna'}
                  </p>
                </div>
              )}
            </div>

            {layoutScope === 'mobile' && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu navigasi"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {showLabels && (
            <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800/80">
              {isAdmin && isEditingIdentity ? (
                <form onSubmit={handleSaveIdentity} className="space-y-2">
                  <div>
                    <label htmlFor={`sidebar-portal-title-${layoutScope}`} className="sr-only">
                      Nama Portal
                    </label>
                    <input
                      id={`sidebar-portal-title-${layoutScope}`}
                      type="text"
                      value={draftPortalTitle}
                      onChange={(e) => setDraftPortalTitle(e.target.value)}
                      placeholder="Nama Portal"
                      maxLength={40}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label htmlFor={`sidebar-school-name-${layoutScope}`} className="sr-only">
                      Nama Sekolah
                    </label>
                    <input
                      id={`sidebar-school-name-${layoutScope}`}
                      type="text"
                      value={draftSchoolName}
                      onChange={(e) => setDraftSchoolName(e.target.value)}
                      placeholder="Nama Sekolah"
                      maxLength={80}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor={`sidebar-academic-year-${layoutScope}`} className="sr-only">
                      Tahun Ajaran Aktif
                    </label>
                    <input
                      id={`sidebar-academic-year-${layoutScope}`}
                      type="text"
                      value={draftAcademicYear}
                      onChange={(e) => setDraftAcademicYear(e.target.value)}
                      placeholder="Tahun Ajaran"
                      maxLength={50}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingIdentity(false)}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Simpan
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {identity.schoolName}
                    </p>
                    <p className="mt-0.5 truncate font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      TA {identity.academicYear}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={startEditing}
                      title="Edit nama portal, sekolah, dan tahun ajaran"
                      aria-label="Edit nama portal, sekolah, dan tahun ajaran"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Category Navigation */}
        <nav aria-label="Kategori Aplikasi Kurikulum" className="flex-1 overflow-y-auto px-3 py-4">
          {showLabels && (
            <p className="mb-2 px-2.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
              Menu Kategori
            </p>
          )}

          <ul className="space-y-1">
            <li>
              <motion.button
                type="button"
                onClick={() => handleSelectNav('all')}
                title={!showLabels ? 'Semua Aplikasi' : undefined}
                whileTap={{ scale: 0.98 }}
                className={`group relative flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-left text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  selectedCategoryId === 'all'
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                }`}
              >
                {selectedCategoryId === 'all' && (
                  <motion.span
                    layoutId={`sidebar-active-${layoutScope}`}
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-emerald-50 ring-1 ring-emerald-600/15 dark:bg-emerald-950/70 dark:ring-emerald-500/20"
                  />
                )}
                <span className="relative z-10 flex min-w-0 items-center gap-3">
                  <LayoutGrid
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      selectedCategoryId === 'all'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : ''
                    }`}
                    aria-hidden="true"
                  />
                  {showLabels && <span className="truncate">Semua Aplikasi</span>}
                </span>
                {showLabels && (
                  <span
                    className={`relative z-10 ml-2 shrink-0 font-mono-tabular text-xs ${
                      selectedCategoryId === 'all'
                        ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {totalAppsCount}
                  </span>
                )}
              </motion.button>
            </li>

            {categories.map((category) => {
              const count = categoryCounts[category.id] ?? 0;
              const isActive = selectedCategoryId === category.id;
              return (
                <li key={category.id}>
                  <motion.button
                    type="button"
                    onClick={() => handleSelectNav(category.id)}
                    title={!showLabels ? category.name : undefined}
                    whileTap={{ scale: 0.98 }}
                    className={`group relative flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-left text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      isActive
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`sidebar-active-${layoutScope}`}
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-emerald-50 ring-1 ring-emerald-600/15 dark:bg-emerald-950/70 dark:ring-emerald-500/20"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                      <CategoryIcon
                        icon={category.icon}
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                          isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                      />
                      {showLabels && <span className="truncate">{category.name}</span>}
                    </span>
                    {showLabels && (
                      <span
                        className={`relative z-10 ml-2 shrink-0 font-mono-tabular text-xs ${
                          isActive
                            ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Management & Preferences Footer */}
        <div className="border-t border-slate-200 p-3 pb-4 dark:border-slate-800">
          <div className="space-y-1">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onOpenCategoryManager();
                    onCloseMobile();
                  }}
                  title={!showLabels ? 'Kelola Kategori' : undefined}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                >
                  <FolderCog className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {showLabels && <span className="truncate">Kelola Kategori</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenBackupModal();
                    onCloseMobile();
                  }}
                  title={!showLabels ? 'Backup & Reset Data' : undefined}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                >
                  <DatabaseBackup className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {showLabels && <span className="truncate">Backup &amp; Reset</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenChangePin();
                    onCloseMobile();
                  }}
                  title={!showLabels ? 'Ubah Sandi Admin' : undefined}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                >
                  <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {showLabels && <span className="truncate">Ubah Sandi Admin</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onLogoutAdmin();
                    onCloseMobile();
                  }}
                  title={!showLabels ? 'Keluar Mode Admin' : undefined}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {showLabels && <span className="truncate">Keluar Mode Admin</span>}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenAdminLogin();
                  onCloseMobile();
                }}
                title={!showLabels ? 'Masuk Mode Admin' : undefined}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                {showLabels && <span className="truncate">Masuk Mode Admin</span>}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              title={
                !showLabels
                  ? theme === 'dark'
                    ? 'Aktifkan Mode Terang'
                    : 'Aktifkan Mode Gelap'
                  : undefined
              }
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
            >
              <span className="flex min-w-0 items-center gap-3">
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {showLabels && (
                  <span className="truncate">
                    {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden h-full shrink-0 border-r border-slate-200 transition-[width] duration-200 lg:block dark:border-slate-800 ${
          isCollapsed ? 'w-[72px]' : 'w-68'
        }`}
      >
        <div className="h-full">{renderSidebarContent('desktop')}</div>
      </aside>

      <AnimatePresence>
        {isMobileOpen && (
          <div
            className="fixed inset-0 z-40 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi Portal Kurikulum"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="relative z-50 h-full w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-slate-800"
            >
              {renderSidebarContent('mobile')}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
