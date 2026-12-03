import { createInitialPortalState } from '../data/defaultPortalData';
import { CategoryItem, PortalApp, PortalState, SchoolIdentity, ThemeMode } from '../types/portal';

export const PORTAL_STORAGE_KEY = 'portal_kurikulum_sekolah_v1';
const THEME_STORAGE_KEY = 'portal_kurikulum_theme_v1';
const ADMIN_PIN_STORAGE_KEY = 'portal_kurikulum_admin_pin_v1';
const ADMIN_SESSION_STORAGE_KEY = 'portal_kurikulum_admin_active_v1';
export const DEFAULT_ADMIN_PIN = '123456';

export function loadAdminPin(): string {
  try {
    const saved = window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
    if (saved && saved.trim().length >= 4) {
      return saved.trim();
    }
  } catch {
    // Ignore storage read failure
  }
  return DEFAULT_ADMIN_PIN;
}

export function saveAdminPin(pin: string): void {
  try {
    window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, pin.trim());
  } catch {
    // Ignore storage write failure
  }
}

export function loadAdminSession(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminSession(isActive: boolean): void {
  try {
    window.localStorage.setItem(
      ADMIN_SESSION_STORAGE_KEY,
      isActive ? 'true' : 'false',
    );
  } catch {
    // Ignore storage write failure
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage read failure
  }
  return 'light';
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write failure
  }
}

export function loadPortalState(): PortalState {
  const fallback = createInitialPortalState();
  try {
    const raw = window.localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    const identity = normalizeIdentity(parsed.identity, fallback.identity);
    const categories = normalizeCategories(parsed.categories, fallback.categories);
    const validCatIds = new Set(categories.map((c) => c.id));
    const defaultCatId = categories[0]?.id ?? 'cat-administrasi';
    const apps = normalizeApps(parsed.apps, validCatIds, defaultCatId);

    return {
      identity,
      categories,
      apps,
    };
  } catch {
    return fallback;
  }
}

export function savePortalState(state: PortalState): boolean {
  try {
    window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function normalizeIdentity(
  raw: Partial<SchoolIdentity> | undefined,
  fallback: SchoolIdentity,
): SchoolIdentity {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  const rawSchool =
    typeof raw.schoolName === 'string' && raw.schoolName.trim()
      ? raw.schoolName.trim()
      : fallback.schoolName;

  return {
    portalTitle:
      typeof raw.portalTitle === 'string' && raw.portalTitle.trim()
        ? raw.portalTitle.trim()
        : fallback.portalTitle,
    schoolName:
      rawSchool === 'SMA Negeri 1 Nusantara' ? fallback.schoolName : rawSchool,
    academicYear:
      typeof raw.academicYear === 'string' && raw.academicYear.trim()
        ? raw.academicYear.trim()
        : fallback.academicYear,
  };
}

function normalizeCategories(
  raw: unknown,
  fallback: CategoryItem[],
): CategoryItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return fallback;
  }
  const seen = new Set<string>();
  const cleaned: CategoryItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<CategoryItem>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.name !== 'string' || !obj.name.trim()) continue;
    if (seen.has(obj.id)) continue;
    seen.add(obj.id);
    cleaned.push({
      id: obj.id.trim(),
      name: obj.name.trim(),
      icon: obj.icon || 'folder',
      isDefault: Boolean(obj.isDefault),
    });
  }
  return cleaned.length > 0 ? cleaned : fallback;
}

function normalizeApps(
  raw: unknown,
  validCatIds: Set<string>,
  defaultCatId: string,
): PortalApp[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const cleaned: PortalApp[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<PortalApp>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.name !== 'string' || !obj.name.trim()) continue;
    if (typeof obj.url !== 'string' || !isValidHttpUrl(obj.url)) continue;
    const categoryId =
      typeof obj.categoryId === 'string' && validCatIds.has(obj.categoryId)
        ? obj.categoryId
        : defaultCatId;
    cleaned.push({
      id: obj.id.trim(),
      name: obj.name.trim(),
      url: obj.url.trim(),
      categoryId,
      description: typeof obj.description === 'string' ? obj.description.trim() : '',
      thumbnail:
        typeof obj.thumbnail === 'string' && obj.thumbnail.trim()
          ? obj.thumbnail.trim()
          : 'vector:indigo-p5',
      createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
      updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    });
  }
  return cleaned;
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export async function fileToCompressedBase64(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Gagal membaca berkas SVG.'));
        }
      };
      reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Format berkas tidak valid.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxWidth = 480;
        const maxHeight = 360;
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.76));
      };
      img.onerror = () => reject(new Error('Berkas tidak dapat dimuat sebagai gambar.'));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export function exportPortalJson(state: PortalState): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `portal-kurikulum-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedPortalJson(rawText: string): PortalState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Berkas JSON tidak valid atau rusak.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur berkas JSON tidak sesuai format Portal Kurikulum.');
  }

  const candidate =
    'data' in parsed && parsed.data && typeof parsed.data === 'object'
      ? (parsed.data as Partial<PortalState>)
      : (parsed as Partial<PortalState>);

  if (!Array.isArray(candidate.categories) || !Array.isArray(candidate.apps)) {
    throw new Error('Data kategori atau daftar aplikasi tidak ditemukan dalam berkas JSON.');
  }

  const fallback = createInitialPortalState();
  const identity = normalizeIdentity(candidate.identity, fallback.identity);
  const categories = normalizeCategories(candidate.categories, fallback.categories);
  const validCatIds = new Set(categories.map((c) => c.id));
  const defaultCatId = categories[0]?.id ?? 'cat-administrasi';
  const apps = normalizeApps(candidate.apps, validCatIds, defaultCatId);

  return {
    identity,
    categories,
    apps,
  };
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(base64Url: string): string {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodePortalShareUrl(state: PortalState): {
  url: string;
  strippedImages: boolean;
} {
  let strippedImages = false;
  const shareApps = state.apps.map((app) => {
    if (app.thumbnail.startsWith('data:')) {
      strippedImages = true;
      return { ...app, thumbnail: 'vector:emerald-rombel' };
    }
    return app;
  });
  const payload: PortalState = {
    identity: state.identity,
    categories: state.categories,
    apps: shareApps,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const originUrl = `${window.location.origin}${window.location.pathname}`;
  return {
    url: `${originUrl}?portal=${encoded}`,
    strippedImages,
  };
}

export function parsePortalFromUrlSearch(search: string): PortalState | null {
  try {
    const params = new URLSearchParams(search);
    const encoded = params.get('portal');
    if (!encoded) return null;
    const json = fromBase64Url(encoded);
    return parseImportedPortalJson(json);
  } catch {
    return null;
  }
}
