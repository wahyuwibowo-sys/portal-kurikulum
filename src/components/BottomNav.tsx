import {
  DatabaseBackup,
  FolderCog,
  Home,
  LayoutGrid,
  Menu,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';

export type BottomNavActiveTab =
  | 'home'
  | 'categories'
  | 'search'
  | 'add'
  | 'backup'
  | 'admin'
  | 'menu';

interface BottomNavProps {
  isAdmin: boolean;
  activeTab: BottomNavActiveTab;
  onHome: () => void;
  onCategories: () => void;
  onSearch: () => void;
  onAddApp: () => void;
  onBackup: () => void;
  onAdminLogin: () => void;
  onMenu: () => void;
}

interface NavItemConfig {
  id: BottomNavActiveTab;
  label: string;
  icon: typeof Home;
  onClick: () => void;
  isPrimaryAction?: boolean;
}

export function BottomNav({
  isAdmin,
  activeTab,
  onHome,
  onCategories,
  onSearch,
  onAddApp,
  onBackup,
  onAdminLogin,
  onMenu,
}: BottomNavProps) {
  const items: NavItemConfig[] = isAdmin
    ? [
        { id: 'home', label: 'Beranda', icon: Home, onClick: onHome },
        { id: 'categories', label: 'Kategori', icon: FolderCog, onClick: onCategories },
        {
          id: 'add',
          label: 'Tambah',
          icon: Plus,
          onClick: onAddApp,
          isPrimaryAction: true,
        },
        { id: 'backup', label: 'Backup', icon: DatabaseBackup, onClick: onBackup },
        { id: 'menu', label: 'Menu', icon: Menu, onClick: onMenu },
      ]
    : [
        { id: 'home', label: 'Beranda', icon: Home, onClick: onHome },
        { id: 'categories', label: 'Kategori', icon: LayoutGrid, onClick: onCategories },
        { id: 'search', label: 'Cari', icon: Search, onClick: onSearch },
        { id: 'menu', label: 'Menu', icon: Menu, onClick: onMenu },
        { id: 'admin', label: 'Admin', icon: ShieldCheck, onClick: onAdminLogin },
      ];

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]">
      <nav
        aria-label="Navigasi mengambang bawah"
        className="pointer-events-auto w-full max-w-md rounded-full border border-white/70 bg-white/75 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 ring-inset backdrop-blur-2xl supports-[backdrop-filter]:bg-white/65 dark:border-slate-700/75 dark:bg-slate-900/75 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55)] dark:ring-white/10 dark:supports-[backdrop-filter]:bg-slate-900/65"
      >
        <div className="grid h-14 grid-cols-5 items-center gap-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            if (item.isPrimaryAction) {
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-label="Tambah aplikasi baru"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className="group flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-center focus-visible:outline-2 focus-visible:outline-emerald-600"
                >
                  <span className="flex h-8 w-12 items-center justify-center rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-600/30 transition-shadow group-hover:shadow-emerald-600/45 dark:from-emerald-400 dark:to-emerald-600">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-[10px] leading-none font-bold tracking-tight whitespace-nowrap text-emerald-700 dark:text-emerald-300">
                    {item.label}
                  </span>
                </motion.button>
              );
            }

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={item.onClick}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="group relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-center focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <span className="relative flex h-7 w-12 items-center justify-center rounded-full">
                  {isActive && (
                    <motion.span
                      layoutId="bottom-nav-active-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-emerald-600/15 ring-1 ring-emerald-600/20 dark:bg-emerald-400/20 dark:ring-emerald-400/25"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-[18px] w-[18px] transition-transform duration-150 ${
                      isActive
                        ? 'scale-105 text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-600 group-hover:scale-105 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white'
                    }`}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={`text-[10px] leading-none tracking-tight whitespace-nowrap transition-colors ${
                    isActive
                      ? 'font-bold text-emerald-800 dark:text-emerald-300'
                      : 'font-medium text-slate-600 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-white'
                  }`}
                >
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
