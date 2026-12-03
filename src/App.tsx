import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  FolderPlus,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Plus,
  SearchX,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AppCard, CardDisplayMode } from './components/AppCard';
import { AppFormModal, AppFormValues } from './components/AppFormModal';
import { BackupModal } from './components/BackupModal';
import { BottomNav, BottomNavActiveTab } from './components/BottomNav';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { CategoryPickerModal } from './components/CategoryPickerModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { Header } from './components/Header';
import { PortalEmblem } from './components/PortalEmblem';
import { Sidebar } from './components/Sidebar';
import { createInitialPortalState } from './data/defaultPortalData';
import { auth, isQuotaExceededError } from './firebase';
import {
  checkUserIsAdmin,
  createAppInFirestore,
  createCategoryInFirestore,
  deleteAppInFirestore,
  deleteCategoryAndReassignAppsInFirestore,
  renameCategoryInFirestore,
  replacePortalInFirestore,
  saveIdentityToFirestore,
  seedPortalIfEmpty,
  subscribePortalData,
  updateAppInFirestore,
} from './services/portalFirestore';
import {
  CategoryIconKey,
  CategoryItem,
  PortalApp,
  PortalState,
  SchoolIdentity,
  SortOrder,
  ThemeMode,
} from './types/portal';
import {
  loadAdminPin,
  loadAdminSession,
  loadPortalState,
  loadThemeMode,
  parsePortalFromUrlSearch,
  saveAdminPin,
  saveAdminSession,
  savePortalState,
  saveThemeMode,
} from './utils/storage';

