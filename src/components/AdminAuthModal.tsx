import { useEffect, useState } from 'react';
import { LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  signInAdminWithGoogle,
  signOutFirebaseUser,
} from '../services/portalFirestore';

interface AdminAuthModalProps {
  isOpen: boolean;
  currentUser: User | null;
  isAdmin: boolean;
  authChecking: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export function AdminAuthModal({
  isOpen,
  currentUser,
  isAdmin,
  authChecking,
  onClose,
  onAuthSuccess,
}: AdminAuthModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setIsSubmitting(false);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && isAdmin) {
      onAuthSuccess();
      onClose();
    }
  }, [isOpen, isAdmin, onAuthSuccess, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('popup-closed-by-user')) {
        setError('Jendela login Google ditutup sebelum proses selesai.');
      } else if (message.includes('popup-blocked')) {
        setError('Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.');
      } else {
        setError('Gagal masuk dengan akun Google. Silakan coba kembali.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signOutFirebaseUser();
      await signInAdminWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('popup-closed-by-user')) {
        setError('Gagal mengganti akun Google. Silakan coba kembali.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isUnauthorizedSignedIn = Boolean(currentUser && !isAdmin && !authChecking);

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
            {isUnauthorizedSignedIn ? (
              <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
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
          Masuk Mode Admin
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Masuk dengan akun Google Admin Kurikulum untuk mengelola aplikasi, kategori, dan identitas sekolah secara real-time di Cloud Firestore.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {isUnauthorizedSignedIn && currentUser && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <p className="font-semibold">Akun tidak memiliki akses Admin</p>
            <p className="mt-1 text-[11px] opacity-90">
              Anda masuk sebagai <span className="font-medium">{currentUser.email}</span>. Silakan masuk dengan akun Admin Kurikulum yang terdaftar.
            </p>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          {isUnauthorizedSignedIn ? (
            <>
              <button
                type="button"
                disabled={isSubmitting || authChecking}
                onClick={handleSwitchAccount}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                <span>Ganti Akun Google</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  await signOutFirebaseUser();
                  onClose();
                }}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar Akun</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || authChecking}
              onClick={handleGoogleLogin}
              className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                />
              </svg>
              <span>
                {isSubmitting || authChecking
                  ? 'Memeriksa Akses...'
                  : 'Masuk dengan Google'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
