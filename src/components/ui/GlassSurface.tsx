import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  Building2,
  CalendarHeart,
  Compass,
  GraduationCap,
  HeartPulse,
  Home,
  Plane,
  User,
  Wallet,
  X,
} from 'lucide-react';
import type { PlanCategory } from '../../types/next';

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: PlanCategory;
  className?: string;
}) {
  switch (category) {
    case 'Relocation':
      return <Compass className={className} />;
    case 'Travel':
      return <Plane className={className} />;
    case 'Career':
      return <Briefcase className={className} />;
    case 'Education':
      return <GraduationCap className={className} />;
    case 'Business':
      return <Building2 className={className} />;
    case 'Finance':
      return <Wallet className={className} />;
    case 'Health':
      return <HeartPulse className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Event':
      return <CalendarHeart className={className} />;
    default:
      return <User className={className} />;
  }
}

export function ProgressBar({
  value,
  tone = 'violet',
  heightClass = 'h-1.5',
}: {
  value: number;
  tone?: 'violet' | 'sage' | 'amber' | 'slate';
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillClass =
    tone === 'sage'
      ? 'bg-gradient-to-r from-[#1E8A68] to-[#34D399]'
      : tone === 'amber'
        ? 'bg-gradient-to-r from-[#C48228] to-[#F59E0B]'
        : tone === 'slate'
          ? 'bg-gradient-to-r from-[#5B6075] to-[#98A0BA]'
          : 'bg-gradient-to-r from-[#4E54E8] via-[#6D63F2] to-[#5B8CFF] dark:from-[#6C72FF] dark:via-[#8C82FF] dark:to-[#66A4FF]';

  return (
    <div
      className={`w-full ${heightClass} rounded-full bg-[#10121B]/[0.08] dark:bg-white/[0.10] overflow-hidden`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`h-full rounded-full ${fillClass}`}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

export function SegmentedGlassControl<T extends string>({
  items,
  value,
  onChange,
  layoutGroupId,
  ariaLabel,
  className = '',
}: {
  items: Array<{ id: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  layoutGroupId: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-1 rounded-full bg-[#10121B]/[0.06] dark:bg-white/[0.08] border border-[#10121B]/[0.06] dark:border-white/[0.09] backdrop-blur-xl max-w-full overflow-x-auto no-scrollbar snap-x ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative min-h-[38px] px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 snap-start active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#5752D6] ${
              active
                ? 'text-[#10121B] dark:text-[#090B12]'
                : 'text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                className="absolute inset-0 rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(16,18,27,0.18)]"
              />
            )}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function MediaCover({
  src,
  alt,
  category,
  accentHue = 'violet',
  className = 'h-36',
}: {
  src?: string;
  alt: string;
  category: PlanCategory;
  accentHue?: 'violet' | 'sage' | 'amber' | 'slate';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const fallbackBg =
    accentHue === 'sage'
      ? 'from-[#D8EDE5] via-[#EBF5F1] to-[#F3F3F7] dark:from-[#0E241E] dark:via-[#0E181B] dark:to-[#0C0E17]'
      : accentHue === 'amber'
        ? 'from-[#EFE2CF] via-[#F7EFE4] to-[#F3F3F7] dark:from-[#261C12] dark:via-[#171413] dark:to-[#0C0E17]'
        : accentHue === 'slate'
          ? 'from-[#DFE2EC] via-[#ECEEF5] to-[#F3F3F7] dark:from-[#161A29] dark:via-[#111420] dark:to-[#0C0E17]'
          : 'from-[#DDDDF8] via-[#ECECFE] to-[#F3F3F7] dark:from-[#171B36] dark:via-[#121426] dark:to-[#0C0E17]';

  if (!src || failed) {
    return (
      <div
        className={`relative w-full ${className} overflow-hidden bg-gradient-to-br ${fallbackBg} dot-matrix-subtle flex items-end justify-between p-5`}
      >
        <div className="text-[#4B4F66] dark:text-[#A4A9C2] flex items-center gap-2 text-xs font-medium">
          <CategoryIcon category={category} className="w-4 h-4" />
          <span>{category}</span>
        </div>
        <div className="w-28 h-28 rounded-full bg-[#3563E9]/15 dark:bg-[#5B8CFF]/20 blur-2xl pointer-events-none" />
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className} overflow-hidden bg-[#E5E6EE] dark:bg-[#101320]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07080F]/70 via-[#07080F]/18 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px bg-white/30 pointer-events-none" />
    </div>
  );
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#05060B]/55 dark:bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className={`relative w-full ${maxWidthClass} max-h-[92dvh] flex flex-col rounded-t-[32px] sm:rounded-[32px] bg-[#F9F9FC]/96 dark:bg-[#0E101B]/95 backdrop-blur-3xl border border-[#10121B]/10 dark:border-white/12 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.55)] overflow-hidden`}
          >
            {/* Optical top specular edge */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-white/25 to-transparent pointer-events-none" />

            {/* Mobile grab handle */}
            <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-[#10121B]/18 dark:bg-white/22" />
            </div>

            <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-[#10121B]/[0.07] dark:border-white/[0.08] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#10121B] dark:text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-sm text-[#55586B] dark:text-[#9CA0B8]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="min-w-[42px] min-h-[42px] -mr-1 -mt-1 flex items-center justify-center rounded-full glass-circle-btn text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#5752D6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 pb-safe flex-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
