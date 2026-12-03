import { useEffect, useId, useState } from 'react';
import { LEGACY_THUMBNAIL_UPGRADE_MAP } from '../data/defaultPortalData';

interface AppThumbnailProps {
  src: string;
  alt: string;
  title: string;
  compact?: boolean;
  className?: string;
}

type VectorKey =
  | 'vector:indigo-p5'
  | 'vector:emerald-rombel'
  | 'vector:slate-arsip'
  | 'vector:sky-agenda'
  | 'vector:amber-ujian'
  | 'vector:rose-siswa';

interface VectorBackdrop {
  containerBg: string;
  glowColor: string;
}

const VECTOR_BACKDROPS: Record<VectorKey, VectorBackdrop> = {
  'vector:indigo-p5': {
    containerBg:
      'bg-gradient-to-br from-indigo-50 via-slate-50 to-violet-100/80 dark:from-indigo-950/90 dark:via-slate-900 dark:to-violet-950/60',
    glowColor: 'bg-indigo-400/20 dark:bg-indigo-500/20',
  },
  'vector:emerald-rombel': {
    containerBg:
      'bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-100/80 dark:from-emerald-950/90 dark:via-slate-900 dark:to-teal-950/60',
    glowColor: 'bg-emerald-400/20 dark:bg-emerald-500/20',
  },
  'vector:slate-arsip': {
    containerBg:
      'bg-gradient-to-br from-slate-100 via-slate-50 to-zinc-200/80 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950',
    glowColor: 'bg-slate-400/20 dark:bg-slate-500/20',
  },
  'vector:sky-agenda': {
    containerBg:
      'bg-gradient-to-br from-sky-50 via-slate-50 to-cyan-100/80 dark:from-sky-950/90 dark:via-slate-900 dark:to-cyan-950/60',
    glowColor: 'bg-sky-400/20 dark:bg-sky-500/20',
  },
  'vector:amber-ujian': {
    containerBg:
      'bg-gradient-to-br from-amber-50 via-orange-50/60 to-amber-100/80 dark:from-amber-950/80 dark:via-slate-900 dark:to-orange-950/50',
    glowColor: 'bg-amber-400/20 dark:bg-amber-500/20',
  },
  'vector:rose-siswa': {
    containerBg:
      'bg-gradient-to-br from-rose-50 via-slate-50 to-pink-100/80 dark:from-rose-950/80 dark:via-slate-900 dark:to-pink-950/50',
    glowColor: 'bg-rose-400/20 dark:bg-rose-500/20',
  },
};

