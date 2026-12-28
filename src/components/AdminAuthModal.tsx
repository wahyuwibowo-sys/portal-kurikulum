import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  hasAdminPasscodeConfigured,
  reauthenticateAdminWithGoogle,
  setAdminPasscodeInFirestore,
  signInAdminWithGoogle,
  signOutFirebaseUser,
  verifyAdminPasscodeInFirestore,
} from '../services/portalFirestore';

import firebaseConfig from '../../firebase-applet-config.json';

interface AuthErrorFeedback {
  message: string;
  suggestNewTab?: boolean;
  unauthorizedDomainHost?: string;
}

function getGoogleAuthErrorDetails(err: unknown): AuthErrorFeedback {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
      ? err.code
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err);
  const identifier = code || rawMessage;

  if (identifier.includes('popup-closed-by-user')) {
    return {
      message: 'Jendela login Google ditutup sebelum proses selesai. Klik tombol di bawah untuk mencoba lagi.',
    };
  }
  if (identifier.includes('cancelled-popup-request')) {
    return {
      message: 'Permintaan login sebelumnya dibatalkan. Klik tombol verifikasi sekali lagi.',
    };
  }
  if (identifier.includes('popup-blocked')) {
    return {
      message: 'Popup login diblokir oleh browser. Izinkan popup atau buka aplikasi di tab baru.',
      suggestNewTab: true,
    };
  }
  if (identifier.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    const displayHost = host || 'domain ini';
    return {
      message: `Domain "${displayHost}" belum masuk daftar domain yang diizinkan di Firebase Authentication.`,
      unauthorizedDomainHost: host || undefined,
    };
  }
  if (identifier.includes('network-request-failed')) {
    return {
      message: 'Koneksi internet terputus saat menghubungi layanan login Google. Periksa jaringan lalu coba kembali.',
    };
  }
  if (identifier.includes('operation-not-allowed')) {
    return {
      message: 'Metode login Google belum aktif pada proyek Firebase ini.',
    };
  }
  if (identifier.includes('web-storage-unsupported')) {
    return {
      message: 'Browser memblokir penyimpanan sesi (cookie pihak ketiga). Buka aplikasi di tab baru lalu coba lagi.',
      suggestNewTab: true,
    };
  }
  if (identifier.includes('internal-error')) {
    return {
      message: 'Layanan login Google mengalami kendala di dalam pratinjau/iframe. Coba buka aplikasi di tab baru.',
      suggestNewTab: true,
    };
  }

  return {
    message: code
      ? `Verifikasi akun Google gagal (${code}). Coba buka di tab baru atau periksa koneksi Anda.`
      : 'Verifikasi akun Google gagal. Coba buka aplikasi di tab baru atau coba kembali.',
    suggestNewTab: true,
  };
}

function getSafeCurrentPageUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed = new URL(window.location.href);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface AdminAuthModalProps {
  isOpen: boolean;
  mode: 'login' | 'change-pin';
  currentUser: User | null;
  isCloudAdmin: boolean;
  authChecking: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onPinChanged: () => void;
}

