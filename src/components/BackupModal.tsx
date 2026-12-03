import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  RotateCcw,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { PortalState } from '../types/portal';
import {
  encodePortalShareUrl,
  exportPortalJson,
  parseImportedPortalJson,
} from '../utils/storage';

interface BackupModalProps {
  isOpen: boolean;
  portalState: PortalState;
  onClose: () => void;
  onImportState: (nextState: PortalState) => void;
  onResetToDefault: () => void;
}

export function BackupModal({
  isOpen,
  portalState,
  onClose,
  onImportState,
  onResetToDefault,
}: BackupModalProps) {
  const [importPreview, setImportPreview] = useState<PortalState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setImportPreview(null);
    setImportError(null);
    setConfirmReset(false);
    setShareCopied(false);
    setShareNote(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyShareLink = async () => {
    const { url, strippedImages } = encodePortalShareUrl(portalState);
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setShareNote(
        strippedImages
          ? 'Tautan disalin. Catatan: gambar upload diubah menjadi ikon bawaan agar tautan tetap ringkas.'
          : 'Tautan portal berhasil disalin. Bagikan ke guru atau perangkat lain agar menu terbaru langsung muncul.',
      );
      window.setTimeout(() => setShareCopied(false), 2600);
    } catch {
      setShareNote(
        'Gagal menyalin otomatis. Gunakan tombol Export JSON untuk memindahkan data ke perangkat lain.',
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportPreview(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseImportedPortalJson(text);
        setImportPreview(parsed);
      } catch (err) {
        setImportError(
          err instanceof Error ? err.message : 'Gagal membaca berkas JSON.',
        );
      }
    };
    reader.onerror = () => {
      setImportError('Gagal membaca berkas dari perangkat.');
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    if (!importPreview) return;
    onImportState(importPreview);
    onClose();
  };

  const handleConfirmReset = () => {
    onResetToDefault();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="backup-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Backup, Export/Import &amp; Bagikan
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Bagikan daftar menu terbaru ke perangkat pengguna atau pulihkan data portal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal backup"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Bagikan Link Portal */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              1. Bagikan Tautan Menu ke Perangkat Lain
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Data portal tersinkronisasi otomatis melalui Cloud Firestore. Anda juga dapat menyalin tautan snapshot portal jika ingin membagikan salinan cepat.
            </p>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
            >
              {shareCopied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{shareCopied ? 'Tautan Disalin!' : 'Salin Link Portal'}</span>
            </button>
            {shareNote && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                {shareNote}
              </p>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Export JSON */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              2. Export Data ke JSON
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Unduh cadangan lengkap identitas sekolah, {portalState.categories.length} kategori, dan{' '}
              <span className="font-mono-tabular font-semibold">{portalState.apps.length}</span> aplikasi dalam format JSON.
            </p>
            <button
              type="button"
              onClick={() => exportPortalJson(portalState)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export JSON Sekarang</span>
            </button>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Import JSON */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              3. Import Data dari JSON
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Pilih berkas <code className="font-mono text-[11px]">.json</code> hasil export untuk memulihkan atau menyalin daftar aplikasi ke perangkat ini.
            </p>

            <label
              htmlFor="import-json-file"
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Pilih Berkas JSON</span>
              <input
                id="import-json-file"
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {importError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                {importError}
              </p>
            )}

            {importPreview && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  Berkas valid siap diimpor:
                </p>
                <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                  {importPreview.identity.schoolName} ·{' '}
                  <span className="font-mono-tabular">
                    {importPreview.categories.length}
                  </span>{' '}
                  kategori ·{' '}
                  <span className="font-mono-tabular">
                    {importPreview.apps.length}
                  </span>{' '}
                  aplikasi
                </p>
                <button
                  type="button"
                  onClick={handleApplyImport}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Terapkan Data Import
                </button>
              </div>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Reset to Default */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              4. Reset ke Data Awal
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Mengembalikan daftar aplikasi, kategori, dan identitas sekolah ke 8 aplikasi bawaan Admin Kurikulum.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/80"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset ke Data Awal</span>
              </button>
            ) : (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3.5 dark:border-rose-900 dark:bg-rose-950/60">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-rose-900 dark:text-rose-200">
                      Yakin ingin menghapus seluruh perubahan custom dan memulihkan data awal?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="h-8 rounded-md bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Ya, Reset Sekarang
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="h-8 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
