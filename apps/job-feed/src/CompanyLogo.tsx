import { useState } from 'react';
import { getCompanyLogoUrl } from '@job-portal/shared';

interface CompanyLogoProps {
  name: string;
  careersUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<CompanyLogoProps['size']>, string> = {
  xs: 'w-4 h-4 rounded-[4px] text-[8px]',
  sm: 'w-7 h-7 rounded-lg text-[10px] p-1',
  md: 'w-10 h-10 rounded-xl text-xs p-1.5',
  lg: 'w-11 h-11 rounded-xl text-sm p-2',
};

const MONOGRAM_TONES = [
  'bg-zinc-100 text-zinc-700 border-zinc-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  'bg-sky-50 text-sky-700 border-sky-200/70',
  'bg-amber-50 text-amber-800 border-amber-200/70',
  'bg-violet-50 text-violet-700 border-violet-200/70',
];

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % MONOGRAM_TONES.length;
}

export default function CompanyLogo({ name, careersUrl, size = 'md' }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const logoUrl = getCompanyLogoUrl(name, careersUrl);
  const sizeClass = SIZE_CLASSES[size];

  if (!logoUrl || failed) {
    const tone = MONOGRAM_TONES[getToneIndex(name)];
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center shrink-0 border font-bold tracking-tight select-none ${sizeClass} ${tone}`}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden ${sizeClass}`}
    >
      <img
        src={logoUrl}
        alt={`${name} logo`}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-contain"
        onLoad={(e) => {
          // Google S2 returns a 16x16 default globe when a domain has no favicon
          if (e.currentTarget.naturalWidth <= 16) {
            setFailed(true);
          }
        }}
        onError={() => setFailed(true)}
      />
    </span>
  );
}
