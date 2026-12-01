import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { ProgressBar, SegmentedGlassControl } from '../ui/GlassSurface';
import {
  classifyTaskBucket,
  formatDuration,
  formatShortDate,
  getTodayIso,
  type TaskBucket,
} from '../../utils/planLogic';
import type { TaskPriority } from '../../types/next';

interface UnifiedFocusItem {
  id: string;
  source: 'standalone' | 'plan';
  planId?: string;
  planTitle?: string;
  title: string;
  priority: TaskPriority;
  dueDate: string;
  dueTime?: string;
  isEvent?: boolean;
  completed: boolean;
  bucket: TaskBucket;
}

const TIMER_PRESETS = [15, 25, 45, 60];

export function FocusScreen() {
  const {
    plans,
    standaloneTasks,
    togglePlanTask,
    toggleStandaloneTask,
    addStandaloneTask,
    updateStandaloneTask,
    deleteStandaloneTask,
    focusSession,
    setFocusDuration,
    setFocusTask,
    startFocusTimer,
    pauseFocusTimer,
    resetFocusTimer,
    openPlanWorkspace,
  } = useNext();

  const [bucketFilter, setBucketFilter] = useState<TaskBucket>('today');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('medium');
  const [quickDue, setQuickDue] = useState(getTodayIso());
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editError, setEditError] = useState('');

  const todayIso = getTodayIso();

  const unifiedTasks = useMemo<UnifiedFocusItem[]>(() => {
    const items: UnifiedFocusItem[] = [];

    for (const st of standaloneTasks) {
      const linkedPlan = st.linkedPlanId ? plans.find((p) => p.id === st.linkedPlanId) : undefined;
      items.push({
        id: st.id,
        source: 'standalone',
        planId: linkedPlan?.id,
        planTitle: linkedPlan?.title,
        title: st.title,
        priority: st.priority,
        dueDate: st.dueDate,
        dueTime: st.dueTime,
        isEvent: st.isEvent,
        completed: st.completed,
        bucket: classifyTaskBucket(st, todayIso),
      });
    }

    for (const plan of plans) {
      if (plan.status === 'completed') continue;
      for (const task of plan.tasks) {
        items.push({
          id: task.id,
          source: 'plan',
          planId: plan.id,
          planTitle: plan.title,
          title: task.title,
          priority: task.priority,
          dueDate: task.dueDate,
          completed: task.completed,
          bucket: classifyTaskBucket(task, todayIso),
        });
      }
    }

    const priorityWeight: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    return items.sort((a, b) => {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return priorityWeight[a.priority] - priorityWeight[b.priority];
    });
  }, [plans, standaloneTasks, todayIso]);

  const bucketCounts = useMemo(() => {
    const counts: Record<TaskBucket, number> = { today: 0, upcoming: 0, overdue: 0, completed: 0 };
    for (const item of unifiedTasks) {
      counts[item.bucket] += 1;
    }
    return counts;
  }, [unifiedTasks]);

  const filterTabItems = useMemo(
    () => [
      { id: 'today' as TaskBucket, label: `Today (${bucketCounts.today})` },
      { id: 'upcoming' as TaskBucket, label: `Upcoming (${bucketCounts.upcoming})` },
      { id: 'overdue' as TaskBucket, label: `Overdue (${bucketCounts.overdue})` },
      { id: 'completed' as TaskBucket, label: `Completed (${bucketCounts.completed})` },
    ],
    [bucketCounts]
  );

  const visibleTasks = useMemo(
    () => unifiedTasks.filter((item) => item.bucket === bucketFilter),
    [unifiedTasks, bucketFilter]
  );

  const dailyTotal = bucketCounts.today + bucketCounts.completed;
  const dailyPercent = dailyTotal === 0 ? 0 : Math.round((bucketCounts.completed / dailyTotal) * 100);

  const totalDurationSec = focusSession.durationMinutes * 60;
  const sessionProgressPct =
    totalDurationSec === 0
      ? 0
      : Math.round(((totalDurationSec - focusSession.remainingSeconds) / totalDurationSec) * 100);

  const ringRadius = 90;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - sessionProgressPct / 100);

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = quickTitle.trim();
    if (cleaned.length < 2) {
      setFormError('Enter a task title (at least 2 characters).');
      return;
    }
    addStandaloneTask({
      title: cleaned,
      priority: quickPriority,
      dueDate: quickDue || todayIso,
      completed: false,
    });
    setQuickTitle('');
    setFormError('');
  }

  function handleToggle(item: UnifiedFocusItem) {
    if (item.source === 'standalone') {
      toggleStandaloneTask(item.id);
    } else if (item.planId) {
      togglePlanTask(item.planId, item.id);
    }
  }

  return (
    <div className="space-y-8 sm:space-y-9 pb-dock-safe">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 sm:pt-2">
        <div>
          <h1 className="font-display text-[1.95rem] sm:text-[2.6rem] font-extrabold tracking-[-0.04em] leading-none text-[#10121B] dark:text-white">
            Focus
          </h1>
          <p className="text-sm text-[#55586B] dark:text-[#989DB6] mt-2 tabular-nums">
            {bucketCounts.today} due today · {bucketCounts.overdue} overdue · {bucketCounts.completed} completed
          </p>
        </div>

        <div className="sm:w-64 space-y-2">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[#55586B] dark:text-[#989DB6] font-medium">Daily momentum</span>
            <span className="font-mono-tabular text-sm font-bold text-[#10121B] dark:text-white">
              {dailyPercent}%
            </span>
          </div>
          <ProgressBar value={dailyPercent} tone="sage" heightClass="h-2" />
        </div>
      </div>

      {/* Main Spatial 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Task Sequence Engine */}
        <section className="lg:col-span-7 glass-panel rounded-[32px] p-5 sm:p-7 space-y-6">
          <SegmentedGlassControl
            items={filterTabItems}
            value={bucketFilter}
            onChange={setBucketFilter}
            layoutGroupId="focus-bucket-pill"
            ariaLabel="Filter focus tasks"
            className="w-full sm:w-auto"
          />

          {/* Inline Task Creator */}
          <form onSubmit={handleQuickAdd} className="space-y-2" noValidate>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Add a daily focus task"
                value={quickTitle}
                onChange={(e) => {
                  setQuickTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Capture a task for today or later..."
                className="flex-1 px-4 py-2.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#7D8299] focus:outline-none focus:border-[#3563E9] dark:focus:border-[#66A4FF]"
              />
              <div className="flex items-center gap-2 min-w-0">
                <select
                  aria-label="Priority"
                  value={quickPriority}
                  onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
                  className="w-[104px] sm:w-auto shrink-0 px-3 py-2.5 rounded-full bg-white/80 dark:bg-[#131624] border border-[#10121B]/10 dark:border-white/10 text-xs text-[#10121B] dark:text-white min-h-[44px]"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <input
                  type="date"
                  aria-label="Due date"
                  value={quickDue}
                  onChange={(e) => setQuickDue(e.target.value)}
                  className="flex-1 sm:flex-initial min-w-0 px-3 py-2.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/10 dark:border-white/10 text-xs text-[#10121B] dark:text-white min-h-[44px]"
                />
                <button
                  type="submit"
                  aria-label="Add focus task"
                  className="min-w-[44px] min-h-[44px] px-3.5 sm:px-4 rounded-full btn-monochrome text-xs font-semibold flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add</span>
                </button>
              </div>
            </div>
            {formError && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 pl-2">
                {formError}
              </p>
            )}
          </form>

          {/* Task List */}
          {visibleTasks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-base font-bold text-[#10121B] dark:text-white">
                {bucketFilter === 'overdue'
                  ? 'Nothing overdue'
                  : bucketFilter === 'today'
                    ? 'Today’s list is clear'
                    : 'No items in this view'}
              </p>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                Capture a focus step above or start a session on an active life plan.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#10121B]/[0.06] dark:divide-white/[0.07]">
              {visibleTasks.map((item) => {
                const isEditing = editingId === item.id && item.source === 'standalone';
                const isFocused = focusSession.focusedTaskId === item.id;
                const priorityLabelClass =
                  item.priority === 'high'
                    ? 'text-rose-600 dark:text-rose-400'
                    : item.priority === 'medium'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-[#55586B] dark:text-[#989DB6]';

                return (
                  <li key={`${item.source}_${item.id}`} className="py-4 flex items-start justify-between gap-3">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editTitle.trim().length < 2) {
                            setEditError('Enter at least 2 characters.');
                            return;
                          }
                          updateStandaloneTask(item.id, { title: editTitle.trim() });
                          setEditingId(null);
                          setEditError('');
                        }}
                        className="flex-1 space-y-1.5"
                        noValidate
                      >
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <input
                            type="text"
                            aria-label="Edit focus task title"
                            value={editTitle}
                            onChange={(e) => {
                              setEditTitle(e.target.value);
                              if (editError) setEditError('');
                            }}
                            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-full bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/15 dark:border-white/15 text-sm text-[#10121B] dark:text-white"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-full btn-monochrome text-xs font-semibold min-h-[38px]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditError('');
                              }}
                              className="px-3 py-2 rounded-full text-xs font-medium text-[#55586B] dark:text-[#989DB6] hover:text-[#10121B] dark:hover:text-white min-h-[38px]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                        {editError && (
                          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 pl-2">
                            {editError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <>
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => handleToggle(item)}
                            aria-label={`${item.completed ? 'Mark incomplete' : 'Complete'} "${item.title}"`}
                            className="mt-0.5 shrink-0"
                          >
                            {item.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-[#1E8A68] dark:text-[#34D399]" />
                            ) : (
                              <Circle className="w-5 h-5 text-[#7D8299] hover:text-[#3563E9] dark:hover:text-[#8BB0FF] transition-colors" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold ${
                                item.completed
                                  ? 'line-through text-[#7D8299]'
                                  : 'text-[#10121B] dark:text-white'
                              }`}
                            >
                              {item.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#55586B] dark:text-[#989DB6] mt-1">
                              <span className={`capitalize font-medium ${priorityLabelClass}`}>
                                {item.priority} priority
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">
                                {formatShortDate(item.dueDate)}
                                {item.dueTime ? ` at ${item.dueTime}` : ''}
                              </span>
                              {item.isEvent && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Event</span>
                                </>
                              )}
                              {item.planTitle && item.planId && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={() => openPlanWorkspace(item.planId!)}
                                    className="text-[#3563E9] dark:text-[#8BB0FF] hover:underline"
                                  >
                                    {item.planTitle}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!item.completed && (
                            <button
                              type="button"
                              onClick={() => setFocusTask(item.title, item.id)}
                              aria-label={`Set focus timer to "${item.title}"`}
                              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                isFocused
                                  ? 'bg-[#3563E9]/14 dark:bg-[#66A4FF]/20 text-[#3563E9] dark:text-[#B4CEFF]'
                                  : 'text-[#55586B] dark:text-[#989DB6] hover:bg-[#10121B]/[0.05] dark:hover:bg-white/[0.08]'
                              }`}
                            >
                              {isFocused ? 'Focusing' : 'Focus'}
                            </button>
                          )}
                          {item.source === 'standalone' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditTitle(item.title);
                                }}
                                aria-label={`Edit "${item.title}"`}
                                className="p-2 rounded-full text-[#7D8299] hover:text-[#10121B] dark:hover:text-white"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteStandaloneTask(item.id)}
                                aria-label={`Delete "${item.title}"`}
                                className="p-2 rounded-full text-[#7D8299] hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Luminous Spatial Focus Dial */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="glass-pass dot-matrix-subtle rounded-[32px] p-6 sm:p-7 flex flex-col items-center text-center space-y-6 overflow-hidden">
            <div className="w-full flex items-center justify-between text-xs text-[#55586B] dark:text-[#A4ABC6]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#3563E9] dark:text-[#96B8FF]">
                <Target className="w-3.5 h-3.5" />
                <span>Focus Session</span>
              </span>
              <span className="capitalize font-mono-tabular font-medium">{focusSession.status}</span>
            </div>

            {/* Duration Presets */}
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#10121B]/[0.06] dark:bg-white/[0.08]">
              {TIMER_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setFocusDuration(mins)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono-tabular font-semibold transition-all ${
                    focusSession.durationMinutes === mins
                      ? 'bg-white text-[#10121B] shadow-sm'
                      : 'text-[#55586B] dark:text-[#A4ABC6] hover:text-[#10121B] dark:hover:text-white'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            {/* Luminous Circular Progress Dial */}
            <div className="relative w-56 h-56 flex items-center justify-center">
              <div
                aria-hidden="true"
                className={`absolute inset-6 rounded-full bg-gradient-to-tr from-[#3563E9]/20 via-[#8C82FF]/15 to-transparent blur-2xl transition-opacity duration-700 ${
                  focusSession.status === 'running' ? 'opacity-100' : 'opacity-45'
                }`}
              />
              <svg className="w-full h-full -rotate-90 relative z-10" viewBox="0 0 200 200" aria-hidden="true">
                <defs>
                  <linearGradient id="next-focus-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5B8CFF" />
                    <stop offset="100%" stopColor="#8C82FF" />
                  </linearGradient>
                </defs>
                <circle
                  cx="100"
                  cy="100"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-[#10121B]/[0.08] dark:text-white/[0.10]"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#next-focus-ring)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center">
                <span
                  data-testid="focus-timer-readout"
                  className="font-mono-tabular text-[2.9rem] font-semibold tracking-[-0.04em] text-[#10121B] dark:text-white leading-none"
                >
                  {formatDuration(focusSession.remainingSeconds)}
                </span>
                <span className="text-xs text-[#55586B] dark:text-[#A4ABC6] mt-2 tabular-nums">
                  {sessionProgressPct}% complete
                </span>
              </div>
            </div>

            <div className="max-w-xs space-y-1">
              <p className="text-[11px] font-medium text-[#55586B] dark:text-[#989DB6]">
                Currently focused on
              </p>
              <p className="text-sm font-semibold text-[#10121B] dark:text-white line-clamp-2">
                {focusSession.focusedTaskTitle || 'Deep work block'}
              </p>
            </div>

            {/* High-Contrast Monochrome Spatial Controls */}
            <div className="flex items-center justify-center gap-2.5 w-full pt-1">
              {focusSession.status === 'running' ? (
                <button
                  type="button"
                  onClick={pauseFocusTimer}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full btn-monochrome text-sm font-semibold"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startFocusTimer}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full btn-monochrome text-sm font-semibold"
                >
                  <Play className="w-4 h-4" />
                  <span>{focusSession.status === 'paused' ? 'Resume' : 'Start Focus'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetFocusTimer}
                aria-label="Reset focus timer"
                className="w-12 h-12 rounded-full glass-circle-btn text-[#10121B] dark:text-white flex items-center justify-center shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Daily Completion Metrics */}
          <div className="glass-panel rounded-[28px] p-5 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="font-display text-2xl font-extrabold text-[#10121B] dark:text-white tabular-nums">
                {focusSession.completedSessionsToday}
              </p>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">Sessions</p>
            </div>
            <div className="border-x border-[#10121B]/[0.07] dark:border-white/[0.08]">
              <p className="font-display text-2xl font-extrabold text-[#10121B] dark:text-white tabular-nums">
                {focusSession.focusedMinutesToday}m
              </p>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">Focused</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-[#1E8A68] dark:text-[#34D399] tabular-nums">
                {bucketCounts.completed}
              </p>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">Done</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
