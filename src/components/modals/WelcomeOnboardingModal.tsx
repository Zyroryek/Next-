import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Moon, Sun } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { NextAppIcon, NextWordmarkBadge } from '../ui/BrandLogo';
import type { ThemeMode } from '../../types/next';

export function WelcomeOnboardingModal() {
  const { onboardingCompleted, completeOnboarding, preferences, setTheme } = useNext();
  const [displayName, setDisplayName] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(preferences.theme);

  const shouldBypass =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const open = !onboardingCompleted && !shouldBypass;

  useEffect(() => {
    setSelectedTheme(preferences.theme);
  }, [preferences.theme]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  function handleSelectTheme(mode: ThemeMode) {
    setSelectedTheme(mode);
    setTheme(mode);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    completeOnboarding({ name: displayName.trim(), theme: selectedTheme });
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-next-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-[#05060B]/60 dark:bg-black/78 backdrop-blur-lg"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 w-full sm:max-w-lg rounded-t-[32px] sm:rounded-[34px] glass-panel border border-white/55 dark:border-white/14 overflow-hidden shadow-[0_40px_90px_-18px_rgba(0,0,0,0.5)] pb-[env(safe-area-inset-bottom)] sm:pb-0"
          >
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden flex justify-center pt-3 pb-1">
              <span className="w-10 h-1 rounded-full bg-[#10121B]/18 dark:bg-white/22" />
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              {/* Brand Header */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <NextAppIcon size="lg" alt="NEXT" />
                    <NextWordmarkBadge size="sm" alt="NEXT" />
                  </div>
                  <button
                    type="button"
                    onClick={() => completeOnboarding({ theme: selectedTheme })}
                    className="text-xs font-medium text-[#55586B] dark:text-[#989DB6] hover:text-[#10121B] dark:hover:text-white px-2.5 py-1.5 rounded-full transition-colors"
                  >
                    Skip for now
                  </button>
                </div>

                <div className="space-y-2">
                  <h1
                    id="welcome-next-title"
                    className="font-display text-2xl sm:text-[1.85rem] font-extrabold tracking-[-0.035em] leading-tight text-[#10121B] dark:text-white"
                  >
                    Know what to do next.
                  </h1>
                  <p className="text-sm text-[#55586B] dark:text-[#9FA5BF] leading-relaxed">
                    Your personal space for life transitions, daily focus, and AI clarity — completely private on your device.
                  </p>
                </div>
              </div>

              {/* Optional Name Input */}
              <div className="space-y-2">
                <label
                  htmlFor="onboarding-name"
                  className="block text-xs font-semibold text-[#45485A] dark:text-[#C4C9DF]"
                >
                  What should NEXT call you?
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  autoComplete="given-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your first name (optional)"
                  className="w-full px-4 py-3 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/14 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] focus:outline-none focus:border-[#3563E9] dark:focus:border-[#66A4FF]"
                />
              </div>

              {/* Theme Choice */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#45485A] dark:text-[#C4C9DF]">
                  Choose your atmosphere
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectTheme('light')}
                    aria-pressed={selectedTheme === 'light'}
                    className={`p-3 rounded-[20px] border text-left transition-all flex items-center justify-between gap-2 ${
                      selectedTheme === 'light'
                        ? 'border-[#3563E9] ring-2 ring-[#3563E9]/20 bg-white/90 dark:bg-white/[0.10]'
                        : 'border-[#10121B]/10 dark:border-white/10 bg-white/45 dark:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#EFEFFF] to-[#E6F4EE] border border-[#10121B]/10 flex items-center justify-center shrink-0">
                        <Sun className="w-4 h-4 text-[#3563E9]" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#10121B] dark:text-white">Light Pearl</p>
                        <p className="text-[11px] text-[#55586B] dark:text-[#989DB6]">Calm alabaster</p>
                      </div>
                    </div>
                    {selectedTheme === 'light' && <Check className="w-4 h-4 text-[#3563E9] shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTheme('dark')}
                    aria-pressed={selectedTheme === 'dark'}
                    className={`p-3 rounded-[20px] border text-left transition-all flex items-center justify-between gap-2 ${
                      selectedTheme === 'dark'
                        ? 'border-[#66A4FF] ring-2 ring-[#66A4FF]/25 bg-white/85 dark:bg-white/[0.10]'
                        : 'border-[#10121B]/10 dark:border-white/10 bg-white/45 dark:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#16204B] to-[#05060B] border border-white/15 flex items-center justify-center shrink-0">
                        <Moon className="w-4 h-4 text-[#8BB0FF]" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#10121B] dark:text-white">Midnight</p>
                        <p className="text-[11px] text-[#55586B] dark:text-[#989DB6]">Deep obsidian</p>
                      </div>
                    </div>
                    {selectedTheme === 'dark' && <Check className="w-4 h-4 text-[#66A4FF] shrink-0" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full btn-monochrome text-sm font-semibold"
              >
                <span>Enter NEXT</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
