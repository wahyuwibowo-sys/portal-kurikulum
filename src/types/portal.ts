export type CategoryIconKey =
  | 'folder'
  | 'clipboard'
  | 'calendar'
  | 'users'
  | 'book'
  | 'award'
  | 'layers'
  | 'database'
  | 'graduation'
  | 'file-spreadsheet';

export interface CategoryItem {
  id: string;
  name: string;
  icon: CategoryIconKey;
  isDefault?: boolean;
}

export interface PortalApp {
  id: string;
  name: string;
  url: string;
  categoryId: string;
  description: string;
  thumbnail: string;
  createdAt: number;
  updatedAt: number;
}

export interface SchoolIdentity {
  portalTitle: string;
  schoolName: string;
  academicYear: string;
}

export interface PortalState {
  identity: SchoolIdentity;
  categories: CategoryItem[];
  apps: PortalApp[];
}

export interface PresetThumbnailOption {
  id: string;
  label: string;
  value: string;
  kind: 'photo' | 'vector';
}

export type SortOrder = 'newest' | 'name-asc' | 'category';

export type ThemeMode = 'light' | 'dark';
