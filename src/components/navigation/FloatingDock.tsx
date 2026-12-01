import React from 'react';
import { motion } from 'motion/react';
import { Home, Layers, Radio, Target, User } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import type { NavTab } from '../../types/next';

const DOCK_ITEMS: Array<{
  id: NavTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'plans', label: 'Plans', Icon: Layers },
  { id: 'focus', label: 'Focus', Icon: Target },
  { id: 'live', label: 'NEXT Live', Icon: Radio },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function FloatingDock() {
  const { activeTab, setActiveTab, selectedPlanId, focusSession } = useNext();

  function handleTabPress(id: NavTab) {
    if (activeTab === id && !selectedPlanId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveTab(id);
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none flex justify-center px-3 pb-safe pt-2">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto glass-dock rounded-[30px] sm:rounded-full p-1.5 grid grid-cols-5 sm:flex sm:items-center gap-0.5 sm:gap-1 w-full max-w-[392px] sm:w-auto sm:max-w-none"
      >
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const isLiveRunning = id === 'live' && focusSession.status === 'running';

          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => handleTabPress(id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
              className={`relative min-h-[52px] sm:min-h-[48px] px-1.5 sm:px-4.5 rounded-[24px] sm:rounded-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#5752D6] ${
                isActive
                  ? 'text-[#10121B] dark:text-[#090B12]'
                  : 'text-[#55586B] dark:text-[#989DB6] hover:text-[#10121B] dark:hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="next-dock-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-[24px] sm:rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(16,18,27,0.22)] dark:bg-white dark:shadow-[0_6px_22px_-6px_rgba(91,140,255,0.45)]"
                />
              )}

              <span className="relative z-10 flex items-center justify-center">
                <Icon
                  className={`w-[19px] h-[19px] sm:w-[18px] sm:h-[18px] transition-transform duration-150 ${
                    isActive ? 'text-[#10121B] dark:text-[#090B12] scale-105' : ''
                  }`}
                />
                {isLiveRunning && (
                  <span
                    className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#1E8A68] dark:bg-[#34D399]"
                    aria-hidden="true"
                  />
                )}
              </span>

              <span className="relative z-10 text-[10px] sm:text-xs font-semibold tracking-tight whitespace-nowrap leading-none">
                {label}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
}
