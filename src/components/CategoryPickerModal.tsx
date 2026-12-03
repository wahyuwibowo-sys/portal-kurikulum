import { useEffect } from 'react';
import { Check, LayoutGrid, X } from 'lucide-react';
import { CategoryItem } from '../types/portal';
import { CategoryIcon } from './CategoryIcon';

interface CategoryPickerModalProps {
  isOpen: boolean;
  categories: CategoryItem[];
  categoryCounts: Record<string, number>;
  totalAppsCount: number;
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  onClose: () => void;
}

export function CategoryPickerModal({
  isOpen,
  categories,
  categoryCounts,
  totalAppsCount,
  selectedCategoryId,
  onSelectCategory,
  onClose,
}: CategoryPickerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChoose = (categoryId: string) => {
    onSelectCategory(categoryId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" aria-hidden="true" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="user-category-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Pilih Kategori Aplikasi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Saring daftar aplikasi sesuai bidang kebutuhan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar kategori"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => handleChoose('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                  selectedCategoryId === 'all'
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-3">
                  <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Semua Aplikasi</span>
                </span>
                <span className="flex items-center gap-2 font-mono-tabular text-xs">
                  <span>{totalAppsCount}</span>
                  {selectedCategoryId === 'all' && <Check className="h-4 w-4" />}
                </span>
              </button>
            </li>

            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleChoose(cat.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CategoryIcon icon={cat.icon} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 font-mono-tabular text-xs">
                      <span>{count}</span>
                      {isSelected && <Check className="h-4 w-4" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
