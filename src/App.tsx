import React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { NextProvider, useNext } from './context/NextContext';
import { TopBar } from './components/navigation/TopBar';
import { FloatingDock } from './components/navigation/FloatingDock';
import { HomeScreen } from './components/screens/HomeScreen';
import { PlansScreen } from './components/screens/PlansScreen';
import { PlanDetailWorkspace } from './components/screens/PlanDetailWorkspace';
import { FocusScreen } from './components/screens/FocusScreen';
import { NextLiveScreen } from './components/screens/NextLiveScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { PlanGeneratorModal } from './components/modals/PlanGeneratorModal';
import { AskNextDrawer } from './components/modals/AskNextDrawer';
import { QuickCreateModal } from './components/modals/QuickCreateModal';
import { WelcomeOnboardingModal } from './components/modals/WelcomeOnboardingModal';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

function NextShell() {
  const { activeTab, selectedPlanId, plans, toast } = useNext();

  const selectedPlan = selectedPlanId ? plans.find((p) => p.id === selectedPlanId) ?? null : null;
  const viewKey = selectedPlan ? `plan_${selectedPlan.id}` : activeTab;

  return (
    <div className="min-h-[100dvh] ambient-canvas flex flex-col">
      <TopBar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 8, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.995 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {selectedPlan ? (
              <PlanDetailWorkspace plan={selectedPlan} />
            ) : activeTab === 'home' ? (
              <HomeScreen />
            ) : activeTab === 'plans' ? (
              <PlansScreen />
            ) : activeTab === 'focus' ? (
              <FocusScreen />
            ) : activeTab === 'live' ? (
              <NextLiveScreen />
            ) : (
              <ProfileScreen />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <FloatingDock />

      {/* Modals & Conversational Drawer */}
      <WelcomeOnboardingModal />
      <PlanGeneratorModal />
      <AskNextDrawer />
      <QuickCreateModal />

      {/* Subtle Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed bottom-toast-safe left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full text-xs font-semibold shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45)] border border-white/15 dark:border-[#10121B]/10 bg-[#10121B]/95 text-white dark:bg-white/95 dark:text-[#090B12] backdrop-blur-2xl whitespace-nowrap max-w-[90vw] truncate"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <NextProvider>
          <NextShell />
        </NextProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
