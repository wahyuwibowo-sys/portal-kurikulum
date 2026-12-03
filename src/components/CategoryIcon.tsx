import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Layers,
  Users,
} from 'lucide-react';
import { CategoryIconKey } from '../types/portal';

interface CategoryIconProps {
  icon: CategoryIconKey;
  className?: string;
}

export function CategoryIcon({ icon, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (icon) {
    case 'folder':
      return <FolderKanban className={className} aria-hidden="true" />;
    case 'clipboard':
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case 'calendar':
      return <CalendarDays className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'database':
      return <Database className={className} aria-hidden="true" />;
    case 'graduation':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'file-spreadsheet':
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    default:
      return <FolderKanban className={className} aria-hidden="true" />;
  }
}
