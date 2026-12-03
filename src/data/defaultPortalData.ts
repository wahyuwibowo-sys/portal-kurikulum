import {
  CategoryIconKey,
  CategoryItem,
  PortalApp,
  PortalState,
  PresetThumbnailOption,
  SchoolIdentity,
} from '../types/portal';

export const DEFAULT_IDENTITY: SchoolIdentity = {
  portalTitle: 'Portal Kurikulum',
  schoolName: 'SMKN 1 Sidayu Gresik',
  academicYear: '2026/2027 · Semester Ganjil',
};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-administrasi',
    name: 'Administrasi & Perangkat',
    icon: 'folder',
    isDefault: true,
  },
  {
    id: 'cat-penilaian',
    name: 'Penilaian & Rapor',
    icon: 'clipboard',
    isDefault: true,
  },
  {
    id: 'cat-jadwal',
    name: 'Jadwal & Akademik',
    icon: 'calendar',
    isDefault: true,
  },
  {
    id: 'cat-kesiswaan',
    name: 'Kesiswaan & Data',
    icon: 'users',
    isDefault: true,
  },
];

export const LEGACY_THUMBNAIL_UPGRADE_MAP: Record<string, string> = {
  '/src/assets/images/thumb_bank_soal_1796222588878.jpg':
    '/src/assets/images/icon_bank_soal_1796276376370.jpg',
  '/src/assets/images/thumb_jadwal_pelajaran_1796222590359.jpg':
    '/src/assets/images/icon_jadwal_pelajaran_1796276377982.jpg',
  '/src/assets/images/thumb_erapor_cp_1796222590847.jpg':
    '/src/assets/images/icon_erapor_cp_1796276375997.jpg',
  '/src/assets/images/thumb_atp_modul_1796222589872.jpg':
    '/src/assets/images/icon_atp_modul_1796276376989.jpg',
  '/src/assets/images/thumb_rekap_guru_1796222590659.jpg':
    '/src/assets/images/icon_rekap_guru_1796276378769.jpg',
  '/src/assets/images/thumb_kalender_akademik_1796222591320.jpg':
    '/src/assets/images/icon_kalender_akademik_1796276379731.jpg',
};

export const PHOTO_PRESETS: PresetThumbnailOption[] = [
  {
    id: 'photo-bank-soal',
    label: 'Bank Soal & Asesmen',
    value: '/src/assets/images/icon_bank_soal_1796276376370.jpg',
    kind: 'photo',
  },
  {
    id: 'photo-jadwal',
    label: 'Jadwal Pelajaran',
    value: '/src/assets/images/icon_jadwal_pelajaran_1796276377982.jpg',
    kind: 'photo',
  },
  {
    id: 'photo-erapor',
    label: 'E-Rapor & Capaian',
    value: '/src/assets/images/icon_erapor_cp_1796276375997.jpg',
    kind: 'photo',
  },
  {
    id: 'photo-atp',
    label: 'Perangkat & Modul Ajar',
    value: '/src/assets/images/icon_atp_modul_1796276376989.jpg',
    kind: 'photo',
  },
  {
    id: 'photo-rekap',
    label: 'Presensi & Jam Mengajar',
    value: '/src/assets/images/icon_rekap_guru_1796276378769.jpg',
    kind: 'photo',
  },
  {
    id: 'photo-kalender',
    label: 'Kalender Akademik',
    value: '/src/assets/images/icon_kalender_akademik_1796276379731.jpg',
    kind: 'photo',
  },
];

export const VECTOR_PRESETS: PresetThumbnailOption[] = [
  {
    id: 'vec-indigo-grid',
    label: 'Ilustrasi Projek P5',
    value: 'vector:indigo-p5',
    kind: 'vector',
  },
  {
    id: 'vec-emerald-data',
    label: 'Ilustrasi Rombel & Data',
    value: 'vector:emerald-rombel',
    kind: 'vector',
  },
  {
    id: 'vec-slate-archive',
    label: 'Ilustrasi Arsip Dokumen',
    value: 'vector:slate-arsip',
    kind: 'vector',
  },
  {
    id: 'vec-sky-timetable',
    label: 'Ilustrasi Kalender & Agenda',
    value: 'vector:sky-agenda',
    kind: 'vector',
  },
  {
    id: 'vec-amber-exam',
    label: 'Ilustrasi Evaluasi & Ujian',
    value: 'vector:amber-ujian',
    kind: 'vector',
  },
  {
    id: 'vec-rose-counseling',
    label: 'Ilustrasi Kesiswaan',
    value: 'vector:rose-siswa',
    kind: 'vector',
  },
];

export const CATEGORY_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'folder', label: 'Map / Perangkat' },
  { key: 'clipboard', label: 'Penilaian' },
  { key: 'calendar', label: 'Jadwal & Kalender' },
  { key: 'users', label: 'Guru & Siswa' },
  { key: 'book', label: 'Kurikulum & Buku' },
  { key: 'award', label: 'Prestasi & Projek' },
  { key: 'layers', label: 'Program & Modul' },
  { key: 'database', label: 'Basis Data' },
  { key: 'graduation', label: 'Akademik' },
  { key: 'file-spreadsheet', label: 'Rekapitulasi' },
];

