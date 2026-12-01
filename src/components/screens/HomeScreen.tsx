import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarPlus,
  CheckCircle2,
  Circle,
  ListTodo,
  MessageSquare,
  Plus,
  Target,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { CategoryIcon, MediaCover, ProgressBar } from '../ui/GlassSurface';
import { NextAppIcon } from '../ui/BrandLogo';
import { calculatePlanProgress, daysUntil, formatShortDate } from '../../utils/planLogic';

const ASK_SUGGESTIONS = [
  'Help me prepare for college',
  'I am moving to another city',
  'Help me organise my upcoming trip',
  'I want to start a business',
  'Help me organise my daily life',
];

const STARTER_BLUEPRINTS = [
  {
    category: 'Relocation' as const,
    title: 'Move to a new city',
    summary: 'Housing checklist, moving timeline, documents, and budget — structured in seconds.',
    prompt: 'I am relocating to a new city in 6 weeks and need a step-by-step plan covering housing, documents, moving logistics, and settling in.',
  },
  {
    category: 'Travel' as const,
    title: 'Plan an upcoming trip',
    summary: 'Bookings, packing list, transit milestones, and travel document reminders in one pass.',
    prompt: 'Help me plan an upcoming 7-day international trip including flights, accommodation, transit bookings, documents, and budget.',
  },
  {
    category: 'Career' as const,
    title: 'Launch a career or project goal',
    summary: 'Break a big ambition into weekly phases, milestones, and focused daily steps.',
    prompt: 'I want to prepare for a major career transition over the next 60 days — help me structure milestones, preparation tasks, and focus priorities.',
  },
];

