import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Bell, CheckCircle2, Moon, Plus, Sun } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { daysUntil, formatShortDate } from '../../utils/planLogic';
import { NextWordmarkBadge } from '../ui/BrandLogo';
import { UserAvatar } from '../ui/UserAvatar';

export function TopBar() {
  const {
    activeTab,
    setActiveTab,
    plans,
    profile,
    preferences,
    toggleTheme,
    openPlanGenerator,
    openPlanWorkspace,
  } = useNext();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  const upcomingAlerts = useMemo(() => {
    const items: Array<{ id: string; title: string; planTitle: string; planId: string; date: string; delta: number }> = [];
    for (const plan of plans) {
      if (plan.status === 'completed') continue;
      for (const rem of plan.reminders) {
        if (rem.done) continue;
        items.push({
          id: rem.id,
          title: rem.title,
          planTitle: plan.title,
          planId: plan.id,
          date: rem.date,
          delta: daysUntil(rem.date),
        });
      }
      for (const task of plan.tasks) {
        if (task.completed) continue;
        const delta = daysUntil(task.dueDate);
        if (delta <= 2) {
          items.push({
            id: task.id,
            title: task.title,
            planTitle: plan.title,
            planId: plan.id,
            date: task.dueDate,
            delta,
          });
        }
      }
    }
    return items.sort((a, b) => a.delta - b.delta).slice(0, 6);
  }, [plans]);

  const navLinks: Array<{ id: typeof activeTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'plans', label: 'Plans' },
    { id: 'focus', label: 'Focus' },
    { id: 'live', label: 'NEXT Live' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <header className="sticky top-0 z-30 md:static mobile-top-glass border-b border-[#10121B]/[0.06] dark:border-white/[0.07] md:border-b-0 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-safe pb-2.5 md:pt-6 md:pb-2">
      <div className="flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Wordmark Logo */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          aria-label="NEXT"
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#5752D6] rounded-xl hover:opacity-95 active:scale-[0.97] transition-all"
        >
          <NextWordmarkBadge size="md" alt="NEXT" />
        </button>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav
          aria-label="Primary desktop navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setActiveTab(link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#5752D6] rounded ${
                  isActive
                    ? 'text-[#10121B] dark:text-white font-semibold'
                    : 'text-[#55586B] dark:text-[#989DB6] hover:text-[#10121B] dark:hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#5752D6] to-[#3563E9] dark:from-[#8C82FF] dark:to-[#5B8CFF]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Circular Frosted Utility Controls + High-Contrast Spatial CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openPlanGenerator()}
            aria-label="New Plan"
            className="sm:hidden min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full btn-monochrome"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-w-[42px] min-h-[42px] sm:w-11 sm:h-11 flex items-center justify-center rounded-full glass-circle-btn text-[#45485A] dark:text-[#B8BDD4] active:scale-[0.95]"
          >
            {preferences.theme === 'dark' ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Open notifications"
              aria-expanded={notifOpen}
              className="relative min-w-[42px] min-h-[42px] sm:w-11 sm:h-11 flex items-center justify-center rounded-full glass-circle-btn text-[#45485A] dark:text-[#B8BDD4] active:scale-[0.95]"
            >
              <Bell className="w-[17px] h-[17px]" />
              {upcomingAlerts.length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#3563E9] dark:bg-[#66A4FF]" />
              )}
            </button>

            {notifOpen && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[calc(4.4rem+env(safe-area-inset-top))] sm:top-auto sm:mt-2.5 sm:w-96 rounded-[26px] glass-panel p-4 z-50">
                <div className="flex items-center justify-between pb-3 border-b border-[#10121B]/[0.07] dark:border-white/[0.08]">
                  <span className="font-display text-sm font-semibold text-[#10121B] dark:text-white">
                    Upcoming Attention
                  </span>
                  <span className="font-mono-tabular text-xs text-[#55586B] dark:text-[#989DB6]">
                    {upcomingAlerts.length} items
                  </span>
                </div>
                {upcomingAlerts.length === 0 ? (
                  <div className="py-8 text-center text-sm text-[#55586B] dark:text-[#989DB6]">
                    <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-[#1E8A68] dark:text-[#34D399]" />
                    All caught up for now.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#10121B]/[0.06] dark:divide-white/[0.07] max-h-72 overflow-y-auto overscroll-contain">
                    {upcomingAlerts.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            openPlanWorkspace(item.planId);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left py-3 hover:bg-[#10121B]/[0.03] dark:hover:bg-white/[0.05] active:bg-[#10121B]/[0.06] rounded-xl px-2.5 transition-colors"
                        >
                          <p className="text-sm font-medium text-[#10121B] dark:text-white line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">
                            {item.planTitle} · {item.delta < 0 ? 'Overdue' : item.delta === 0 ? 'Due today' : formatShortDate(item.date)}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-label={profile.name.trim() ? `Open profile for ${profile.name}` : 'Open profile'}
            className="min-w-[42px] min-h-[42px] w-[42px] h-[42px] sm:w-11 sm:h-11 rounded-full overflow-hidden ring-1 ring-[#10121B]/12 dark:ring-white/20 shrink-0 hover:scale-[1.03] active:scale-[0.95] transition-transform focus-visible:outline-2 focus-visible:outline-[#5752D6]"
          >
            <UserAvatar
              name={profile.name}
              avatarUrl={profile.avatarUrl}
              textSizeClass="text-xs"
              iconSizeClass="w-4 h-4"
            />
          </button>

          <button
            type="button"
            onClick={() => openPlanGenerator()}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Plan</span>
          </button>
        </div>
      </div>
      </div>
    </header>
  );
}
