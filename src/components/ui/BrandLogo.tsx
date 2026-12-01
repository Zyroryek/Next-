import React from 'react';

export const NEXT_WORDMARK_SRC = '/assets/aistudio/Ne_20261202_001120_0000_fc52a700.png';
export const NEXT_ICON_SRC = '/assets/aistudio/Ne_20261202_001120_0001_b8c3eb01.png';

const ICON_SIZES = {
  xs: 'w-5 h-5 rounded-[6px]',
  sm: 'w-6 h-6 rounded-[7px]',
  md: 'w-8 h-8 rounded-[10px]',
  lg: 'w-10 h-10 rounded-[12px]',
  xl: 'w-14 h-14 rounded-[16px]',
} as const;

export function NextAppIcon({
  size = 'md',
  className = '',
  alt = 'NEXT',
}: {
  size?: keyof typeof ICON_SIZES;
  className?: string;
  alt?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden bg-[#324050] ring-1 ring-[#10121B]/12 dark:ring-white/18 shadow-[0_6px_16px_-6px_rgba(16,18,27,0.35)] ${ICON_SIZES[size]} ${className}`}
    >
      <img
        src={NEXT_ICON_SRC}
        alt={alt}
        className="w-full h-full object-cover object-center select-none"
        draggable={false}
      />
    </span>
  );
}

const WORDMARK_SIZES = {
  sm: 'h-8 w-[84px] rounded-[9px]',
  md: 'h-10 w-[104px] rounded-[12px]',
  lg: 'h-14 w-[148px] rounded-[16px]',
} as const;

export function NextWordmarkBadge({
  size = 'md',
  className = '',
  alt = 'NEXT logo',
}: {
  size?: keyof typeof WORDMARK_SIZES;
  className?: string;
  alt?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden bg-[#324050] ring-1 ring-[#10121B]/12 dark:ring-white/18 shadow-[0_8px_20px_-8px_rgba(16,18,27,0.35)] ${WORDMARK_SIZES[size]} ${className}`}
    >
      <img
        src={NEXT_WORDMARK_SRC}
        alt={alt}
        className="w-full h-full object-cover object-center select-none"
        draggable={false}
      />
    </span>
  );
}