const BASE_TIMESTAMP = 1796220000000;

export const DEFAULT_APPS: PortalApp[] = [
  {
    id: 'app-bank-soal',
    name: 'Bank Soal & Kisi-Kisi',
    url: 'https://docs.google.com/spreadsheets',
    categoryId: 'cat-penilaian',
    description:
      'Repositori terpusat naskah soal asesmen sumatif, kisi-kisi instrumen evaluasi, serta kartu soal tervalidasi per mata pelajaran.',
    thumbnail: '/src/assets/images/icon_bank_soal_1796276376370.jpg',
    createdAt: BASE_TIMESTAMP + 8000,
    updatedAt: BASE_TIMESTAMP + 8000,
  },
  {
    id: 'app-jadwal-pelajaran',
    name: 'Penyusunan Jadwal Pelajaran',
    url: 'https://calendar.google.com',
    categoryId: 'cat-jadwal',
    description:
      'Pemetaan jadwal mengajar guru, pembagian ruang kelas dan laboratorium, serta sinkronisasi jam efektif mingguan tanpa bentrok.',
    thumbnail: '/src/assets/images/icon_jadwal_pelajaran_1796276377982.jpg',
    createdAt: BASE_TIMESTAMP + 7000,
    updatedAt: BASE_TIMESTAMP + 7000,
  },
  {
    id: 'app-erapor-cp',
    name: 'E-Rapor & Capaian Pembelajaran',
    url: 'https://dapo.kemdikbud.go.id',
    categoryId: 'cat-penilaian',
    description:
      'Sistem pengolahan nilai asesmen formatif dan sumatif, deskripsi capaian pembelajaran, serta pencetakan rapor semester peserta didik.',
    thumbnail: '/src/assets/images/icon_erapor_cp_1796276375997.jpg',
    createdAt: BASE_TIMESTAMP + 6000,
    updatedAt: BASE_TIMESTAMP + 6000,
  },
  {
    id: 'app-atp-modul',
    name: 'Administrasi ATP & Modul Ajar',
    url: 'https://drive.google.com',
    categoryId: 'cat-administrasi',
    description:
      'Pengelolaan dan verifikasi dokumen Alur Tujuan Pembelajaran (ATP), Modul Ajar, Prota, serta Promes seluruh guru mata pelajaran.',
    thumbnail: '/src/assets/images/icon_atp_modul_1796276376989.jpg',
    createdAt: BASE_TIMESTAMP + 5000,
    updatedAt: BASE_TIMESTAMP + 5000,
  },
  {
    id: 'app-rekap-guru',
    name: 'Rekap Kehadiran & Jam Mengajar Guru',
    url: 'https://sheets.google.com',
    categoryId: 'cat-kesiswaan',
    description:
      'Monitoring presensi harian pendidik, rekapitulasi jam tatap muka (JTM), dan verifikasi beban kerja linearitas sertifikasi guru.',
    thumbnail: '/src/assets/images/icon_rekap_guru_1796276378769.jpg',
    createdAt: BASE_TIMESTAMP + 4000,
    updatedAt: BASE_TIMESTAMP + 4000,
  },
  {
    id: 'app-kalender-akademik',
    name: 'Arsip Kalender Akademik',
    url: 'https://kurikulum.kemdikbud.go.id',
    categoryId: 'cat-jadwal',
    description:
      'Acuan resmi hari efektif sekolah, jadwal asesmen tengah dan akhir semester, jeda akademik, serta agenda kegiatan kurikulum.',
    thumbnail: '/src/assets/images/icon_kalender_akademik_1796276379731.jpg',
    createdAt: BASE_TIMESTAMP + 3000,
    updatedAt: BASE_TIMESTAMP + 3000,
  },
  {
    id: 'app-portal-p5',
    name: 'Portal P5 & Projek Profil Pelajar',
    url: 'https://guru.kemdikbud.go.id',
    categoryId: 'cat-administrasi',
    description:
      'Dokumentasi modul Projek Penguatan Profil Pelajar Pancasila, penjadwalan sistem blok P5, dan rekap rubrik dimensi siswa.',
    thumbnail: 'vector:indigo-p5',
    createdAt: BASE_TIMESTAMP + 2000,
    updatedAt: BASE_TIMESTAMP + 2000,
  },
  {
    id: 'app-data-rombel',
    name: 'Manajemen Rombel & Sinkron Dapodik',
    url: 'https://sp.datadik.kemdikbud.go.id',
    categoryId: 'cat-kesiswaan',
    description:
      'Pemetaan rombongan belajar, penetapan wali kelas, mutasi peserta didik, serta pengecekan validitas data induk akademik.',
    thumbnail: 'vector:emerald-rombel',
    createdAt: BASE_TIMESTAMP + 1000,
    updatedAt: BASE_TIMESTAMP + 1000,
  },
];

export function createInitialPortalState(): PortalState {
  return {
    identity: { ...DEFAULT_IDENTITY },
    categories: DEFAULT_CATEGORIES.map((category) => ({ ...category })),
    apps: DEFAULT_APPS.map((app) => ({ ...app })),
  };
}
