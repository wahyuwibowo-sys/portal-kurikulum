import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { PortalApp } from '../types/portal';
import { extractDomain } from '../utils/storage';
import { AppThumbnail } from './AppThumbnail';

export type CardDisplayMode = 'launcher' | 'detail';

interface AppCardProps {
  app: PortalApp;
  categoryName: string;
  accentColorClass: string;
  displayMode: CardDisplayMode;
  isAdmin: boolean;
  onEdit: (app: PortalApp) => void;
  onRequestDelete: (app: PortalApp) => void;
}

export function AppCard({
  app,
  categoryName,
  accentColorClass,
  displayMode,
  isAdmin,
  onEdit,
  onRequestDelete,
}: AppCardProps) {
  const domain = extractDomain(app.url);

  if (displayMode === 'launcher') {
    return (
      <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
        {/* Colored top accent bar */}
        <div className={`h-1 w-full shrink-0 ${accentColorClass}`} aria-hidden="true" />

        {/* Edit & Delete controls (Admin only) */}
        {isAdmin && (
          <div className="absolute top-2.5 right-2 z-10 flex items-center gap-1 opacity-85 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(app);
              }}
              aria-label={`Edit ${app.name}`}
              title={`Edit ${app.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-slate-500 shadow-xs ring-1 ring-slate-200/80 backdrop-blur-xs transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:bg-slate-800/90 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRequestDelete(app);
              }}
              aria-label={`Hapus ${app.name}`}
              title={`Hapus ${app.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-slate-500 shadow-xs ring-1 ring-slate-200/80 backdrop-blur-xs transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600 dark:bg-slate-800/90 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-rose-950 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Clickable Launcher Surface */}
        <a
          href={app.url}
          target="_blank"
          rel="noopener noreferrer"
          title={app.description ? `${app.name} — ${app.description}` : app.name}
          className="flex flex-1 flex-col items-center justify-between px-3.5 pt-5 pb-3.5 text-center focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600"
        >
          <div className="flex flex-col items-center">
            <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-2xl border border-slate-200/75 bg-slate-50 shadow-xs ring-1 ring-black/[0.03] transition-all duration-200 group-hover:scale-105 group-hover:shadow-sm dark:border-slate-700/80 dark:bg-slate-800 dark:ring-white/[0.06]">
              <AppThumbnail
                src={app.thumbnail}
                alt={`Ikon ${app.name}`}
                title={app.name}
                compact
              />
            </div>

            <h3 className="mt-3 line-clamp-2 text-[13px] leading-snug font-semibold text-slate-900 dark:text-slate-100">
              {app.name}
            </h3>

            <p className="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
              {categoryName}
            </p>
          </div>

          <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 opacity-85 transition-opacity group-hover:opacity-100 dark:text-emerald-400">
            <span>Buka</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </span>
        </a>
      </article>
    );
  }

  // Detailed Card Mode
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors duration-150 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className={`h-1 w-full shrink-0 ${accentColorClass}`} aria-hidden="true" />

      <a
        href={app.url}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
      >
        <AppThumbnail
          src={app.thumbnail}
          alt={`Ilustrasi ${app.name}`}
          title={app.name}
          className="transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </a>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="truncate font-semibold text-emerald-700 dark:text-emerald-400">
            {categoryName}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="truncate font-mono-tabular text-slate-400 dark:text-slate-500">
            {domain}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {app.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {app.description || 'Aplikasi kerja administrasi kurikulum sekolah.'}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
          >
            <span className="whitespace-nowrap">Buka Aplikasi</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>

          {isAdmin && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(app)}
                aria-label={`Edit ${app.name}`}
                title={`Edit ${app.name}`}
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>

              <button
                type="button"
                onClick={() => onRequestDelete(app)}
                aria-label={`Hapus ${app.name}`}
                title={`Hapus ${app.name}`}
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Hapus</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
