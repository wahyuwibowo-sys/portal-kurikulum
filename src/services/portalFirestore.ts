import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  User,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  CategoryIconKey,
  CategoryItem,
  PortalApp,
  PortalState,
  SchoolIdentity,
} from '../types/portal';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'wahyu.wibowo@smkn1sidayu.sch.id';

const ALLOWED_ICONS: ReadonlySet<CategoryIconKey> = new Set([
  'folder',
  'clipboard',
  'calendar',
  'users',
  'book',
  'award',
  'layers',
  'database',
  'graduation',
  'file-spreadsheet',
]);

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  if (cleaned && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function sanitizeIcon(icon: CategoryIconKey): CategoryIconKey {
  return ALLOWED_ICONS.has(icon) ? icon : 'folder';
}

function sanitizeIdentityPayload(identity: SchoolIdentity) {
  return {
    portalTitle: clampString(identity.portalTitle || 'Portal Kurikulum', 60) || 'Portal Kurikulum',
    schoolName: clampString(identity.schoolName || 'SMKN 1 Sidayu Gresik', 120) || 'SMKN 1 Sidayu Gresik',
    academicYear: clampString(identity.academicYear || '2026/2027', 80) || '2026/2027',
  };
}

function sanitizeCategoryPayload(category: CategoryItem, order: number) {
  return {
    id: sanitizeId(category.id, 'cat'),
    name: clampString(category.name || 'Kategori', 60) || 'Kategori',
    icon: sanitizeIcon(category.icon),
    isDefault: Boolean(category.isDefault),
    isPublic: true,
    order: Math.max(0, Math.min(10000, Math.floor(order))),
  };
}

function sanitizeAppPayload(app: PortalApp, validCategoryId: string) {
  const safeUrl = /^https?:\/\/.+/i.test(app.url.trim())
    ? clampString(app.url, 1024)
    : 'https://kurikulum.kemdikbud.go.id';
  const rawThumb = app.thumbnail.trim();
  const safeThumbnail =
    rawThumb.length >= 1 && rawThumb.length <= 400000 ? rawThumb : 'vector:indigo-p5';

  return {
    id: sanitizeId(app.id, 'app'),
    name: clampString(app.name || 'Aplikasi Kurikulum', 120) || 'Aplikasi Kurikulum',
    url: safeUrl,
    categoryId: sanitizeId(validCategoryId, 'cat'),
    description: clampString(app.description || '', 500),
    thumbnail: safeThumbnail,
    isPublic: true,
  };
}

function timestampToMs(value: unknown, fallback: number): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function reauthenticateAdminWithGoogle(user: User): Promise<User> {
  const result = await reauthenticateWithPopup(user, googleProvider);
  return result.user;
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists() && adminSnap.data()?.role === 'admin';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const PBKDF2_ITERATIONS = 100000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const buffer = new ArrayBuffer(clean.length / 2);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePasscodeHash(passcode: string, saltHex: string): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('Browser tidak mendukung enkripsi Web Crypto.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hasAdminPasscodeConfigured(): Promise<boolean> {
  const path = 'adminConfig/security';
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'security'));
    if (!snap.exists()) return false;
    const data = snap.data();
    return (
      typeof data.salt === 'string' &&
      data.salt.length >= 16 &&
      typeof data.passwordHash === 'string' &&
      data.passwordHash.length >= 32
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function setAdminPasscodeInFirestore(
  uid: string,
  passcode: string,
): Promise<void> {
  const path = 'adminConfig/security';
  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const salt = bytesToHex(saltBytes);
  const passwordHash = await derivePasscodeHash(passcode, salt);
  const ref = doc(db, 'adminConfig', 'security');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        salt,
        passwordHash,
        algorithm: 'PBKDF2-SHA256',
        iterations: PBKDF2_ITERATIONS,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        salt,
        passwordHash,
        algorithm: 'PBKDF2-SHA256',
        iterations: PBKDF2_ITERATIONS,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function verifyAdminPasscodeInFirestore(
  passcode: string,
): Promise<boolean> {
  const path = 'adminConfig/security';
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'security'));
    if (!snap.exists()) return false;
    const data = snap.data();
    if (typeof data.salt !== 'string' || typeof data.passwordHash !== 'string') {
      return false;
    }
    const candidateHash = await derivePasscodeHash(passcode, data.salt);
    return constantTimeEqual(candidateHash, data.passwordHash);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface PortalSnapshotCallbacks {
  onRemoteState: (partial: {
    identity?: SchoolIdentity;
    categories?: CategoryItem[];
    apps?: PortalApp[];
    isSeeded: boolean;
  }) => void;
  onError: (error: Error) => void;
}

export function subscribePortalData(callbacks: PortalSnapshotCallbacks): () => void {
  let hasIdentityDoc = false;
  let hasCategoriesDocs = false;
  let hasAppsDocs = false;

  let latestIdentity: SchoolIdentity | undefined;
  let latestCategories: CategoryItem[] | undefined;
  let latestApps: PortalApp[] | undefined;

  const emit = () => {
    const isSeeded = hasIdentityDoc || hasCategoriesDocs || hasAppsDocs;
    callbacks.onRemoteState({
      identity: hasIdentityDoc ? latestIdentity : undefined,
      categories: isSeeded ? latestCategories : undefined,
      apps: isSeeded ? latestApps : undefined,
      isSeeded,
    });
  };

  const unsubIdentity = onSnapshot(
    doc(db, 'portalConfig', 'identity'),
    (snap) => {
      hasIdentityDoc = snap.exists();
      if (snap.exists()) {
        const data = snap.data();
        latestIdentity = {
          portalTitle: typeof data.portalTitle === 'string' ? data.portalTitle : 'Portal Kurikulum',
          schoolName: typeof data.schoolName === 'string' ? data.schoolName : 'SMKN 1 Sidayu Gresik',
          academicYear: typeof data.academicYear === 'string' ? data.academicYear : '2026/2027',
        };
      } else {
        latestIdentity = undefined;
      }
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'portalConfig/identity');
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  const categoriesQuery = query(
    collection(db, 'categories'),
    where('isPublic', '==', true),
  );
  const unsubCategories = onSnapshot(
    categoriesQuery,
    (snap) => {
      hasCategoriesDocs = snap.docs.length > 0;
      const rows = snap.docs.map((docSnap) => {
        const data = docSnap.data();
        const order = typeof data.order === 'number' ? data.order : 0;
        const iconRaw = typeof data.icon === 'string' ? (data.icon as CategoryIconKey) : 'folder';
        return {
          order,
          item: {
            id: typeof data.id === 'string' ? data.id : docSnap.id,
            name: typeof data.name === 'string' ? data.name : 'Kategori',
            icon: sanitizeIcon(iconRaw),
            isDefault: Boolean(data.isDefault),
          } satisfies CategoryItem,
        };
      });
      rows.sort((a, b) => a.order - b.order);
      latestCategories = rows.map((r) => r.item);
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  const appsQuery = query(
    collection(db, 'apps'),
    where('isPublic', '==', true),
  );
  const unsubApps = onSnapshot(
    appsQuery,
    (snap) => {
      hasAppsDocs = snap.docs.length > 0;
      const now = Date.now();
      latestApps = snap.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: typeof data.id === 'string' ? data.id : docSnap.id,
          name: typeof data.name === 'string' ? data.name : 'Aplikasi',
          url: typeof data.url === 'string' ? data.url : 'https://kurikulum.kemdikbud.go.id',
          categoryId: typeof data.categoryId === 'string' ? data.categoryId : 'cat-administrasi',
          description: typeof data.description === 'string' ? data.description : '',
          thumbnail: typeof data.thumbnail === 'string' ? data.thumbnail : 'vector:indigo-p5',
          createdAt: timestampToMs(data.createdAt, now),
          updatedAt: timestampToMs(data.updatedAt, now),
        } satisfies PortalApp;
      });
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'apps');
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  return () => {
    unsubIdentity();
    unsubCategories();
    unsubApps();
  };
}

export async function seedPortalIfEmpty(
  uid: string,
  initialState: PortalState,
): Promise<boolean> {
  try {
    const [identitySnap, catsSnap] = await Promise.all([
      getDoc(doc(db, 'portalConfig', 'identity')),
      getDocs(query(collection(db, 'categories'), where('isPublic', '==', true), limit(1))),
    ]);

    if (identitySnap.exists() || !catsSnap.empty) {
      return false;
    }

    const batch = writeBatch(db);
    const cleanIdentity = sanitizeIdentityPayload(initialState.identity);
    batch.set(doc(db, 'portalConfig', 'identity'), {
      ...cleanIdentity,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });

    const catIdMap = new Map<string, string>();
    initialState.categories.forEach((cat, idx) => {
      const cleanCat = sanitizeCategoryPayload(cat, idx);
      catIdMap.set(cat.id, cleanCat.id);
      batch.set(doc(db, 'categories', cleanCat.id), {
        ...cleanCat,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const fallbackCatId = Array.from(catIdMap.values())[0] ?? 'cat-administrasi';
    initialState.apps.forEach((app) => {
      const mappedCatId = catIdMap.get(app.categoryId) ?? fallbackCatId;
      const cleanApp = sanitizeAppPayload(app, mappedCatId);
      batch.set(doc(db, 'apps', cleanApp.id), {
        ...cleanApp,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portalConfig/identity');
  }
}

export async function saveIdentityToFirestore(
  uid: string,
  identity: SchoolIdentity,
): Promise<void> {
  const ref = doc(db, 'portalConfig', 'identity');
  const clean = sanitizeIdentityPayload(identity);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portalConfig/identity');
  }
}

export async function createCategoryInFirestore(
  uid: string,
  category: CategoryItem,
  order: number,
): Promise<void> {
  const clean = sanitizeCategoryPayload(category, order);
  const path = `categories/${clean.id}`;
  try {
    await setDoc(doc(db, 'categories', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameCategoryInFirestore(
  categoryId: string,
  nextName: string,
): Promise<void> {
  const safeId = sanitizeId(categoryId, 'cat');
  const path = `categories/${safeId}`;
  try {
    await updateDoc(doc(db, 'categories', safeId), {
      name: clampString(nextName, 60) || 'Kategori',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryAndReassignAppsInFirestore(
  categoryId: string,
  fallbackCategoryId: string,
  affectedAppIds: string[],
): Promise<void> {
  const safeCatId = sanitizeId(categoryId, 'cat');
  const safeFallbackId = sanitizeId(fallbackCategoryId, 'cat');
  try {
    const batch = writeBatch(db);
    for (const appId of affectedAppIds) {
      const safeAppId = sanitizeId(appId, 'app');
      batch.update(doc(db, 'apps', safeAppId), {
        categoryId: safeFallbackId,
        updatedAt: serverTimestamp(),
      });
    }
    batch.delete(doc(db, 'categories', safeCatId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${safeCatId}`);
  }
}

export async function createAppInFirestore(
  uid: string,
  app: PortalApp,
  newCategory?: { item: CategoryItem; order: number },
): Promise<void> {
  const cleanApp = sanitizeAppPayload(app, newCategory ? newCategory.item.id : app.categoryId);
  try {
    const batch = writeBatch(db);
    if (newCategory) {
      const cleanCat = sanitizeCategoryPayload(newCategory.item, newCategory.order);
      batch.set(doc(db, 'categories', cleanCat.id), {
        ...cleanCat,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'apps', cleanApp.id), {
      ...cleanApp,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `apps/${cleanApp.id}`);
  }
}

export async function updateAppInFirestore(
  uid: string,
  app: PortalApp,
  newCategory?: { item: CategoryItem; order: number },
): Promise<void> {
  const cleanApp = sanitizeAppPayload(app, newCategory ? newCategory.item.id : app.categoryId);
  try {
    const batch = writeBatch(db);
    if (newCategory) {
      const cleanCat = sanitizeCategoryPayload(newCategory.item, newCategory.order);
      batch.set(doc(db, 'categories', cleanCat.id), {
        ...cleanCat,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'apps', cleanApp.id), {
      name: cleanApp.name,
      url: cleanApp.url,
      categoryId: cleanApp.categoryId,
      description: cleanApp.description,
      thumbnail: cleanApp.thumbnail,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `apps/${cleanApp.id}`);
  }
}

export async function deleteAppInFirestore(appId: string): Promise<void> {
  const safeId = sanitizeId(appId, 'app');
  try {
    await deleteDoc(doc(db, 'apps', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `apps/${safeId}`);
  }
}

export async function replacePortalInFirestore(
  uid: string,
  nextState: PortalState,
): Promise<void> {
  try {
    const [identitySnap, existingCatsSnap, existingAppsSnap] = await Promise.all([
      getDoc(doc(db, 'portalConfig', 'identity')),
      getDocs(query(collection(db, 'categories'), where('isPublic', '==', true))),
      getDocs(query(collection(db, 'apps'), where('isPublic', '==', true))),
    ]);

    const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
    const existingAppIds = new Set(existingAppsSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);

    const cleanIdentity = sanitizeIdentityPayload(nextState.identity);
    const identityRef = doc(db, 'portalConfig', 'identity');
    if (identitySnap.exists()) {
      batch.update(identityRef, {
        ...cleanIdentity,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(identityRef, {
        ...cleanIdentity,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }

    const nextCatIds = new Set<string>();
    const catIdMap = new Map<string, string>();
    nextState.categories.forEach((cat, idx) => {
      const cleanCat = sanitizeCategoryPayload(cat, idx);
      catIdMap.set(cat.id, cleanCat.id);
      nextCatIds.add(cleanCat.id);
      const catRef = doc(db, 'categories', cleanCat.id);
      if (existingCatIds.has(cleanCat.id)) {
        batch.update(catRef, {
          name: cleanCat.name,
          icon: cleanCat.icon,
          isDefault: cleanCat.isDefault,
          isPublic: true,
          order: cleanCat.order,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(catRef, {
          ...cleanCat,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    const fallbackCatId = Array.from(nextCatIds)[0] ?? 'cat-administrasi';
    const nextAppIds = new Set<string>();
    nextState.apps.forEach((app) => {
      const mappedCatId = catIdMap.get(app.categoryId) ?? fallbackCatId;
      const cleanApp = sanitizeAppPayload(app, mappedCatId);
      nextAppIds.add(cleanApp.id);
      const appRef = doc(db, 'apps', cleanApp.id);
      if (existingAppIds.has(cleanApp.id)) {
        batch.update(appRef, {
          name: cleanApp.name,
          url: cleanApp.url,
          categoryId: cleanApp.categoryId,
          description: cleanApp.description,
          thumbnail: cleanApp.thumbnail,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(appRef, {
          ...cleanApp,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    for (const oldAppId of existingAppIds) {
      if (!nextAppIds.has(oldAppId)) {
        batch.delete(doc(db, 'apps', oldAppId));
      }
    }

    for (const oldCatId of existingCatIds) {
      if (!nextCatIds.has(oldCatId)) {
        batch.delete(doc(db, 'categories', oldCatId));
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portalConfig/identity');
  }
}
