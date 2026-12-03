import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  signInAdminWithGoogle,
  signOutFirebaseUser,
} from '../services/portalFirestore';
import { DEFAULT_ADMIN_PIN } from '../utils/storage';

interface AdminAuthModalProps {
  isOpen: boolean;
  mode: 'login' | 'change-pin';
  currentPin: string;
  currentUser: User | null;
  isCloudAdmin: boolean;
  authChecking: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onPinChanged: (nextPin: string) => void;
}

export function AdminAuthModal({
  isOpen,
  mode,
  currentPin,
  currentUser,
  isCloudAdmin,
  authChecking,
  onClose,
  onLoginSuccess,
  onPinChanged,
}: AdminAuthModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [oldPinInput, setOldPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setPinInput('');
    setOldPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setShowPin(false);
    setError(null);
    setCloudLoading(false);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, mode, onClose]);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() !== currentPin) {
      setError('Sandi Admin tidak sesuai. Silakan periksa kembali.');
      return;
    }
    onLoginSuccess();
    onClose();
  };

  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (oldPinInput.trim() !== currentPin) {
      setError('Sandi lama tidak sesuai.');
      return;
    }
    if (newPinInput.trim().length < 4) {
      setError('Sandi baru minimal 4 karakter atau angka.');
      return;
    }
    if (newPinInput.trim() !== confirmPinInput.trim()) {
      setError('Konfirmasi sandi baru tidak cocok.');
      return;
    }
    onPinChanged(newPinInput.trim());
    onClose();
  };

  const handleConnectGoogle = async () => {
    setError(null);
    setCloudLoading(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('popup-closed-by-user')) {
        setError('Jendela login Google ditutup sebelum selesai.');
      } else if (message.includes('popup-blocked')) {
        setError('Popup login diblokir browser. Izinkan popup lalu coba lagi.');
      } else {
        setError('Gagal menghubungkan akun Google.');
      }
    } finally {
      setCloudLoading(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    setError(null);
    setCloudLoading(true);
    try {
      await signOutFirebaseUser();
    } catch {
      setError('Gagal memutuskan koneksi akun Google.');
    } finally {
      setCloudLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            {mode === 'login' ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog admin"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="admin-auth-title"
          className="mt-4 text-lg font-bold tracking-tight text-slate-900 dark:text-white"
        >
          {mode === 'login' ? 'Masuk Mode Admin' : 'Ubah Sandi Admin'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {mode === 'login'
            ? 'Masukkan sandi admin untuk menambah, mengedit, atau menghapus aplikasi dan kategori.'
            : 'Perbarui sandi akses Admin Kurikulum pada portal ini.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <>
            <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Masukkan Sandi Admin
                </label>
                <div className="relative">
                  <input
                    id="admin-pin-input"
                    type={showPin ? 'text' : 'password'}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••••"
                    autoFocus
                    required
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-10 pl-3 font-mono-tabular text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    aria-label={showPin ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {currentPin === DEFAULT_ADMIN_PIN && (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Sandi awal: <span className="font-mono-tabular font-semibold">123456</span> (dapat diubah setelah masuk).
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Buka Akses Admin
                </button>
              </div>
            </form>

            {/* Optional Firebase Cloud Sync connection */}
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {isCloudAdmin ? (
                      <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <CloudOff className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <span>Sinkronisasi Cloud Firestore</span>
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {authChecking
                      ? 'Memeriksa sesi Firebase...'
                      : isCloudAdmin
                        ? `Terhubung: ${currentUser?.email}`
                        : currentUser
                          ? `Akun (${currentUser.email}) bukan admin cloud`
                          : 'Opsional: hubungkan Google agar tersinkron ke semua perangkat'}
                  </p>
                </div>
                {isCloudAdmin ? (
                  <button
                    type="button"
                    disabled={cloudLoading}
                    onClick={handleDisconnectGoogle}
                    title="Putuskan koneksi Google"
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-3 w-3" aria-hidden="true" />
                    <span>Putuskan</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={cloudLoading || authChecking}
                    onClick={handleConnectGoogle}
                    className="inline-flex h-7 shrink-0 items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    {cloudLoading ? 'Memproses...' : 'Hubungkan'}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleChangePinSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="old-pin-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Sandi Saat Ini
              </label>
              <input
                id="old-pin-input"
                type={showPin ? 'text' : 'password'}
                value={oldPinInput}
                onChange={(e) => setOldPinInput(e.target.value)}
                required
                autoFocus
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="new-pin-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Sandi Baru (min. 4 karakter)
              </label>
              <input
                id="new-pin-input"
                type={showPin ? 'text' : 'password'}
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                required
                minLength={4}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-pin-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Ulangi Sandi Baru
              </label>
              <input
                id="confirm-pin-input"
                type={showPin ? 'text' : 'password'}
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value)}
                required
                minLength={4}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={showPin}
                onChange={(e) => setShowPin(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>Tampilkan sandi</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Simpan Sandi Baru
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
