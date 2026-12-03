import { useState } from 'react';

interface PortalEmblemProps {
  className?: string;
  alt?: string;
}

export function PortalEmblem({
  className = 'h-16 w-16',
  alt = 'Logo SMKN 1 Sidayu Gresik',
}: PortalEmblemProps) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="doku-bg-fallback" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <rect width="80" height="80" rx="18" fill="url(#doku-bg-fallback)" />
        <path
          d="M15 29C15 26.7909 16.7909 25 19 25H31.3431C32.404 25 33.4214 25.4214 34.1716 26.1716L37 29H61C63.2091 29 65 30.7909 65 33V58C65 60.2091 63.2091 62 61 62H19C16.7909 62 15 60.2091 15 58V29Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  return (
    <div
      className={`flex items-center justify-center overflow-hidden bg-white p-1 dark:bg-slate-800 ${className}`}
    >
      <img
        src="/assets/aistudio/logo_d004d6e9.png"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
