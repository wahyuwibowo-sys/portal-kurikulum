import { useEffect, useState } from 'react';
import { Check, ImagePlus, Link2, Palette, Plus, Upload, X } from 'lucide-react';
import {
  LEGACY_THUMBNAIL_UPGRADE_MAP,
  PHOTO_PRESETS,
  VECTOR_PRESETS,
} from '../data/defaultPortalData';
import { CategoryIconKey, CategoryItem, PortalApp } from '../types/portal';
import { fileToCompressedBase64, isValidHttpUrl } from '../utils/storage';
import { AppThumbnail } from './AppThumbnail';

export interface AppFormValues {
  name: string;
  url: string;
  categoryId: string;
  newCategoryName?: string;
  newCategoryIcon?: CategoryIconKey;
  description: string;
  thumbnail: string;
}

interface AppFormModalProps {
  isOpen: boolean;
  editingApp: PortalApp | null;
  categories: CategoryItem[];
  defaultCategoryId: string;
  onClose: () => void;
  onSubmit: (values: AppFormValues) => void;
}

type ThumbnailTab = 'preset' | 'upload' | 'url';

export function AppFormModal({
  isOpen,
  editingApp,
  categories,
  defaultCategoryId,
  onClose,
  onSubmit,
}: AppFormModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState(PHOTO_PRESETS[0].value);
  const [thumbnailTab, setThumbnailTab] = useState<ThumbnailTab>('preset');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setIsCreatingCategory(false);
    setNewCategoryName('');

    if (editingApp) {
      setName(editingApp.name);
      setUrl(editingApp.url);
      const validEditingCat = categories.some((c) => c.id === editingApp.categoryId)
        ? editingApp.categoryId
        : (categories[0]?.id ?? '');
      setCategoryId(validEditingCat);
      setDescription(editingApp.description);
      const normalizedThumb =
        LEGACY_THUMBNAIL_UPGRADE_MAP[editingApp.thumbnail] ?? editingApp.thumbnail;
      setThumbnail(normalizedThumb);

      const isPreset =
        PHOTO_PRESETS.some((p) => p.value === normalizedThumb) ||
        VECTOR_PRESETS.some((p) => p.value === normalizedThumb);

      if (isPreset) {
        setThumbnailTab('preset');
        setImageUrlInput('');
      } else if (normalizedThumb.startsWith('data:')) {
        setThumbnailTab('upload');
        setImageUrlInput('');
      } else {
        setThumbnailTab('url');
        setImageUrlInput(normalizedThumb);
      }
    } else {
      setName('');
      setUrl('https://');
      const initialCat =
        defaultCategoryId !== 'all' &&
        categories.some((c) => c.id === defaultCategoryId)
          ? defaultCategoryId
          : (categories[0]?.id ?? '');
      setCategoryId(initialCat);
      setDescription('');
      setThumbnail(PHOTO_PRESETS[0].value);
      setThumbnailTab('preset');
      setImageUrlInput('');
    }
    // Intentionally reset only when modal opens or editing target changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingApp]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const normalizeHttpUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (!/\s/.test(trimmed) && !trimmed.includes('://')) {
      return `https://${trimmed}`;
    }
    return trimmed;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Pilih berkas gambar (PNG, JPG, WebP, atau SVG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setUploadLoading(true);
    setErrorMessage(null);
    try {
      const base64 = await fileToCompressedBase64(file);
      if (base64.length > 180000) {
        setErrorMessage('Ukuran gambar setelah kompresi masih terlalu besar untuk kuota gratis Firebase. Pilih gambar lebih ringkas atau gunakan tautan URL gambar.');
        return;
      }
      setThumbnail(base64);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memproses gambar.',
      );
    } finally {
      setUploadLoading(false);
    }
  };

  const handleApplyImageUrl = (val: string) => {
    setImageUrlInput(val);
    const normalized = normalizeHttpUrl(val);
    if (isValidHttpUrl(normalized)) {
      setThumbnail(normalized);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const rawUrl = url.trim();
    const normalizedUrl =
      rawUrl === 'https://' || rawUrl === 'http://'
        ? ''
        : normalizeHttpUrl(rawUrl);

    if (!trimmedName) {
      setErrorMessage('Nama aplikasi wajib diisi.');
      return;
    }

    if (!isValidHttpUrl(normalizedUrl)) {
      setErrorMessage(
        'URL aplikasi tidak valid. Contoh: https://drive.google.com/...',
      );
      return;
    }

    if (isCreatingCategory && !newCategoryName.trim()) {
      setErrorMessage('Masukkan nama kategori baru atau pilih kategori yang tersedia.');
      return;
    }

    let finalThumbnail = thumbnail || 'vector:indigo-p5';
    if (thumbnailTab === 'url' && imageUrlInput.trim()) {
      const normalizedImageUrl = normalizeHttpUrl(imageUrlInput);
      if (!isValidHttpUrl(normalizedImageUrl)) {
        setErrorMessage('URL gambar harus berupa tautan http:// atau https:// yang valid.');
        return;
      }
      finalThumbnail = normalizedImageUrl;
    }

    const safeCategoryId = categories.some((c) => c.id === categoryId)
      ? categoryId
      : (categories[0]?.id ?? '');

    onSubmit({
      name: trimmedName,
      url: normalizedUrl,
      categoryId: safeCategoryId,
      newCategoryName: isCreatingCategory ? newCategoryName.trim() : undefined,
      newCategoryIcon: 'folder',
      description: description.trim(),
      thumbnail: finalThumbnail,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="app-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {editingApp ? 'Edit Aplikasi Kurikulum' : 'Tambah Aplikasi Baru'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Perubahan tersimpan otomatis dan disinkronkan ke Cloud Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form noValidate onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5">
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-4">
            {/* Nama & URL */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="app-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nama Aplikasi <span className="text-rose-500">*</span>
                </label>
                <input
                  id="app-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: E-Rapor Kurikulum"
                  maxLength={80}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="app-url"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  URL / Link Aplikasi <span className="text-rose-500">*</span>
                </label>
                <input
                  id="app-url"
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://contoh.sekolah.sch.id"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Category Selector + Quick New Category */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="app-category"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Kategori / Menu Sidebar
                </label>
                <button
                  type="button"
                  onClick={() => setIsCreatingCategory((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {isCreatingCategory ? 'Pilih Kategori Tersedia' : 'Buat Kategori Baru'}
                </button>
              </div>

              {isCreatingCategory ? (
                <input
                  id="app-new-category"
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nama kategori baru (mis. Asesmen Nasional)"
                  maxLength={40}
                  className="h-10 w-full rounded-lg border border-indigo-300 bg-indigo-50/40 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-slate-100"
                />
              ) : (
                <select
                  id="app-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="app-desc"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Deskripsi Singkat
              </label>
              <textarea
                id="app-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan fungsi utama aplikasi untuk staf tata usaha atau guru..."
                maxLength={220}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {/* Thumbnail Picker */}
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Gambar / Thumbnail Aplikasi
                </span>

                <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setThumbnailTab('preset')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      thumbnailTab === 'preset'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    Ilustrasi Bawaan
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbnailTab('upload')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      thumbnailTab === 'upload'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload Gambar
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbnailTab('url')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      thumbnailTab === 'url'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    URL Gambar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                {/* Preview */}
                <div className="sm:col-span-5 space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Pratinjau Ikon Menu (Ringkas)
                    </p>
                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
                        <AppThumbnail
                          src={thumbnail}
                          alt="Pratinjau ikon menu"
                          title={name.trim() || 'Pratinjau Aplikasi'}
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {name.trim() || 'Nama Aplikasi'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Tampilan Ikon Menu
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Pratinjau Kartu Detail (4:3)
                    </p>
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                      <AppThumbnail
                        src={thumbnail}
                        alt="Pratinjau thumbnail aplikasi"
                        title={name.trim() || 'Pratinjau Aplikasi'}
                      />
                    </div>
                  </div>
                </div>

                {/* Picker Controls */}
                <div className="sm:col-span-7">
                  {thumbnailTab === 'preset' && (
                    <div className="space-y-3">
                      <div>
                        <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Ikon Aplikasi Modern
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {PHOTO_PRESETS.map((preset) => {
                            const selected = thumbnail === preset.value;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setThumbnail(preset.value)}
                                title={preset.label}
                                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${
                                  selected
                                    ? 'border-indigo-600 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                                    : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                                }`}
                              >
                                <img
                                  src={preset.value}
                                  alt={preset.label}
                                  className="h-full w-full object-cover"
                                />
                                {selected && (
                                  <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Ikon Vektor Geometris
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {VECTOR_PRESETS.map((preset) => {
                            const selected = thumbnail === preset.value;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setThumbnail(preset.value)}
                                title={preset.label}
                                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${
                                  selected
                                    ? 'border-indigo-600 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                                    : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                                }`}
                              >
                                <AppThumbnail
                                  src={preset.value}
                                  alt={preset.label}
                                  title={preset.label.replace('Ilustrasi ', '')}
                                  compact
                                />
                                {selected && (
                                  <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {thumbnailTab === 'upload' && (
                    <div className="flex h-full flex-col justify-center">
                      <label
                        htmlFor="thumbnail-file-upload"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-950 dark:hover:border-indigo-500"
                      >
                        <ImagePlus
                          className="h-7 w-7 text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                        <span className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {uploadLoading
                            ? 'Mengompresi gambar...'
                            : 'Pilih file gambar dari perangkat'}
                        </span>
                        <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          PNG, JPG, WebP, atau SVG · otomatis diubah ke Base64
                        </span>
                        <input
                          id="thumbnail-file-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  )}

                  {thumbnailTab === 'url' && (
                    <div className="space-y-2">
                      <label
                        htmlFor="thumbnail-url-input"
                        className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                      >
                        Tautan Gambar Langsung (https://)
                      </label>
                      <input
                        id="thumbnail-url-input"
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => handleApplyImageUrl(e.target.value)}
                        placeholder="https://sekolah.sch.id/assets/banner.jpg"
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Jika gambar gagal dimuat, kartu otomatis menampilkan ilustrasi cadangan yang rapi.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploadLoading}
              className="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {editingApp ? 'Simpan Perubahan' : 'Tambahkan Aplikasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