export function AdminAuthModal({
  isOpen,
  mode,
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
  const [suggestNewTab, setSuggestNewTab] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [domainCopied, setDomainCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingPasscode, setCheckingPasscode] = useState(false);
  const [passcodeCheckFailed, setPasscodeCheckFailed] = useState(false);
  const [hasPasscode, setHasPasscode] = useState<boolean | null>(null);
  const [isResetMode, setIsResetMode] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const checkPasscodeStatus = useCallback(async () => {
    setCheckingPasscode(true);
    setPasscodeCheckFailed(false);
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    try {
      const configured = await hasAdminPasscodeConfigured();
      setHasPasscode(configured);
    } catch {
      setPasscodeCheckFailed(true);
      setError('Gagal memeriksa konfigurasi kode admin di Cloud Firestore. Periksa koneksi internet Anda.');
    } finally {
      setCheckingPasscode(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setPinInput('');
    setOldPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setShowPin(false);
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    setDomainCopied(false);
    setPasscodeCheckFailed(false);
    setIsResetMode(false);
    setLinkCopied(false);
    setIsSubmitting(false);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, mode, onClose]);

  useEffect(() => {
    if (!isOpen || !isCloudAdmin || !currentUser) {
      setHasPasscode(null);
      setCheckingPasscode(false);
      setPasscodeCheckFailed(false);
      return;
    }
    void checkPasscodeStatus();
  }, [isOpen, isCloudAdmin, currentUser, checkPasscodeStatus]);

  if (!isOpen) return null;

  const currentPageUrl = getSafeCurrentPageUrl();
  const firebaseAuthSettingsUrl = firebaseConfig.projectId
    ? `https://console.firebase.google.com/project/${encodeURIComponent(firebaseConfig.projectId)}/authentication/settings`
    : null;

  const handleGoogleLogin = async () => {
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    setIsSubmitting(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const details = getGoogleAuthErrorDetails(err);
      setError(details.message);
      setSuggestNewTab(Boolean(details.suggestNewTab));
      setUnauthorizedDomain(details.unauthorizedDomainHost ?? null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchAccount = async () => {
    // Call signInWithPopup directly (prompt: 'select_account') without awaiting signOut first
    // so browsers preserve the click gesture and don't block the popup window.
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    setIsSubmitting(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const details = getGoogleAuthErrorDetails(err);
      setError(details.message);
      setSuggestNewTab(Boolean(details.suggestNewTab));
      setUnauthorizedDomain(details.unauthorizedDomainHost ?? null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    setIsSubmitting(true);
    try {
      await signOutFirebaseUser();
      onClose();
    } catch {
      setError('Gagal keluar dari akun Google.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyPageUrl = async () => {
    if (!currentPageUrl) return;
    try {
      await navigator.clipboard.writeText(currentPageUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2400);
    } catch {
      setError('Tidak dapat menyalin otomatis. Silakan salin alamat dari bilah browser.');
    }
  };

  const handleCopyDomain = async () => {
    if (!unauthorizedDomain) return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomain);
      setDomainCopied(true);
      window.setTimeout(() => setDomainCopied(false), 2400);
    } catch {
      setError('Tidak dapat menyalin domain otomatis. Salin manual alamat di bilah browser.');
    }
  };

  const handleForgotPasscode = async () => {
    if (!currentUser || !isCloudAdmin) return;
    setError(null);
    setSuggestNewTab(false);
    setUnauthorizedDomain(null);
    setIsSubmitting(true);
    try {
      const reauthedUser = await reauthenticateAdminWithGoogle(currentUser);
      if (reauthedUser.uid !== currentUser.uid || !reauthedUser.emailVerified) {
        setError('Verifikasi ulang harus memakai akun Google Admin yang sama.');
        return;
      }
      setPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      setIsResetMode(true);
    } catch (err) {
      const details = getGoogleAuthErrorDetails(err);
      setError(details.message);
      setSuggestNewTab(Boolean(details.suggestNewTab));
      setUnauthorizedDomain(details.unauthorizedDomainHost ?? null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFirstTimeSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isCloudAdmin) return;
    setError(null);

    const nextPasscode = newPinInput.trim();
    if (nextPasscode.length < 6) {
      setError('Sandi admin minimal 6 karakter agar aman.');
      return;
    }
    if (nextPasscode !== confirmPinInput.trim()) {
      setError('Konfirmasi sandi tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      await setAdminPasscodeInFirestore(currentUser.uid, nextPasscode);
      setHasPasscode(true);
      setIsResetMode(false);
      onLoginSuccess();
      onClose();
    } catch {
      setError('Gagal menyimpan sandi admin ke Cloud Firestore. Pastikan akun Admin aktif dan koneksi stabil.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isCloudAdmin) {
      setError('Akun Google Admin harus terverifikasi terlebih dahulu.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const valid = await verifyAdminPasscodeInFirestore(pinInput.trim());
      if (!valid) {
        setError('Sandi Admin tidak sesuai. Silakan periksa kembali.');
        return;
      }
      onLoginSuccess();
      onClose();
    } catch {
      setError('Gagal memverifikasi sandi admin. Periksa koneksi internet Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isCloudAdmin) {
      setError('Hanya akun Admin Kurikulum yang dapat mengubah sandi.');
      return;
    }
    setError(null);

    const nextPasscode = newPinInput.trim();
    if (nextPasscode.length < 6) {
      setError('Sandi baru minimal 6 karakter.');
      return;
    }
    if (nextPasscode !== confirmPinInput.trim()) {
      setError('Konfirmasi sandi baru tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      const validOld = await verifyAdminPasscodeInFirestore(oldPinInput.trim());
      if (!validOld) {
        setError('Sandi saat ini tidak sesuai.');
        return;
      }
      await setAdminPasscodeInFirestore(currentUser.uid, nextPasscode);
      onPinChanged();
      onClose();
    } catch {
      setError('Gagal memperbarui sandi admin di Cloud Firestore.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isUnauthorizedSignedIn = Boolean(currentUser && !isCloudAdmin && !authChecking);
  const isAuthorized = Boolean(currentUser && isCloudAdmin && !authChecking);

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
            ) : mode === 'change-pin' ? (
              <KeyRound className="h-5 w-5" aria-hidden="true" />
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
          {isUnauthorizedSignedIn
            ? 'Akses Akun Ditolak'
            : mode === 'change-pin'
              ? 'Ubah Sandi Admin'
              : isAuthorized && (hasPasscode === false || isResetMode)
                ? isResetMode
                  ? 'Atur Ulang Sandi Admin'
                  : 'Atur Sandi Admin'
                : 'Masuk Mode Admin'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {!currentUser
            ? 'Untuk menjaga keamanan database Firebase gratis Anda dari perubahan pihak luar, verifikasi akun Google Admin dilakukan sekali per perangkat. Setelah itu, membuka kunci cukup memakai kode admin.'
            : isUnauthorizedSignedIn
              ? 'Akun Google yang aktif tidak memiliki izin sebagai Admin Kurikulum.'
              : mode === 'change-pin'
                ? 'Perbarui kode sandi akses Admin Kurikulum yang tersimpan terenkripsi di Cloud Firestore.'
                : isResetMode
                  ? 'Verifikasi ulang berhasil. Buat kode sandi admin baru Anda.'
                  : hasPasscode === false
                    ? 'Buat kode sandi rahasia Anda untuk mengunci & membuka Mode Admin pada perangkat ini.'
                    : `Akun terverifikasi (${currentUser?.email}). Masukkan kode sandi admin untuk membuka akses pengelolaan.`}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 space-y-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <p>{error}</p>
            {unauthorizedDomain && (
              <div className="space-y-2 border-t border-rose-200/80 pt-2 dark:border-rose-900/60">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-rose-300 bg-white px-2.5 text-[11px] font-semibold text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900/70"
                  >
                    {domainCopied ? (
                      <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{domainCopied ? 'Domain Disalin' : 'Salin Domain'}</span>
                  </button>
                  {firebaseAuthSettingsUrl && (
                    <a
                      href={firebaseAuthSettingsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1.5 font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-950 dark:text-rose-200 dark:hover:text-white"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Pengaturan Authorized Domains</span>
                    </a>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-rose-700/90 dark:text-rose-300/90">
                  Tambahkan domain tersebut di Firebase Console → Authentication → Settings → Authorized domains. Jika proyek Firebase ini dikelola otomatis (Starter Tier) dan tidak bisa diubah, gunakan tautan resmi aplikasi dari AI Studio atau hubungkan proyek Firebase Spark (gratis) milik Anda sendiri.
                </p>
              </div>
            )}
            {suggestNewTab && currentPageUrl && (
              <a
                href={currentPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-950 dark:text-rose-200 dark:hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buka aplikasi di tab baru</span>
              </a>
            )}
          </div>
        )}

        {authChecking || (isAuthorized && checkingPasscode) ? (
          <div className="mt-5 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Memeriksa otorisasi akun admin...
          </div>
        ) : isAuthorized && passcodeCheckFailed ? (
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => void checkPasscodeStatus()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba Periksa Lagi</span>
            </button>
          </div>
        ) : !currentUser ? (
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleLogin}
              className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                />
              </svg>
              <span>{isSubmitting ? 'Memeriksa Akun...' : 'Verifikasi Akun Google Admin'}</span>
            </button>
            {currentPageUrl && (
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={currentPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium whitespace-nowrap text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Buka Tab Baru</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyPageUrl}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium whitespace-nowrap text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {linkCopied ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{linkCopied ? 'Disalin' : 'Salin Tautan'}</span>
                </button>
              </div>
            )}
          </div>
        ) : isUnauthorizedSignedIn ? (
          <div className="mt-4 space-y-3">
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <p className="font-semibold">Akun: {currentUser.email}</p>
              <p className="mt-1 text-[11px] opacity-90">
                Untuk mencegah akses tidak sah, Mode Admin hanya dapat dibuka dengan akun Google Admin Kurikulum sekolah (@smkn1sidayu.sch.id) yang terdaftar.
              </p>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSwitchAccount}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <span>Ganti ke Akun Admin</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSignOutGoogle}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keluar Akun</span>
            </button>
          </div>
        ) : mode === 'login' && (hasPasscode === false || isResetMode) ? (
          <form onSubmit={handleFirstTimeSetupSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="setup-pin-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Sandi Admin Baru (min. 6 karakter)
              </label>
              <input
                id="setup-pin-input"
                type={showPin ? 'text' : 'password'}
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                required
                minLength={6}
                autoFocus
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono-tabular text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="setup-confirm-pin-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Ulangi Sandi Admin
              </label>
              <input
                id="setup-confirm-pin-input"
                type={showPin ? 'text' : 'password'}
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value)}
                required
                minLength={6}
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
                disabled={isSubmitting}
                className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan & Buka Admin'}
              </button>
            </div>
          </form>
        ) : mode === 'login' ? (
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
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleForgotPasscode}
                  className="text-[11px] font-medium text-emerald-700 hover:underline disabled:opacity-60 dark:text-emerald-400"
                >
                  Lupa sandi? Atur ulang
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Memverifikasi...' : 'Buka Admin'}
                  </button>
                </div>
              </div>
            </form>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
              <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {currentUser.email}
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSignOutGoogle}
                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Keluar Akun</span>
              </button>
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
                Sandi Baru (min. 6 karakter)
              </label>
              <input
                id="new-pin-input"
                type={showPin ? 'text' : 'password'}
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                required
                minLength={6}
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
                minLength={6}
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
                disabled={isSubmitting}
                className="h-9 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Sandi Baru'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