export function HomeScreen() {
  const {
    profile,
    plans,
    activeLivePlan,
    openPlanWorkspace,
    openPlanGenerator,
    openAskNext,
    openQuickCreate,
    setActiveTab,
    togglePlanTask,
    focusSession,
  } = useNext();

  const [askInput, setAskInput] = useState('');

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const liveProgress = useMemo(
    () => (activeLivePlan ? calculatePlanProgress(activeLivePlan) : null),
    [activeLivePlan]
  );

  const inYourWorldPlans = useMemo(
    () => plans.filter((p) => p.status !== 'completed').slice(0, 3),
    [plans]
  );

  function handleAskSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = askInput.trim();
    if (!cleaned) {
      openAskNext();
      return;
    }
    setAskInput('');
    openAskNext(cleaned);
  }

  return (
    <div className="space-y-9 sm:space-y-14 pb-dock-safe">
      {/* Hero & Spatial Journey Pass Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 lg:gap-9 items-stretch">
        {/* Left: Editorial Display Greeting + Luminous Ask NEXT Surface */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 flex flex-col justify-between gap-6 sm:gap-7 pt-1 sm:pt-2"
        >
          <div className="space-y-3 sm:space-y-4">
            <p className="text-xs sm:text-sm font-medium text-[#55586B] dark:text-[#989DB6] tracking-tight">
              {profile.name.trim()
                ? `${greeting}, ${profile.name.trim().split(/\s+/)[0]}`
                : greeting}{' '}
              · {formattedDate}
            </p>
            <h1 className="font-display text-[2.25rem] sm:text-[3.5rem] lg:text-[4rem] font-extrabold tracking-[-0.045em] leading-[1.03] text-[#10121B] dark:text-white text-balance max-w-xl">
              Make room for what&apos;s next.
            </h1>
            <p className="text-[15px] sm:text-[1.0625rem] text-[#55586B] dark:text-[#9FA5BF] max-w-lg leading-relaxed">
              Your life transitions, daily focus, and AI clarity in one spatial workspace — always surfacing the single right next step.
            </p>
          </div>

          {/* Ask NEXT Optical Command Capsule */}
          <div className="glass-panel rounded-[30px] p-3.5 sm:p-4 space-y-3">
            <form onSubmit={handleAskSubmit} className="flex items-center gap-2.5">
              <NextAppIcon size="lg" alt="NEXT AI" />
              <input
                type="text"
                aria-label="Ask NEXT anything"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder="Ask NEXT what to do next..."
                className="flex-1 bg-transparent text-sm sm:text-[15px] text-[#10121B] dark:text-white placeholder:text-[#7D8299] focus:outline-none min-w-0 py-2"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold btn-monochrome whitespace-nowrap shrink-0"
              >
                Ask NEXT
              </button>
            </form>

            <div className="flex sm:flex-wrap gap-1.5 pt-2.5 border-t border-[#10121B]/[0.06] dark:border-white/[0.08] overflow-x-auto no-scrollbar">
              {ASK_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => openAskNext(suggestion)}
                  className="text-xs px-3.5 py-1.5 rounded-full bg-[#10121B]/[0.04] dark:bg-white/[0.06] text-[#45485A] dark:text-[#C4C9DF] hover:bg-[#10121B]/[0.09] dark:hover:bg-white/[0.12] hover:text-[#10121B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right: Signature Luminous NEXT Live Journey Pass */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex"
        >
          {activeLivePlan && liveProgress ? (
            <div className="glass-pass dot-matrix-subtle w-full rounded-[32px] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
              {/* Top Pass Header */}
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('live')}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#3563E9] dark:text-[#96B8FF] hover:opacity-80"
                  >
                    <NextAppIcon size="xs" alt="" />
                    <span>NEXT Live</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {focusSession.status === 'running' ? 'Focus active' : activeLivePlan.category}
                    </span>
                  </button>
                  <span className="font-mono-tabular text-xs font-medium text-[#55586B] dark:text-[#A9B0CA]">
                    {daysUntil(activeLivePlan.targetDate) >= 0
                      ? `${daysUntil(activeLivePlan.targetDate)}d left`
                      : 'Target passed'}
                  </span>
                </div>

                {/* Dramatic Architectural Scale: Progress Percentage + Title */}
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-xl sm:text-[1.4rem] font-bold tracking-[-0.025em] text-[#10121B] dark:text-white leading-snug">
                      {activeLivePlan.title}
                    </h2>
                    <p className="text-xs text-[#55586B] dark:text-[#A4ABC6] tabular-nums">
                      {liveProgress.completedTasks} of {liveProgress.totalTasks} steps · Target{' '}
                      {formatShortDate(activeLivePlan.targetDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-display text-4xl sm:text-[2.75rem] font-extrabold tracking-[-0.04em] leading-none text-[#10121B] dark:text-white tabular-nums">
                      {liveProgress.percentage}%
                    </span>
                  </div>
                </div>

                <ProgressBar value={liveProgress.percentage} tone="violet" heightClass="h-2" />
              </div>

              {/* Perforated Pass Divider */}
              <div className="relative my-5 flex items-center">
                <span
                  aria-hidden="true"
                  className="-ml-9 w-5 h-5 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-r border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
                <div className="flex-1 border-t border-dashed border-[#10121B]/15 dark:border-white/18 mx-2" />
                <span
                  aria-hidden="true"
                  className="-mr-9 w-5 h-5 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-l border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
              </div>

              {/* Next Upcoming Step + High-Contrast Monochrome CTA */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#55586B] dark:text-[#A4ABC6]">
                    <span className="font-medium">Up next</span>
                    {liveProgress.nextTask && (
                      <span className="font-mono-tabular">
                        Due {formatShortDate(liveProgress.nextTask.dueDate)}
                      </span>
                    )}
                  </div>

                  {liveProgress.nextTask ? (
                    <button
                      type="button"
                      onClick={() => togglePlanTask(activeLivePlan.id, liveProgress.nextTask!.id)}
                      aria-label={`Complete next step: ${liveProgress.nextTask.title}`}
                      className="w-full flex items-center gap-3 text-left group py-1"
                    >
                      <Circle className="w-5 h-5 shrink-0 text-[#3563E9] dark:text-[#8BB0FF] group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-semibold text-[#10121B] dark:text-white group-hover:text-[#3563E9] dark:group-hover:text-[#B4CEFF] transition-colors line-clamp-2">
                        {liveProgress.nextTask.title}
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-sm font-medium text-[#1E8A68] dark:text-[#34D399]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>All steps in this journey are complete.</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openPlanWorkspace(activeLivePlan.id)}
                    className="flex-1 inline-flex items-center justify-between px-5 py-3 rounded-full text-xs sm:text-sm font-semibold btn-monochrome"
                  >
                    <span>Open workspace</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('live')}
                    className="px-4 py-3 rounded-full text-xs font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.10] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.16] transition-colors whitespace-nowrap"
                  >
                    Live view
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-pass dot-matrix-subtle w-full rounded-[32px] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#3563E9] dark:text-[#96B8FF]">
                    <NextAppIcon size="xs" alt="" />
                    <span>NEXT Live</span>
                    <span aria-hidden="true">·</span>
                    <span>Ready</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-medium text-[#55586B] dark:text-[#A9B0CA]">
                    Day 1
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-xl sm:text-[1.45rem] font-bold tracking-[-0.025em] text-[#10121B] dark:text-white leading-snug">
                    Your Journey Pass awaits
                  </h2>
                  <p className="text-sm text-[#55586B] dark:text-[#A4ABC6] leading-relaxed">
                    Start your first life plan and NEXT will pin live progress, approaching milestones, and your single next step right here.
                  </p>
                </div>
              </div>

              {/* Perforated Pass Divider */}
              <div className="relative my-5 flex items-center">
                <span
                  aria-hidden="true"
                  className="-ml-9 w-5 h-5 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-r border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
                <div className="flex-1 border-t border-dashed border-[#10121B]/15 dark:border-white/18 mx-2" />
                <span
                  aria-hidden="true"
                  className="-mr-9 w-5 h-5 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-l border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openPlanGenerator()}
                  className="flex-1 inline-flex items-center justify-between px-5 py-3 rounded-full text-xs sm:text-sm font-semibold btn-monochrome whitespace-nowrap"
                >
                  <span>Start a new plan</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className="px-4 py-3 rounded-full text-xs font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.10] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.16] transition-colors whitespace-nowrap"
                >
                  Daily focus
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </section>

      {/* Spatial Quick Actions — Unified Floating Glass Command Ribbon (No Generic Dashboard Boxes) */}
      <section aria-label="Quick actions">
        <div className="glass-panel rounded-[28px] p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1">
          {[
            {
              label: 'Start a new plan',
              sub: 'AI or manual roadmap',
              Icon: Plus,
              onClick: () => openPlanGenerator(),
            },
            {
              label: 'Organise my day',
              sub: 'Daily focus space',
              Icon: Target,
              onClick: () => setActiveTab('focus'),
            },
            {
              label: 'Add a task',
              sub: 'Quick capture',
              Icon: ListTodo,
              onClick: () => openQuickCreate('task'),
            },
            {
              label: 'Ask NEXT',
              sub: 'Context-aware guide',
              Icon: MessageSquare,
              onClick: () => openAskNext(),
            },
            {
              label: 'Create an event',
              sub: 'Schedule a time',
              Icon: CalendarPlus,
              onClick: () => openQuickCreate('event'),
            },
          ].map(({ label, sub, Icon, onClick }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={onClick}
              className="group rounded-[22px] px-4 py-3.5 text-left flex items-center gap-3.5 hover:bg-[#10121B]/[0.045] dark:hover:bg-white/[0.07] active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-[#5752D6]"
            >
              <div className="w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center shrink-0 text-[#10121B] dark:text-white group-hover:scale-105 transition-transform">
                <Icon className="w-[17px] h-[17px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#10121B] dark:text-white leading-tight truncate">
                  {label}
                </p>
                <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5 truncate">{sub}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* In Your World — Spatial Editorial Plan Deck */}
      <section aria-label="In Your World" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.03em] text-[#10121B] dark:text-white">
              In Your World
            </h2>
            <p className="text-sm text-[#55586B] dark:text-[#989DB6] mt-0.5">
              Active chapters, progress, and approaching milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3563E9] dark:text-[#8BB0FF] hover:opacity-80 whitespace-nowrap py-2"
          >
            <span>See all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {inYourWorldPlans.length === 0 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {STARTER_BLUEPRINTS.map((starter) => (
                <button
                  key={starter.title}
                  type="button"
                  onClick={() => openPlanGenerator(starter.prompt)}
                  className="group glass-panel rounded-[28px] p-6 text-left flex flex-col justify-between gap-5 hover:-translate-y-1 active:scale-[0.985] transition-all focus-visible:outline-2 focus-visible:outline-[#5752D6]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3563E9] dark:text-[#8BB0FF]">
                        <CategoryIcon category={starter.category} className="w-3.5 h-3.5" />
                        <span>{starter.category}</span>
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#7D8299] group-hover:text-[#10121B] dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#10121B] dark:text-white leading-snug">
                      {starter.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#55586B] dark:text-[#989DB6] leading-relaxed">
                      {starter.summary}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10121B] dark:text-white">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Start with NEXT AI</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {inYourWorldPlans.map((plan) => {
              const prog = calculatePlanProgress(plan);
              return (
                <article
                  key={plan.id}
                  className="group glass-panel rounded-[30px] overflow-hidden flex flex-col justify-between hover:-translate-y-1.5 active:scale-[0.985]"
                >
                  <button
                    type="button"
                    onClick={() => openPlanWorkspace(plan.id)}
                    className="text-left flex flex-col flex-1 w-full focus-visible:outline-2 focus-visible:outline-[#5752D6]"
                  >
                    <div className="relative">
                      <MediaCover
                        src={plan.coverImage}
                        alt={plan.title}
                        category={plan.category}
                        accentHue={plan.accentHue}
                        className="h-44"
                      />
                      <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between text-white">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                          <CategoryIcon category={plan.category} className="w-3.5 h-3.5" />
                          <span>{plan.category}</span>
                        </span>
                        <span className="font-mono-tabular text-sm font-bold text-white">
                          {prog.percentage}%
                        </span>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#10121B] dark:text-white leading-snug group-hover:text-[#3563E9] dark:group-hover:text-[#96B8FF] transition-colors">
                          {plan.title}
                        </h3>
                        <p className="text-xs text-[#55586B] dark:text-[#989DB6] tabular-nums">
                          {prog.completedTasks} of {prog.totalTasks} steps · Target {formatShortDate(plan.targetDate)}
                        </p>
                      </div>

                      <div className="space-y-3">
                        <ProgressBar value={prog.percentage} tone={plan.accentHue} />
                        <p className="text-xs text-[#55586B] dark:text-[#989DB6] line-clamp-1">
                          {prog.nextMilestone
                            ? `Milestone: ${prog.nextMilestone.title} · ${formatShortDate(prog.nextMilestone.date)}`
                            : prog.nextTask
                              ? `Next: ${prog.nextTask.title}`
                              : 'All milestones reached'}
                        </p>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
