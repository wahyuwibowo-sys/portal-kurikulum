/**
 * Payload-First Security Test Suite (Dirty Dozen) for Portal Kurikulum Sekolah.
 * Intended for verification against the Firestore Rules Emulator when available.
 */
export interface SecurityTestCase {
  id: string;
  title: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Unauthenticated write to /apps',
    operation: 'create',
    path: 'apps/app-malicious',
    auth: null,
    payload: {
      id: 'app-malicious',
      name: 'Fake App',
      url: 'https://example.com',
      categoryId: 'cat-administrasi',
      description: 'Test',
      thumbnail: 'vector:indigo-p5',
      isPublic: true,
      createdBy: 'anon',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Email spoof with email_verified=false',
    operation: 'create',
    path: 'portalConfig/identity',
    auth: {
      uid: 'spoof-uid',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: false,
    },
    payload: {
      portalTitle: 'Hacked Portal',
      schoolName: 'Fake School',
      academicYear: '2026/2027',
      updatedBy: 'spoof-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Non-admin verified user write to /categories',
    operation: 'create',
    path: 'categories/cat-rogue',
    auth: {
      uid: 'teacher-1',
      email: 'guru@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'cat-rogue',
      name: 'Rogue',
      icon: 'folder',
      isDefault: false,
      isPublic: true,
      order: 1,
      createdBy: 'teacher-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Self-assigned admin privilege escalation',
    operation: 'create',
    path: 'admins/teacher-1',
    auth: {
      uid: 'teacher-1',
      email: 'guru@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      uid: 'teacher-1',
      email: 'guru@smkn1sidayu.sch.id',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'PII blanket list on /admins',
    operation: 'list',
    path: 'admins',
    auth: {
      uid: 'teacher-1',
      email: 'guru@smkn1sidayu.sch.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Shadow/ghost field injection on /apps',
    operation: 'create',
    path: 'apps/app-shadow',
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'app-shadow',
      name: 'Shadow App',
      url: 'https://example.com',
      categoryId: 'cat-administrasi',
      description: 'Test',
      thumbnail: 'vector:indigo-p5',
      isPublic: true,
      createdBy: 'admin-1',
      ghostPrivilege: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'ID poisoning with oversized / illegal ID',
    operation: 'create',
    path: `apps/${'x'.repeat(200)}`,
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'x'.repeat(200),
      name: 'Poison',
      url: 'https://example.com',
      categoryId: 'cat-administrasi',
      description: '',
      thumbnail: 'vector:indigo-p5',
      isPublic: true,
      createdBy: 'admin-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Orphaned app referencing non-existent category',
    operation: 'create',
    path: 'apps/app-orphan',
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'app-orphan',
      name: 'Orphan App',
      url: 'https://example.com',
      categoryId: 'cat-does-not-exist',
      description: '',
      thumbnail: 'vector:indigo-p5',
      isPublic: true,
      createdBy: 'admin-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Client timestamp forgery on create',
    operation: 'create',
    path: 'categories/cat-time-hack',
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'cat-time-hack',
      name: 'Time Hack',
      icon: 'folder',
      isDefault: false,
      isPublic: true,
      order: 1,
      createdBy: 'admin-1',
      createdAt: '2000-01-01T00:00:00Z',
      updatedAt: '2000-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Immutable createdBy tampering on update',
    operation: 'update',
    path: 'apps/app-bank-soal',
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      createdBy: 'another-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Javascript URI XSS payload in app url',
    operation: 'create',
    path: 'apps/app-xss',
    auth: {
      uid: 'admin-1',
      email: 'wahyu.wibowo@smkn1sidayu.sch.id',
      email_verified: true,
    },
    payload: {
      id: 'app-xss',
      name: 'XSS App',
      url: 'javascript:alert(1)',
      categoryId: 'cat-administrasi',
      description: '',
      thumbnail: 'vector:indigo-p5',
      isPublic: true,
      createdBy: 'admin-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Unscoped list query without isPublic filter',
    operation: 'list',
    path: 'apps',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
