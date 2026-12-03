import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Database,
  Layers,
} from 'lucide-react';

interface AppThumbnailProps {
  src: string;
  alt: string;
  title: string;
  compact?: boolean;
  className?: string;
}

interface VectorThemeConfig {
  bgClass: string;
  accentClass: string;
  gridColor: string;
  Icon: typeof Layers;
}

const VECTOR_THEMES: Record<string, VectorThemeConfig> = {
  'vector:indigo-p5': {
    bgClass: 'bg-gradient-to-br from-indigo-50 via-slate-50 to-indigo-100/70 dark:from-indigo-950/80 dark:via-slate-900 dark:to-slate-900',
    accentClass: 'bg-indigo-600 text-white dark:bg-indigo-500',
    gridColor: 'text-indigo-200/70 dark:text-indigo-800/40',
    Icon: Award,
  },
  'vector:emerald-rombel': {
    bgClass: 'bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-100/60 dark:from-emerald-950/70 dark:via-slate-900 dark:to-slate-900',
    accentClass: 'bg-emerald-600 text-white dark:bg-emerald-500',
    gridColor: 'text-emerald-200/70 dark:text-emerald-800/40',
    Icon: Database,
  },
  'vector:slate-arsip': {
    bgClass: 'bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/70 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950',
    accentClass: 'bg-slate-800 text-white dark:bg-slate-700',
    gridColor: 'text-slate-300/70 dark:text-slate-700/50',
    Icon: BookOpen,
  },
  'vector:sky-agenda': {
    bgClass: 'bg-gradient-to-br from-sky-50 via-slate-50 to-blue-100/70 dark:from-sky-950/70 dark:via-slate-900 dark:to-slate-900',
    accentClass: 'bg-sky-600 text-white dark:bg-sky-500',
    gridColor: 'text-sky-200/70 dark:text-sky-800/40',
    Icon: CalendarDays,
  },
  'vector:amber-ujian': {
    bgClass: 'bg-gradient-to-br from-amber-50 via-slate-50 to-orange-100/60 dark:from-amber-950/60 dark:via-slate-900 dark:to-slate-900',
    accentClass: 'bg-amber-600 text-white dark:bg-amber-500',
    gridColor: 'text-amber-200/70 dark:text-amber-800/40',
    Icon: ClipboardCheck,
  },
  'vector:rose-siswa': {
    bgClass: 'bg-gradient-to-br from-rose-50 via-slate-50 to-pink-100/60 dark:from-rose-950/60 dark:via-slate-900 dark:to-slate-900',
    accentClass: 'bg-rose-600 text-white dark:bg-rose-500',
    gridColor: 'text-rose-200/70 dark:text-rose-800/40',
    Icon: Layers,
  },
};

export function AppThumbnail({
  src,
  alt,
  title,
  compact = false,
  className = '',
}: AppThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const isVector = src.startsWith('vector:');
  const theme = VECTOR_THEMES[src] ?? VECTOR_THEMES['vector:indigo-p5'];

  if (isVector || hasError || !src) {
    const { bgClass, accentClass, gridColor, Icon } = theme;
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden ${bgClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className={`absolute inset-0 h-full w-full ${gridColor}`}
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
          aria-hidden="true"
        >
          <defs>
            <pattern id={`grid-${src.replace(/[^a-z0-9]/gi, '')}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#grid-${src.replace(/[^a-z0-9]/gi, '')})`} />
        </svg>

        <div className="relative z-10 flex flex-col items-center gap-2.5 px-3 text-center">
          <div
            className={`flex items-center justify-center rounded-xl shadow-sm ${accentClass} ${
              compact ? 'h-9 w-9' : 'h-12 w-12'
            }`}
          >
            <Icon className={compact ? 'h-5 w-5' : 'h-6 w-6'} aria-hidden="true" />
          </div>
          {!compact && (
            <span className="max-w-[180px] truncate text-xs font-medium text-slate-600 dark:text-slate-300">
              {title}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