const CATEGORY_TOP_BAR_COLORS = [
  'bg-violet-500',
  'bg-sky-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-indigo-500',
  'bg-rose-500',
];

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [portalState, setPortalState] = useState<PortalState>(() => loadPortalState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadAdminSession());
  const [adminPin, setAdminPin] = useState<string>(() => loadAdminPin());
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [isRemoteSeeded, setIsRemoteSeeded] = useState<boolean>(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [displayMode, setDisplayMode] = useState<CardDisplayMode>('launcher');

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  const [isEditingHeroIdentity, setIsEditingHeroIdentity] = useState<boolean>(false);
  const [heroTitleDraft, setHeroTitleDraft] = useState<string>(portalState.identity.portalTitle);
  const [heroSchoolDraft, setHeroSchoolDraft] = useState<string>(portalState.identity.schoolName);
  const [heroYearDraft, setHeroYearDraft] = useState<string>(portalState.identity.academicYear);

  const [isAppModalOpen, setIsAppModalOpen] = useState<boolean>(false);
  const [editingApp, setEditingApp] = useState<PortalApp | null>(null);
  const [deletingApp, setDeletingApp] = useState<PortalApp | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState<boolean>(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState<boolean>(false);
  const [adminAuthModal, setAdminAuthModal] = useState<'login' | 'change-pin' | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const seededAttemptRef = useRef<boolean>(false);
  const hasPendingLocalChangesRef = useRef<boolean>(false);
  const portalStateRef = useRef<PortalState>(portalState);

  useEffect(() => {
    portalStateRef.current = portalState;
  }, [portalState]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    savePortalState(portalState);
  }, [portalState]);

  useEffect(() => {
    saveAdminSession(isAdmin);
  }, [isAdmin]);

  useEffect(() => {
    const shared = parsePortalFromUrlSearch(window.location.search);
    if (shared) {
      setPortalState(shared);
      savePortalState(shared);
      setSelectedCategoryId('all');
      setSearchQuery('');
      window.history.replaceState({}, '', window.location.pathname);
      setNotice('Daftar aplikasi berhasil dimuat dari tautan berbagi.');
    }
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setIsCloudAdmin(false);
        setAuthChecking(false);
        return;
      }
      setAuthChecking(true);
      try {
        const adminStatus = await checkUserIsAdmin(user);
        setIsCloudAdmin(adminStatus);
      } catch (err) {
        setIsCloudAdmin(false);
        if (isQuotaExceededError(err)) {
          setNotice('Kuota harian Firestore tercapai. Kuota akan pulih keesokan harinya.');
        }
      } finally {
        setAuthChecking(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    const unsubscribePortal = subscribePortalData({
      onRemoteState: ({ identity, categories, apps, isSeeded }) => {
        setIsRemoteSeeded(isSeeded);
        if (!isSeeded || hasPendingLocalChangesRef.current) return;
        setPortalState((prev) => ({
          identity: identity ?? prev.identity,
          categories: categories && categories.length > 0 ? categories : prev.categories,
          apps: apps ?? prev.apps,
        }));
      },
      onError: (err) => {
        if (isQuotaExceededError(err)) {
          setNotice('Kuota harian Firestore tercapai. Data akan otomatis pulih keesokan harinya.');
          return;
        }
        setFatalError(err);
      },
    });

    return () => unsubscribePortal();
  }, []);

  useEffect(() => {
    if (!isCloudAdmin || !authUser) {
      return;
    }
    if (hasPendingLocalChangesRef.current) {
      hasPendingLocalChangesRef.current = false;
      void replacePortalInFirestore(authUser.uid, portalStateRef.current)
        .then(() => {
          setNotice('Perubahan lokal berhasil disinkronkan ke Cloud Firestore.');
        })
        .catch((err) => {
          hasPendingLocalChangesRef.current = true;
          if (isQuotaExceededError(err)) {
            setNotice('Kuota harian Firestore tercapai. Silakan coba kembali besok.');
          } else {
            setFatalError(err instanceof Error ? err : new Error(String(err)));
          }
        });
      return;
    }
    if (!isRemoteSeeded && !seededAttemptRef.current) {
      seededAttemptRef.current = true;
      void seedPortalIfEmpty(authUser.uid, portalStateRef.current).catch((err) => {
        seededAttemptRef.current = false;
        if (isQuotaExceededError(err)) {
          setNotice('Kuota harian Firestore tercapai. Silakan coba kembali besok.');
        } else {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      });
    }
  }, [isCloudAdmin, authUser, isRemoteSeeded]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    for (const cat of portalState.categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [portalState.categories]);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    portalState.categories.forEach((cat, idx) => {
      map.set(cat.id, CATEGORY_TOP_BAR_COLORS[idx % CATEGORY_TOP_BAR_COLORS.length]);
    });
    return map;
  }, [portalState.categories]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of portalState.categories) {
      counts[cat.id] = 0;
    }
    for (const app of portalState.apps) {
      counts[app.categoryId] = (counts[app.categoryId] ?? 0) + 1;
    }
    return counts;
  }, [portalState.categories, portalState.apps]);

  const activeCategoryName = useMemo(() => {
    if (selectedCategoryId === 'all') return 'Semua Aplikasi';
    return categoryMap.get(selectedCategoryId)?.name ?? 'Semua Aplikasi';
  }, [selectedCategoryId, categoryMap]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = portalState.apps.filter((app) => {
      if (selectedCategoryId !== 'all' && app.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      const catName = categoryMap.get(app.categoryId)?.name.toLowerCase() ?? '';
      return (
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.url.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });

    const sorted = [...list];
    if (sortOrder === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    } else if (sortOrder === 'category') {
      sorted.sort((a, b) => {
        const catA = categoryMap.get(a.categoryId)?.name ?? '';
        const catB = categoryMap.get(b.categoryId)?.name ?? '';
        const cmp = catA.localeCompare(catB, 'id');
        return cmp !== 0 ? cmp : a.name.localeCompare(b.name, 'id');
      });
    } else {
      sorted.sort((a, b) => b.createdAt - a.createdAt);
    }
    return sorted;
  }, [portalState.apps, selectedCategoryId, searchQuery, sortOrder, categoryMap]);

  const handleFirestoreWriteError = (err: unknown) => {
    if (isQuotaExceededError(err)) {
      setNotice('Kuota harian Firestore telah tercapai. Kuota akan pulih keesokan harinya.');
      return;
    }
    hasPendingLocalChangesRef.current = true;
    setNotice('Perubahan disimpan lokal. Sinkronisasi cloud tertunda.');
    console.error(err);
  };

  const handleLoginSuccess = () => {
    setIsAdmin(true);
    setNotice(
      isCloudAdmin
        ? 'Mode Admin aktif (tersinkron ke Cloud Firestore).'
        : 'Mode Admin aktif. Anda dapat mengelola aplikasi & kategori.',
    );
  };

  const handleLogoutAdmin = () => {
    setIsAdmin(false);
    setIsEditingHeroIdentity(false);
    setIsAppModalOpen(false);
    setIsCategoryModalOpen(false);
    setIsBackupModalOpen(false);
    setDeletingApp(null);
    setNotice('Kembali ke Mode Pengguna.');
  };

  const handlePinChanged = (nextPin: string) => {
    saveAdminPin(nextPin);
    setAdminPin(nextPin);
    setNotice('Sandi Admin berhasil diperbarui.');
  };

  const handleUpdateIdentity = async (nextIdentity: SchoolIdentity) => {
    if (!isAdmin) return;
    setPortalState((prev) => ({
      ...prev,
      identity: nextIdentity,
    }));
    if (isCloudAdmin && authUser) {
      try {
        await saveIdentityToFirestore(authUser.uid, nextIdentity);
        setNotice('Identitas sekolah diperbarui di Cloud Firestore.');
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      setNotice('Identitas sekolah diperbarui.');
    }
  };

  const startHeroIdentityEdit = () => {
    if (!isAdmin) return;
    setHeroTitleDraft(portalState.identity.portalTitle);
    setHeroSchoolDraft(portalState.identity.schoolName);
    setHeroYearDraft(portalState.identity.academicYear);
    setIsEditingHeroIdentity(true);
  };

  const saveHeroIdentityEdit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleUpdateIdentity({
      portalTitle: heroTitleDraft.trim() || portalState.identity.portalTitle,
      schoolName: heroSchoolDraft.trim() || portalState.identity.schoolName,
      academicYear: heroYearDraft.trim() || portalState.identity.academicYear,
    });
    setIsEditingHeroIdentity(false);
  };

  const handleOpenAddModal = () => {
    if (!isAdmin) {
      setAdminAuthModal('login');
      return;
    }
    setEditingApp(null);
    setIsAppModalOpen(true);
  };

  const handleOpenEditModal = (app: PortalApp) => {
    if (!isAdmin) return;
    setEditingApp(app);
    setIsAppModalOpen(true);
  };

  const handleSubmitAppForm = async (values: AppFormValues) => {
    if (!isAdmin) return;
    const now = Date.now();
    let nextCategories = portalState.categories;
    let targetCategoryId = nextCategories.some((c) => c.id === values.categoryId)
      ? values.categoryId
      : (nextCategories[0]?.id ?? 'cat-administrasi');
    let newCategoryPayload: { item: CategoryItem; order: number } | undefined;

    if (values.newCategoryName) {
      const existing = portalState.categories.find(
        (c) => c.name.toLowerCase() === values.newCategoryName!.toLowerCase(),
      );
      if (existing) {
        targetCategoryId = existing.id;
      } else {
        const createdCategory: CategoryItem = {
          id: generateId('cat'),
          name: values.newCategoryName,
          icon: values.newCategoryIcon ?? 'folder',
          isDefault: false,
        };
        newCategoryPayload = {
          item: createdCategory,
          order: portalState.categories.length,
        };
        nextCategories = [...portalState.categories, createdCategory];
        targetCategoryId = createdCategory.id;
      }
    }

    if (editingApp) {
      const updatedApp: PortalApp = {
        ...editingApp,
        name: values.name,
        url: values.url,
        categoryId: targetCategoryId,
        description: values.description,
        thumbnail: values.thumbnail,
        updatedAt: now,
      };
      setPortalState((prev) => ({
        ...prev,
        categories: nextCategories,
        apps: prev.apps.map((item) => (item.id === editingApp.id ? updatedApp : item)),
      }));
      if (isCloudAdmin && authUser) {
        try {
          await updateAppInFirestore(authUser.uid, updatedApp, newCategoryPayload);
          setNotice(`Aplikasi "${values.name}" diperbarui.`);
        } catch (err) {
          handleFirestoreWriteError(err);
        }
      } else {
        hasPendingLocalChangesRef.current = true;
        setNotice(`Aplikasi "${values.name}" diperbarui.`);
      }
    } else {
      const newApp: PortalApp = {
        id: generateId('app'),
        name: values.name,
        url: values.url,
        categoryId: targetCategoryId,
        description: values.description,
        thumbnail: values.thumbnail,
        createdAt: now,
        updatedAt: now,
      };
      setPortalState((prev) => ({
        ...prev,
        categories: nextCategories,
        apps: [newApp, ...prev.apps],
      }));
      const targetCatName =
        nextCategories.find((c) => c.id === targetCategoryId)?.name ?? 'portal';
      if (isCloudAdmin && authUser) {
        try {
          await createAppInFirestore(authUser.uid, newApp, newCategoryPayload);
          setNotice(`Aplikasi "${values.name}" ditambahkan ke ${targetCatName}.`);
        } catch (err) {
          handleFirestoreWriteError(err);
        }
      } else {
        hasPendingLocalChangesRef.current = true;
        setNotice(`Aplikasi "${values.name}" ditambahkan ke ${targetCatName}.`);
      }
    }

    setSearchQuery('');
    if (selectedCategoryId !== 'all' && selectedCategoryId !== targetCategoryId) {
      setSelectedCategoryId(targetCategoryId);
    }

    setIsAppModalOpen(false);
    setEditingApp(null);
  };

  const handleConfirmDeleteApp = async (appId: string) => {
    if (!isAdmin) return;
    const target = portalState.apps.find((a) => a.id === appId);
    setPortalState((prev) => ({
      ...prev,
      apps: prev.apps.filter((a) => a.id !== appId),
    }));
    setDeletingApp(null);
    if (isCloudAdmin && authUser) {
      try {
        await deleteAppInFirestore(appId);
        if (target) {
          setNotice(`Aplikasi "${target.name}" dihapus.`);
        }
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      if (target) {
        setNotice(`Aplikasi "${target.name}" dihapus.`);
      }
    }
  };

  const handleAddCategory = async (name: string, icon: CategoryIconKey) => {
    if (!isAdmin) return;
    const newCat: CategoryItem = {
      id: generateId('cat'),
      name,
      icon,
      isDefault: false,
    };
    const nextOrder = portalState.categories.length;
    setPortalState((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
    if (isCloudAdmin && authUser) {
      try {
        await createCategoryInFirestore(authUser.uid, newCat, nextOrder);
        setNotice(`Kategori "${name}" ditambahkan.`);
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      setNotice(`Kategori "${name}" ditambahkan.`);
    }
  };

  const handleRenameCategory = async (categoryId: string, nextName: string) => {
    if (!isAdmin) return;
    setPortalState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === categoryId ? { ...cat, name: nextName } : cat,
      ),
    }));
    if (isCloudAdmin && authUser) {
      try {
        await renameCategoryInFirestore(categoryId, nextName);
        setNotice(`Nama kategori diperbarui menjadi "${nextName}".`);
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      setNotice(`Nama kategori diperbarui menjadi "${nextName}".`);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!isAdmin) return;
    const remaining = portalState.categories.filter((c) => c.id !== categoryId);
    if (remaining.length === 0) return;
    const fallbackCategoryId = remaining[0].id;
    const deletedName = categoryMap.get(categoryId)?.name;
    const affectedAppIds = portalState.apps
      .filter((app) => app.categoryId === categoryId)
      .map((app) => app.id);

    setPortalState((prev) => ({
      ...prev,
      categories: remaining,
      apps: prev.apps.map((app) =>
        app.categoryId === categoryId
          ? { ...app, categoryId: fallbackCategoryId }
          : app,
      ),
    }));

    if (selectedCategoryId === categoryId) {
      setSelectedCategoryId('all');
    }

    if (isCloudAdmin && authUser) {
      try {
        await deleteCategoryAndReassignAppsInFirestore(
          categoryId,
          fallbackCategoryId,
          affectedAppIds,
        );
        if (deletedName) {
          setNotice(`Kategori "${deletedName}" dihapus.`);
        }
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      if (deletedName) {
        setNotice(`Kategori "${deletedName}" dihapus.`);
      }
    }
  };

  const handleImportState = async (nextState: PortalState) => {
    if (!isAdmin) return;
    setPortalState(nextState);
    setSelectedCategoryId('all');
    setSearchQuery('');
    if (isCloudAdmin && authUser) {
      try {
        await replacePortalInFirestore(authUser.uid, nextState);
        setNotice('Data portal berhasil diimpor dan disinkronkan ke Cloud Firestore.');
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      setNotice('Data portal berhasil diimpor dari JSON.');
    }
  };

  const handleResetToDefault = async () => {
    if (!isAdmin) return;
    const initial = createInitialPortalState();
    setPortalState(initial);
    setSelectedCategoryId('all');
    setSearchQuery('');
    if (isCloudAdmin && authUser) {
      try {
        await replacePortalInFirestore(authUser.uid, initial);
        setNotice('Portal dikembalikan ke data awal kurikulum.');
      } catch (err) {
        handleFirestoreWriteError(err);
      }
    } else {
      hasPendingLocalChangesRef.current = true;
      setNotice('Portal dikembalikan ke data awal kurikulum.');
    }
  };

  if (fatalError) {
    throw fatalError;
  }

  const activeBottomTab: BottomNavActiveTab = isAppModalOpen
    ? 'add'
    : isCategoryModalOpen || isCategoryPickerOpen
      ? 'categories'
      : isBackupModalOpen
        ? 'backup'
        : adminAuthModal === 'login'
          ? 'admin'
          : isMobileSidebarOpen
            ? 'menu'
            : 'home';

  const handleBottomNavHome = () => {
    setSelectedCategoryId('all');
    setSearchQuery('');
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBottomNavSearch = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 150);
  };

  const handleBottomNavCategories = () => {
    if (isAdmin) {
      setIsCategoryModalOpen(true);
    } else {
      setIsCategoryPickerOpen(true);
    }
  };

  const handleBottomNavMenu = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setIsSidebarCollapsed((prev) => !prev);
    } else {
      setIsMobileSidebarOpen(true);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        isAdmin={isAdmin}
        adminEmail={isCloudAdmin ? authUser?.email : null}
        identity={portalState.identity}
        onUpdateIdentity={handleUpdateIdentity}
        categories={portalState.categories}
        categoryCounts={categoryCounts}
        totalAppsCount={portalState.apps.length}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
        onOpenBackupModal={() => setIsBackupModalOpen(true)}
        onOpenAdminLogin={() => setAdminAuthModal('login')}
        onOpenChangePin={() => setAdminAuthModal('change-pin')}
        onLogoutAdmin={handleLogoutAdmin}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
      />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div
          ref={scrollContainerRef}
          className="flex flex-1 flex-col overflow-y-auto overscroll-contain"
        >
          <Header
            isAdmin={isAdmin}
            activeCategoryName={activeCategoryName}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            isSidebarCollapsed={isSidebarCollapsed}
            onToggleDesktopSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
            onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
            onOpenAddModal={handleOpenAddModal}
            onOpenAdminLogin={() => setAdminAuthModal('login')}
            onLogoutAdmin={handleLogoutAdmin}
          />

        <main className="flex-1 pb-8">
          {/* Curved Emerald Hero Banner matching DoKu Launcher aesthetic */}
          <div className="relative bg-gradient-to-b from-emerald-700 via-emerald-700 to-emerald-800 px-4 pt-6 pb-20 sm:px-6 dark:from-emerald-950 dark:via-emerald-900/90 dark:to-slate-950">
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-t-[2rem] bg-slate-50 dark:bg-slate-950"
              aria-hidden="true"
            />
          </div>

          {/* Centered Overlapping White Hero Identity Card */}
          <div className="relative z-10 mx-auto -mt-24 max-w-4xl px-4 sm:px-6">
            <section className="relative rounded-2xl border border-slate-200/80 bg-white px-6 py-6 text-center shadow-md dark:border-slate-800 dark:bg-slate-900">
              {isAdmin && !isEditingHeroIdentity && (
                <button
                  type="button"
                  onClick={startHeroIdentityEdit}
                  title="Edit identitas portal & sekolah"
                  aria-label="Edit identitas portal & sekolah"
                  className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <div className="flex flex-col items-center">
                <PortalEmblem className="h-16 w-16 rounded-2xl shadow-sm" />

                {isAdmin && isEditingHeroIdentity ? (
                  <form
                    onSubmit={saveHeroIdentityEdit}
                    className="mt-4 w-full max-w-md space-y-2.5 text-left"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="hero-portal-title"
                          className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Nama Portal
                        </label>
                        <input
                          id="hero-portal-title"
                          type="text"
                          value={heroTitleDraft}
                          onChange={(e) => setHeroTitleDraft(e.target.value)}
                          maxLength={40}
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          autoFocus
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="hero-academic-year"
                          className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Tahun Ajaran
                        </label>
                        <input
                          id="hero-academic-year"
                          type="text"
                          value={heroYearDraft}
                          onChange={(e) => setHeroYearDraft(e.target.value)}
                          maxLength={50}
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="hero-school-name"
                        className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                      >
                        Nama Sekolah
                      </label>
                      <input
                        id="hero-school-name"
                        type="text"
                        value={heroSchoolDraft}
                        onChange={(e) => setHeroSchoolDraft(e.target.value)}
                        maxLength={80}
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingHeroIdentity(false)}
                        className="h-8 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Simpan
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-emerald-700 sm:text-[26px] dark:text-emerald-400">
                      {portalState.identity.portalTitle}
                    </h1>
                    <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                      {portalState.identity.schoolName} · TA {portalState.identity.academicYear}
                    </p>
                    {isAdmin && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mode Admin Aktif — Pengelolaan Diizinkan</span>
                      </p>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>

          {/* Centered Filter Strip & Launcher Grid Container */}
          <div className="mx-auto mt-6 max-w-5xl px-4 sm:px-6">
            {/* Category Filter Tabs, View Switch, & Sort */}
            <section
              aria-label="Filter kategori dan tampilan"
              className="flex flex-col justify-between gap-3 md:flex-row md:items-center"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`relative h-8 shrink-0 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategoryId === 'all'
                      ? 'text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {selectedCategoryId === 'all' && (
                    <motion.span
                      layoutId="quick-category-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-emerald-600 shadow-xs dark:bg-emerald-500"
                    />
                  )}
                  <span className="relative z-10">Semua ({portalState.apps.length})</span>
                </button>

                {portalState.categories.map((cat) => {
                  const isActive = selectedCategoryId === cat.id;
                  const count = categoryCounts[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`relative h-8 shrink-0 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="quick-category-active"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-emerald-600 shadow-xs dark:bg-emerald-500"
                        />
                      )}
                      <span className="relative z-10">
                        {cat.name} ({count})
                      </span>
                    </button>
                  );
                })}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(true)}
                    title="Kelola atau tambah kategori"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-dashed border-slate-300 px-2.5 text-xs font-medium whitespace-nowrap text-slate-500 transition-colors hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                  >
                    <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kategori</span>
                  </button>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 md:justify-end">
                {/* Launcher vs Detail View Switcher */}
                <div
                  role="group"
                  aria-label="Mode tampilan kartu"
                  className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => setDisplayMode('launcher')}
                    title="Tampilan Ikon Ringkas"
                    className={`relative inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      displayMode === 'launcher'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {displayMode === 'launcher' && (
                      <motion.span
                        layoutId="view-mode-active"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-emerald-50 dark:bg-emerald-950/70"
                      />
                    )}
                    <LayoutGrid className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">Ringkas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode('detail')}
                    title="Tampilan Kartu Detail"
                    className={`relative inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      displayMode === 'detail'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {displayMode === 'detail' && (
                      <motion.span
                        layoutId="view-mode-active"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-emerald-50 dark:bg-emerald-950/70"
                      />
                    )}
                    <List className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">Detail</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown
                    className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Urutkan aplikasi"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="newest">Terbaru</option>
                    <option value="name-asc">Nama A–Z</option>
                    <option value="category">Kategori</option>
                  </select>
                </div>
              </div>
            </section>

            {/* App Launcher Grid / Detailed Cards Grid */}
            {filteredApps.length > 0 ? (
              <section
                aria-label="Daftar aplikasi kurikulum"
                className={
                  displayMode === 'launcher'
                    ? 'mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4'
                    : 'mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
                }
              >
                {filteredApps.map((app) => (
                  <AppCard
                    key={app.id}
                    app={app}
                    categoryName={categoryMap.get(app.categoryId)?.name ?? 'Umum'}
                    accentColorClass={
                      categoryColorMap.get(app.categoryId) ?? 'bg-emerald-500'
                    }
                    displayMode={displayMode}
                    isAdmin={isAdmin}
                    onEdit={handleOpenEditModal}
                    onRequestDelete={setDeletingApp}
                  />
                ))}
              </section>
            ) : (
              <section className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <SearchX className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {searchQuery
                    ? 'Aplikasi tidak ditemukan'
                    : 'Belum ada aplikasi pada kategori ini'}
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                  {searchQuery
                    ? `Tidak ada aplikasi yang cocok dengan kata kunci "${searchQuery}".`
                    : isAdmin
                      ? 'Tambahkan tautan aplikasi kurikulum baru agar mudah diakses oleh staf tata usaha dan guru.'
                      : 'Belum ada tautan aplikasi yang tersedia pada kategori ini.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {(searchQuery || selectedCategoryId !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategoryId('all');
                      }}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Tampilkan Semua
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Tambah Aplikasi</span>
                    </button>
                  )}
                </div>
              </section>
            )}
          </div>
        </main>

        {/* Quiet Centered Footer */}
        <footer className="mx-auto w-full max-w-5xl px-4 pt-2 pb-28 text-center text-xs sm:px-6">
          <div className="border-t border-slate-200/80 pt-5 dark:border-slate-800/80">
            <p className="font-medium text-slate-600 dark:text-slate-300">
              {portalState.identity.portalTitle} · {portalState.identity.schoolName}
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              © 2026 · Dikembangkan oleh Ahmad Heru Wahyu Wibowo
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-slate-500 dark:text-slate-400">
              {isAdmin ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(true)}
                    className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Kelola Kategori
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBackupModalOpen(true)}
                    className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Export / Import JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminAuthModal('change-pin')}
                    className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Ubah Sandi Admin
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAdminAuthModal('login')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                >
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Masuk sebagai Admin Kurikulum</span>
                </button>
              )}
            </div>
          </div>
        </footer>
        </div>

        {/* Floating Translucent Android Pill Bottom Navigation */}
        <BottomNav
          isAdmin={isAdmin}
          activeTab={activeBottomTab}
          onHome={handleBottomNavHome}
          onCategories={handleBottomNavCategories}
          onSearch={handleBottomNavSearch}
          onAddApp={handleOpenAddModal}
          onBackup={() => setIsBackupModalOpen(true)}
          onAdminLogin={() => setAdminAuthModal('login')}
          onMenu={handleBottomNavMenu}
        />
      </div>

      {/* Transient Feedback Toast */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium whitespace-nowrap text-white shadow-lg sm:text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* User Category Picker Bottom Sheet */}
      <CategoryPickerModal
        isOpen={isCategoryPickerOpen}
        categories={portalState.categories}
        categoryCounts={categoryCounts}
        totalAppsCount={portalState.apps.length}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        onClose={() => setIsCategoryPickerOpen(false)}
      />

      {/* Admin Auth / Sandi Modal */}
      <AdminAuthModal
        isOpen={adminAuthModal !== null}
        mode={adminAuthModal ?? 'login'}
        currentPin={adminPin}
        currentUser={authUser}
        isCloudAdmin={isCloudAdmin}
        authChecking={authChecking}
        onClose={() => setAdminAuthModal(null)}
        onLoginSuccess={handleLoginSuccess}
        onPinChanged={handlePinChanged}
      />

      {/* Admin-Only Management Modals */}
      {isAdmin && (
        <>
          <AppFormModal
            isOpen={isAppModalOpen}
            editingApp={editingApp}
            categories={portalState.categories}
            defaultCategoryId={selectedCategoryId}
            onClose={() => {
              setIsAppModalOpen(false);
              setEditingApp(null);
            }}
            onSubmit={handleSubmitAppForm}
          />

          <DeleteConfirmModal
            app={deletingApp}
            onCancel={() => setDeletingApp(null)}
            onConfirm={handleConfirmDeleteApp}
          />

          <CategoryManagerModal
            isOpen={isCategoryModalOpen}
            categories={portalState.categories}
            categoryCounts={categoryCounts}
            onClose={() => setIsCategoryModalOpen(false)}
            onAddCategory={handleAddCategory}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
          />

          <BackupModal
            isOpen={isBackupModalOpen}
            portalState={portalState}
            onClose={() => setIsBackupModalOpen(false)}
            onImportState={handleImportState}
            onResetToDefault={handleResetToDefault}
          />
        </>
      )}
      </div>
    </MotionConfig>
  );
}
