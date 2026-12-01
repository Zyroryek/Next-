import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  Smartphone,
  Sparkles,
  Target,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import {
  ProgressBar,
  SegmentedGlassControl,
} from '../ui/GlassSurface';
import { NextAppIcon, NextWordmarkBadge } from '../ui/BrandLogo';
import {
  calculatePlanProgress,
  daysUntil,
  formatDuration,
  formatShortDate,
} from '../../utils/planLogic';

export function NextLiveScreen() {
  const {
    plans,
    activeLivePlan,
    setActiveLivePlanId,
    togglePlanTask,
    openPlanWorkspace,
    openPlanGenerator,
    openAskNext,
    setActiveTab,
    focusSession,
    startFocusTimer,
    pauseFocusTimer,
  } = useNext();

  const [surfacePlatform, setSurfacePlatform] = useState<'ios' | 'android'>('ios');

  const progress = useMemo(
    () => (activeLivePlan ? calculatePlanProgress(activeLivePlan) : null),
    [activeLivePlan]
  );

  const selectablePlans = useMemo(
    () => plans.filter((p) => p.status !== 'completed'),
    [plans]
  );

  const remainingTasks = useMemo(
    () => (activeLivePlan ? activeLivePlan.tasks.filter((t) => !t.completed) : []),
    [activeLivePlan]
  );

  const isTimerActive = focusSession.status === 'running' || focusSession.status === 'paused';

  return (
    <div className="space-y-8 sm:space-y-9 pb-dock-safe">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 sm:pt-2">
        <div>
          <h1 className="font-display text-[1.95rem] sm:text-[2.6rem] font-extrabold tracking-[-0.04em] leading-none text-[#10121B] dark:text-white">
            NEXT Live
          </h1>
          <p className="text-sm text-[#55586B] dark:text-[#989DB6] mt-2">
            Real-time journey pass and focus sync — architected for native lock screen live surfaces.
          </p>
        </div>

        {selectablePlans.length > 0 && (
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <label htmlFor="live-plan-picker" className="text-xs font-medium text-[#55586B] dark:text-[#989DB6] whitespace-nowrap">
              Tracking:
            </label>
            <select
              id="live-plan-picker"
              value={activeLivePlan?.id || ''}
              onChange={(e) => setActiveLivePlanId(e.target.value)}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-full bg-white/80 dark:bg-[#131624] border border-[#10121B]/12 dark:border-white/12 text-sm font-medium text-[#10121B] dark:text-white sm:max-w-[270px] min-w-0"
            >
              {selectablePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {activeLivePlan && progress ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left 7 cols: Full-Scale Luminous Journey Pass + Dotted Step Rail */}
          <section className="lg:col-span-7 space-y-6">
            <div className="glass-pass dot-matrix-subtle rounded-[32px] p-6 sm:p-8 overflow-hidden">
              {/* Top Journey Meta */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#3563E9] dark:text-[#96B8FF]">
                  <NextAppIcon size="sm" alt="" />
                  <span>Active Journey Pass</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeLivePlan.category}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#55586B] dark:text-[#A9B0CA]">
                    {daysUntil(activeLivePlan.targetDate) >= 0
                      ? `${daysUntil(activeLivePlan.targetDate)} days remaining`
                      : 'Target reached'}
                  </span>
                  <NextWordmarkBadge size="sm" alt="NEXT" className="hidden sm:inline-flex" />
                </div>
              </div>

              {/* Architectural Route-Inspired Journey Header */}
              <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2 max-w-xl">
                  <h2 className="font-display text-2xl sm:text-[2rem] font-extrabold tracking-[-0.035em] leading-tight text-[#10121B] dark:text-white">
                    {activeLivePlan.title}
                  </h2>
                  <p className="text-sm text-[#55586B] dark:text-[#A4ABC6] leading-relaxed">
                    {activeLivePlan.description}
                  </p>
                </div>
                <div className="shrink-0 sm:text-right">
                  <span className="font-display text-5xl font-extrabold tracking-[-0.045em] leading-none text-[#10121B] dark:text-white tabular-nums">
                    {progress.percentage}%
                  </span>
                  <p className="text-xs text-[#55586B] dark:text-[#A4ABC6] mt-1 tabular-nums">
                    {progress.completedTasks} of {progress.totalTasks} done
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <ProgressBar value={progress.percentage} tone="violet" heightClass="h-2.5" />
              </div>

              {/* Perforated Pass Divider */}
              <div className="relative my-6 flex items-center">
                <span
                  aria-hidden="true"
                  className="-ml-11 w-6 h-6 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-r border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
                <div className="flex-1 border-t border-dashed border-[#10121B]/15 dark:border-white/18 mx-2" />
                <span
                  aria-hidden="true"
                  className="-mr-11 w-6 h-6 rounded-full bg-[#F3F3F7] dark:bg-[#05060B] border-l border-[#5752D6]/15 dark:border-[#8AA8FF]/20 shrink-0"
                />
              </div>

              {/* Pass Detail Columns + Actions */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-6">
                <div>
                  <p className="text-[11px] font-medium text-[#55586B] dark:text-[#989DB6]">
                    Next milestone
                  </p>
                  <p className="text-sm font-semibold text-[#10121B] dark:text-white mt-0.5 line-clamp-1">
                    {progress.nextMilestone ? progress.nextMilestone.title : 'Target Completion'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#55586B] dark:text-[#989DB6]">
                    Target date
                  </p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#10121B] dark:text-white mt-0.5">
                    {formatShortDate(activeLivePlan.targetDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#55586B] dark:text-[#989DB6]">
                    Remaining steps
                  </p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#10121B] dark:text-white mt-0.5">
                    {remainingTasks.length} open
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openPlanWorkspace(activeLivePlan.id)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-semibold btn-monochrome whitespace-nowrap"
                >
                  <span>Open Plan Workspace</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openAskNext(
                      `I am viewing "${activeLivePlan.title}" in NEXT Live. What should I finish right now?`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-xs sm:text-sm font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.11] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.18] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#3563E9] dark:text-[#96B8FF]" />
                  <span>Guide Next Step</span>
                </button>
              </div>
            </div>

            {/* Live Focus Sync Capsule */}
            <div className="glass-panel rounded-[26px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full glass-circle-btn text-[#3563E9] dark:text-[#96B8FF] flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                    {isTimerActive ? 'Live focus timer' : 'Focus session ready'}
                  </p>
                  <p className="text-sm font-semibold text-[#10121B] dark:text-white truncate">
                    {focusSession.focusedTaskTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono-tabular text-xl font-bold text-[#10121B] dark:text-white">
                  {formatDuration(focusSession.remainingSeconds)}
                </span>
                {focusSession.status === 'running' ? (
                  <button
                    type="button"
                    onClick={pauseFocusTimer}
                    aria-label="Pause live focus session"
                    className="px-4 py-2 rounded-full btn-monochrome text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startFocusTimer}
                    aria-label="Start live focus session"
                    className="px-4 py-2 rounded-full btn-monochrome text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{focusSession.status === 'paused' ? 'Resume' : 'Start'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className="text-xs font-semibold text-[#3563E9] dark:text-[#8BB0FF] hover:opacity-80"
                >
                  Full timer
                </button>
              </div>
            </div>

            {/* Remaining Steps — Vertical Dotted Rail */}
            <div className="glass-panel rounded-[30px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#10121B] dark:text-white">
                  Remaining Steps
                </h3>
                <span className="font-mono-tabular text-xs text-[#55586B] dark:text-[#989DB6]">
                  {remainingTasks.length} left
                </span>
              </div>

              {remainingTasks.length === 0 ? (
                <div className="py-4 flex items-center gap-2 text-sm font-medium text-[#1E8A68] dark:text-[#34D399]">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Every step in this live journey is complete.</span>
                </div>
              ) : (
                <ul className="space-y-1">
                  {remainingTasks.map((task, idx) => (
                    <li key={task.id} className="relative flex items-start gap-4 pb-4 last:pb-0">
                      <div className="relative flex flex-col items-center self-stretch pt-0.5">
                        <button
                          type="button"
                          onClick={() => togglePlanTask(activeLivePlan.id, task.id)}
                          aria-label={`Complete "${task.title}"`}
                          className="text-[#3563E9] dark:text-[#8BB0FF] hover:scale-110 transition-transform"
                        >
                          <Circle className="w-5 h-5" />
                        </button>
                        {idx < remainingTasks.length - 1 && (
                          <span className="w-px flex-1 border-l border-dashed border-[#10121B]/16 dark:border-white/16 mt-1.5" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pb-3 border-b border-[#10121B]/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#10121B] dark:text-white truncate">
                            {task.title}
                          </p>
                          <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">
                            {task.phase}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#55586B] dark:text-[#989DB6] shrink-0">
                          {formatShortDate(task.dueDate)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Right 5 cols: Native Mobile Live Surface Preview */}
          <aside className="lg:col-span-5 glass-panel rounded-[32px] p-6 space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#3563E9] dark:text-[#8BB0FF]" />
                <h2 className="font-display text-base font-bold text-[#10121B] dark:text-white">
                  Native Surface Preview
                </h2>
              </div>

              <SegmentedGlassControl
                items={[
                  { id: 'ios', label: 'iOS' },
                  { id: 'android', label: 'Android' },
                ]}
                value={surfacePlatform}
                onChange={setSurfacePlatform}
                layoutGroupId="live-platform-pill"
                ariaLabel="Preview native platform surface"
              />
            </div>

            {surfacePlatform === 'ios' ? (
              <div className="space-y-5">
                {/* iOS Dynamic Island Compact Pill */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#55586B] dark:text-[#989DB6]">
                    Dynamic Island (supported iPhones · ActivityKit)
                  </p>
                  <div className="mx-auto max-w-[290px] rounded-full bg-[#05060B] text-white px-3.5 py-2 flex items-center justify-between gap-3 border border-white/14 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.6)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <NextAppIcon size="xs" alt="NEXT" className="rounded-full" />
                      <span className="text-xs font-semibold truncate">{activeLivePlan.title}</span>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#34D399] shrink-0">
                      {isTimerActive ? formatDuration(focusSession.remainingSeconds) : `${progress.percentage}%`}
                    </span>
                  </div>
                </div>

                {/* iOS Lock Screen Live Activity */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#55586B] dark:text-[#989DB6]">
                    Lock Screen Live Activity
                  </p>
                  <div className="rounded-[26px] bg-gradient-to-br from-[#12162A] via-[#0B0D18] to-[#080911] text-white p-5 space-y-3.5 border border-white/14 shadow-[0_22px_48px_-14px_rgba(12,26,86,0.55)]">
                    <div className="flex items-center justify-between text-[11px] text-[#9FA7C4]">
                      <span className="inline-flex items-center gap-2">
                        <NextAppIcon size="sm" alt="NEXT" />
                        <span className="font-display font-extrabold tracking-tight text-white">NEXT</span>
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#8BB0FF]">
                        {progress.percentage}% complete
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold leading-snug">{activeLivePlan.title}</p>
                      <p className="text-xs text-[#A4ABC6] mt-1 truncate">
                        Next: {progress.nextTask ? progress.nextTask.title : 'All tasks finished'}
                      </p>
                    </div>
                    <ProgressBar value={progress.percentage} tone="violet" heightClass="h-1.5" />
                  </div>
                </div>

                <p className="text-xs text-[#55586B] dark:text-[#989DB6] leading-relaxed">
                  Architected to feed <span className="font-semibold text-[#10121B] dark:text-white">ActivityKit</span> content state on iOS for Lock Screen Live Activities and Dynamic Island on supported hardware.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#55586B] dark:text-[#989DB6]">
                    Ongoing Notification & Android Live Updates
                  </p>
                  <div className="rounded-[26px] bg-gradient-to-br from-[#121922] via-[#0E1119] to-[#090B12] text-white p-5 space-y-3.5 border border-white/14 shadow-[0_22px_48px_-14px_rgba(0,0,0,0.65)]">
                    <div className="flex items-center justify-between text-[11px] text-[#9EA6C0]">
                      <span className="inline-flex items-center gap-2">
                        <NextAppIcon size="xs" alt="NEXT" />
                        <span>NEXT · Ongoing journey</span>
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#34D399]">
                        {isTimerActive ? formatDuration(focusSession.remainingSeconds) : `${progress.completedTasks}/${progress.totalTasks}`}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold">{activeLivePlan.title}</p>
                      <p className="text-xs text-[#A4ABC6] mt-1 truncate">
                        Up next: {progress.nextTask ? progress.nextTask.title : 'Journey completed'}
                      </p>
                    </div>
                    <ProgressBar value={progress.percentage} tone="sage" heightClass="h-1.5" />
                    <div className="flex items-center gap-5 pt-1 text-xs font-semibold text-[#8BB0FF]">
                      <span>Mark Done</span>
                      <span>Open NEXT</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#55586B] dark:text-[#989DB6] leading-relaxed">
                  Uses native Android <span className="font-semibold text-[#10121B] dark:text-white">Ongoing Notifications</span>, supported Android Live Updates surfaces, and home-screen widgets — with graceful fallbacks across Android versions.
                </p>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <section className="lg:col-span-7 glass-pass dot-matrix-subtle rounded-[32px] p-7 sm:p-9 space-y-6">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#3563E9] dark:text-[#96B8FF]">
              <NextAppIcon size="sm" alt="" />
              <span>NEXT Live</span>
              <span aria-hidden="true">·</span>
              <span>Standing by</span>
            </div>
            <div className="space-y-2.5 max-w-lg">
              <h2 className="font-display text-2xl sm:text-[1.9rem] font-extrabold tracking-[-0.035em] leading-tight text-[#10121B] dark:text-white">
                Pin your first live journey
              </h2>
              <p className="text-sm text-[#55586B] dark:text-[#A4ABC6] leading-relaxed">
                Create a life plan and NEXT Live will keep your progress, countdown, and immediate next action front and center — synced with your daily focus session.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openPlanGenerator()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold btn-monochrome"
              >
                <Plus className="w-4 h-4" />
                <span>Start a New Plan</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('focus')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.11] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.18] transition-colors"
              >
                <Target className="w-4 h-4" />
                <span>Open Focus Timer</span>
              </button>
            </div>
          </section>

          <aside className="lg:col-span-5 glass-panel rounded-[30px] p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full glass-circle-btn text-[#3563E9] dark:text-[#96B8FF] flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                  {isTimerActive ? 'Live focus timer' : 'Focus session ready'}
                </p>
                <p className="text-sm font-semibold text-[#10121B] dark:text-white truncate">
                  {focusSession.focusedTaskTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#10121B]/[0.07] dark:border-white/[0.08]">
              <span className="font-mono-tabular text-2xl font-bold text-[#10121B] dark:text-white">
                {formatDuration(focusSession.remainingSeconds)}
              </span>
              <div className="flex items-center gap-2.5">
                {focusSession.status === 'running' ? (
                  <button
                    type="button"
                    onClick={pauseFocusTimer}
                    aria-label="Pause live focus session"
                    className="px-4 py-2 rounded-full btn-monochrome text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startFocusTimer}
                    aria-label="Start live focus session"
                    className="px-4 py-2 rounded-full btn-monochrome text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{focusSession.status === 'paused' ? 'Resume' : 'Start'}</span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
      <span className="sr-only">
        <ArrowRight className="w-4 h-4" />
      </span>
    </div>
  );
}