function ModernVectorArtwork({
  variant,
  compact,
}: {
  variant: VectorKey;
  compact: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const sizeClass = compact ? 'h-12 w-12' : 'h-20 w-20';

  if (variant === 'vector:indigo-p5') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
          <linearGradient id={`${uid}-card`} x1="22" y1="18" x2="58" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0E7FF" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
        <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.24" strokeWidth="1.5" />
        {/* Layered module cards */}
        <rect x="20" y="24" width="32" height="36" rx="6" fill="white" fillOpacity="0.22" transform="rotate(-6 20 24)" />
        <rect x="24" y="20" width="34" height="40" rx="7" fill={`url(#${uid}-card)`} />
        {/* P5 prism emblem */}
        <path
          d="M41 28L44.2 35.8L52 39L44.2 42.2L41 50L37.8 42.2L30 39L37.8 35.8L41 28Z"
          fill="#4F46E5"
        />
        <circle cx="51" cy="29" r="3.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (variant === 'vector:emerald-rombel') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
        <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" />
        {/* Structured rombel & sync stack */}
        <rect x="19" y="20" width="42" height="11" rx="4.5" fill="white" fillOpacity="0.95" />
        <rect x="19" y="34.5" width="42" height="11" rx="4.5" fill="white" fillOpacity="0.82" />
        <rect x="19" y="49" width="28" height="11" rx="4.5" fill="white" fillOpacity="0.68" />
        <circle cx="25.5" cy="25.5" r="2.2" fill="#059669" />
        <circle cx="25.5" cy="40" r="2.2" fill="#059669" />
        <circle cx="25.5" cy="54.5" r="2.2" fill="#059669" />
        <rect x="31" y="24" width="22" height="3" rx="1.5" fill="#A7F3D0" />
        <rect x="31" y="38.5" width="18" height="3" rx="1.5" fill="#A7F3D0" />
        {/* Sync badge */}
        <circle cx="55" cy="54.5" r="8.5" fill="#064E3B" stroke="white" strokeWidth="2" />
        <path d="M51.5 54.5L54 57L58.8 52" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (variant === 'vector:slate-arsip') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
        <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.18" strokeWidth="1.5" />
        {/* Tabbed folder & crisp doc */}
        <path d="M18 25C18 22.2 20.2 20 23 20H33.5L37.5 24H57C59.8 24 62 26.2 62 29V54C62 56.8 59.8 59 57 59H23C20.2 59 18 56.8 18 54V25Z" fill="white" fillOpacity="0.18" />
        <rect x="22" y="28" width="36" height="27" rx="5" fill="white" fillOpacity="0.95" />
        <rect x="28" y="35" width="18" height="3" rx="1.5" fill="#475569" />
        <rect x="28" y="41" width="24" height="2.8" rx="1.4" fill="#94A3B8" />
        <rect x="28" y="46.5" width="14" height="2.8" rx="1.4" fill="#CBD5E1" />
        <path d="M47 28H53V38L50 35.8L47 38V28Z" fill="#10B981" />
      </svg>
    );
  }

  if (variant === 'vector:sky-agenda') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
        <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" />
        <rect x="19" y="20" width="42" height="40" rx="8" fill="white" fillOpacity="0.96" />
        <path d="M19 28C19 23.6 22.6 20 27 20H53C57.4 20 61 23.6 61 28V31H19V28Z" fill="#0284C7" />
        <circle cx="28" cy="25.5" r="2" fill="white" />
        <circle cx="52" cy="25.5" r="2" fill="white" />
        {/* Modular timetable grid */}
        <rect x="25" y="36" width="9" height="7" rx="2" fill="#BAE6FD" />
        <rect x="36.5" y="36" width="9" height="7" rx="2" fill="#0EA5E9" />
        <rect x="48" y="36" width="7" height="7" rx="2" fill="#BAE6FD" />
        <rect x="25" y="46" width="14" height="7" rx="2" fill="#E0F2FE" />
        <rect x="41.5" y="46" width="13.5" height="7" rx="2" fill="#38BDF8" />
      </svg>
    );
  }

  if (variant === 'vector:amber-ujian') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
        <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.28" strokeWidth="1.5" />
        <rect x="22" y="20" width="36" height="42" rx="7" fill="white" fillOpacity="0.96" />
        <rect x="31" y="16" width="18" height="7" rx="3.5" fill="#92400E" />
        <path d="M29 33L31.5 35.5L36 30.5" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="40" y="32" width="12" height="3" rx="1.5" fill="#CBD5E1" />
        <path d="M29 43L31.5 45.5L36 40.5" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="40" y="42" width="12" height="3" rx="1.5" fill="#CBD5E1" />
        <rect x="29" y="51" width="23" height="3" rx="1.5" fill="#FDE68A" />
      </svg>
    );
  }

  // vector:rose-siswa
  return (
    <svg viewBox="0 0 80 80" fill="none" className={`${sizeClass} drop-shadow-sm`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="68" height="68" rx="18" fill={`url(#${uid}-bg)`} />
      <rect x="6.75" y="6.75" width="66.5" height="66.5" rx="17.25" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" />
      {/* Graduation & student card */}
      <path d="M40 21L60 30L40 39L20 30L40 21Z" fill="white" fillOpacity="0.96" />
      <path d="M28 35.5V46C28 49.5 33.4 53 40 53C46.6 53 52 49.5 52 46V35.5L40 41L28 35.5Z" fill="white" fillOpacity="0.82" />
      <path d="M56 32V45" stroke="#FECDD3" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="56" cy="46.5" r="2.5" fill="#FDE047" />
    </svg>
  );
}

export function AppThumbnail({
  src,
  alt,
  title,
  compact = false,
  className = '',
}: AppThumbnailProps) {
  const resolvedSrc = LEGACY_THUMBNAIL_UPGRADE_MAP[src] ?? src;
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  const isVector = resolvedSrc.startsWith('vector:');
  const vectorKey: VectorKey = (
    resolvedSrc in VECTOR_BACKDROPS ? resolvedSrc : 'vector:indigo-p5'
  ) as VectorKey;

  if (isVector || hasError || !resolvedSrc) {
    const backdrop = VECTOR_BACKDROPS[vectorKey];
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden ${backdrop.containerBg} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className={`pointer-events-none absolute h-24 w-24 rounded-full blur-2xl ${backdrop.glowColor}`}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center justify-center gap-2 px-3 text-center">
          <ModernVectorArtwork variant={vectorKey} compact={compact} />
          {!compact && (
            <span className="max-w-[190px] truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
              {title}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
