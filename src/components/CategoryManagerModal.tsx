import { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CATEGORY_ICON_OPTIONS } from '../data/defaultPortalData';
import { CategoryIconKey, CategoryItem } from '../types/portal';
import { CategoryIcon } from './CategoryIcon';

interface CategoryManagerModalProps {
  isOpen: boolean;
  categories: CategoryItem[];
  categoryCounts: Record<string, number>;
  onClose: () => void;
  onAddCategory: (name: string, icon: CategoryIconKey) => void;
  onRenameCategory: (categoryId: string, nextName: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

export function CategoryManagerModal({
  isOpen,
  categories,
  categoryCounts,
  onClose,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<CategoryIconKey>('folder');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setEditingId(null);
    setNewName('');
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setErrorMsg('Nama kategori tidak boleh kosong.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg('Kategori dengan nama tersebut sudah ada.');
      return;
    }
    setErrorMsg(null);
    onAddCategory(trimmed, newIcon);
    setNewName('');
    setNewIcon('folder');
  };

  const startRename = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setDraftName(cat.name);
    setErrorMsg(null);
  };

  const confirmRename = (catId: string) => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      setErrorMsg('Nama kategori tidak boleh kosong.');
      return;
    }
    if (
      categories.some(
        (c) => c.id !== catId && c.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setErrorMsg('Nama kategori tersebut sudah digunakan.');
      return;
    }
    onRenameCategory(catId, trimmed);
    setEditingId(null);
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="cat-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Kelola Kategori Menu Sidebar
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Tambah, ubah nama, atau hapus kategori. Aplikasi pada kategori terhapus akan dipindahkan otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal kategori"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {/* Add New Category Form */}
          <form onSubmit={handleCreate} className="mb-5 space-y-2.5">
            <label
              htmlFor="new-cat-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tambah Kategori Baru
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="new-cat-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama kategori baru..."
                maxLength={40}
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <select
                aria-label="Pilih ikon kategori"
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value as CategoryIconKey)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {CATEGORY_ICON_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah</span>
              </button>
            </div>
          </form>

          {/* Category List */}
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {categories.map((cat) => {
              const count = categoryCounts[cat.id] ?? 0;
              const isEditing = editingId === cat.id;
              const canDelete = categories.length > 1;

              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                    </div>

                    {isEditing ? (
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            confirmRename(cat.id);
                          }
                        }}
                        maxLength={40}
                        autoFocus
                        className="h-8 w-full rounded-md border border-indigo-400 bg-white px-2.5 text-sm text-slate-900 focus:outline-none dark:border-indigo-500 dark:bg-slate-950 dark:text-slate-100"
                      />
                    ) : (
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {cat.name}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                          {count} aplikasi {cat.isDefault ? '· Bawaan' : '· Custom'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => confirmRename(cat.id)}
                          aria-label="Simpan nama kategori"
                          className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Batal ubah nama"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startRename(cat)}
                          aria-label={`Ubah nama ${cat.name}`}
                          title="Ubah nama kategori"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        {!cat.isDefault && canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteCategory(cat.id)}
                            aria-label={`Hapus kategori ${cat.name}`}
                            title="Hapus kategori custom"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
