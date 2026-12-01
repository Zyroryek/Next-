import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Layers, Pencil, Plus, Trash2, Wand2 } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { ModalSheet, SegmentedGlassControl } from '../ui/GlassSurface';
import { NextAppIcon } from '../ui/BrandLogo';
import { generateAiLifePlan } from '../../services/aiService';
import { addDaysIso, formatCurrency, formatShortDate, getTodayIso } from '../../utils/planLogic';
import type { LifePlan, PlanCategory } from '../../types/next';

const EXAMPLE_PROMPTS = [
  'I am relocating to a new city next month for a new role.',
  'Help me prepare to move abroad for my Master’s degree in autumn.',
  'Plan a 10-day family trip through northern Italy with train transfers.',
  'I want to launch an independent weekend coffee and pastry pop-up.',
];

const CATEGORIES: PlanCategory[] = [
  'Relocation',
  'Travel',
  'Career',
  'Education',
  'Business',
  'Finance',
  'Health',
  'Home',
  'Event',
  'Personal',
];

export function PlanGeneratorModal() {
  const {
    planGeneratorOpen,
    planGeneratorSeedPrompt,
    closePlanGenerator,
    addPlan,
    openPlanWorkspace,
    profile,
  } = useNext();

  const [mode, setMode] = useState<'ai' | 'manual'>('ai');
  const [prompt, setPrompt] = useState('');
  const [horizon, setHorizon] = useState('Next 30 days');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draftPlan, setDraftPlan] = useState<LifePlan | null>(null);

  // Manual builder fields
  const [manualTitle, setManualTitle] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualCategory, setManualCategory] = useState<PlanCategory>('Personal');
  const [manualTargetDate, setManualTargetDate] = useState(addDaysIso(getTodayIso(), 30));
  const [manualFirstTask, setManualFirstTask] = useState('');

  useEffect(() => {
    if (planGeneratorOpen) {
      setMode('ai');
      setPrompt(planGeneratorSeedPrompt || '');
      setHorizon('Next 30 days');
      setError('');
      setLoading(false);
      setDraftPlan(null);
      setManualTitle('');
      setManualDesc('');
      setManualCategory('Personal');
      setManualTargetDate(addDaysIso(getTodayIso(), 30));
      setManualFirstTask('');
    }
  }, [planGeneratorOpen, planGeneratorSeedPrompt]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (cleaned.length < 8) {
      setError('Describe your situation in a little more detail (at least 8 characters).');
      return;
    }

    setError('');
    setLoading(true);
    setDraftPlan(null);

    const result = await generateAiLifePlan({
      prompt: cleaned,
      horizon,
      owner: { name: profile.name, email: profile.email },
    });

    setLoading(false);

    if (result.error || !result.plan) {
      setError(result.error || 'Could not generate a plan right now.');
      return;
    }

    setDraftPlan(result.plan);
  }

  function handleSaveDraft() {
    if (!draftPlan) return;
    if (draftPlan.title.trim().length < 2) {
      setError('Plan title cannot be empty.');
      return;
    }
    addPlan(draftPlan);
    closePlanGenerator();
    openPlanWorkspace(draftPlan.id);
  }

  function handleManualCreate(e: React.FormEvent) {
    e.preventDefault();
    const title = manualTitle.trim();
    if (title.length < 3) {
      setError('Please enter a plan title (at least 3 characters).');
      return;
    }
    const today = getTodayIso();
    const id = `plan_manual_${Date.now()}`;
    const ownerDisplayName = profile.name.trim() || 'You';
    const initials =
      ownerDisplayName
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2) || 'YO';

    const firstTaskTitle = manualFirstTask.trim() || `Define milestones for ${title}`;

    const plan: LifePlan = {
      id,
      title,
      description: manualDesc.trim() || 'Custom life plan organized in NEXT.',
      category: manualCategory,
      status: 'active',
      targetDate: manualTargetDate || addDaysIso(today, 30),
      createdAt: today,
      currency: 'USD',
      accentHue: 'violet',
      timelinePhases: [
        {
          id: `${id}_ph1`,
          title: 'Phase 1: Getting Started',
          timeframe: 'Week 1',
          summary: 'Initial preparation and key decisions.',
        },
      ],
      tasks: [
        {
          id: `${id}_t1`,
          title: firstTaskTitle,
          phase: 'Phase 1: Getting Started',
          priority: 'high',
          dueDate: addDaysIso(today, 2),
          completed: false,
          subtasks: [],
        },
      ],
      milestones: [
        {
          id: `${id}_m1`,
          title: 'Target Completion',
          date: manualTargetDate || addDaysIso(today, 30),
          completed: false,
        },
      ],
      documents: [],
      expenses: [],
      reminders: [],
      notes: [],
      collaborators: [
        {
          id: 'collab_owner',
          name: ownerDisplayName,
          email: profile.email.trim(),
          role: 'Owner',
          initials,
          syncStatus: 'local-preview',
        },
      ],
      aiSuggestions: [],
    };

    addPlan(plan);
    closePlanGenerator();
    openPlanWorkspace(plan.id);
  }

  return (
    <ModalSheet
      open={planGeneratorOpen}
      onClose={closePlanGenerator}
      title="Start a new life plan"
      subtitle="Describe any transition, trip, goal, or milestone. NEXT structures it into an editable workspace."
      maxWidthClass="max-w-2xl"
    >
      {/* Mode switcher */}
      {!draftPlan && (
        <div className="mb-6">
          <SegmentedGlassControl
            ariaLabel="Plan creation mode"
            layoutGroupId="plan-generator-mode"
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError('');
            }}
            items={[
              { id: 'ai', label: 'Generate with NEXT AI' },
              { id: 'manual', label: 'Build manually' },
            ]}
          />
        </div>
      )}

      {/* AI Draft Review & Quick Edit State */}
      {draftPlan ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-medium text-[#2E8B6E] dark:text-[#34D399] flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>Plan generated · Review and edit before saving</span>
            </div>
            <button
              type="button"
              onClick={() => setDraftPlan(null)}
              className="text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] hover:text-[#14131A] dark:hover:text-white"
            >
              Start over
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="draft-plan-title" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1">
                Plan title
              </label>
              <input
                id="draft-plan-title"
                type="text"
                value={draftPlan.title}
                onChange={(e) => setDraftPlan({ ...draftPlan, title: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 font-display font-semibold text-base text-[#10121B] dark:text-white focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF]"
              />
            </div>

            <div>
              <label htmlFor="draft-plan-desc" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1">
                Overview
              </label>
              <textarea
                id="draft-plan-desc"
                rows={2}
                value={draftPlan.description}
                onChange={(e) => setDraftPlan({ ...draftPlan, description: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF] resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B5968] dark:text-[#9B99AD] pt-1">
              <span>{draftPlan.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Target {formatShortDate(draftPlan.targetDate)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{draftPlan.tasks.length} tasks</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{draftPlan.documents.length} required docs</span>
              {draftPlan.expenses.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Est. {formatCurrency(draftPlan.expenses.reduce((s, x) => s + x.amount, 0), draftPlan.currency)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-[#14131A]/[0.07] dark:border-white/[0.08] pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-[#14131A] dark:text-white">
                Generated checklist
              </h3>
              <span className="text-xs text-[#5B5968] dark:text-[#9B99AD]">
                You can refine everything in the workspace
              </span>
            </div>
            <ul className="divide-y divide-[#14131A]/[0.06] dark:divide-white/[0.06] max-h-56 overflow-y-auto">
              {draftPlan.tasks.map((task, idx) => (
                <li key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      aria-label={`Edit generated task ${idx + 1}`}
                      value={task.title}
                      onChange={(e) => {
                        const nextTasks = draftPlan.tasks.map((t) =>
                          t.id === task.id ? { ...t, title: e.target.value } : t
                        );
                        setDraftPlan({ ...draftPlan, tasks: nextTasks });
                      }}
                      className="w-full bg-transparent text-sm text-[#14131A] dark:text-[#F4F3F8] focus:outline-none focus:underline"
                    />
                    <p className="text-xs text-[#5B5968] dark:text-[#9B99AD] mt-0.5">
                      {task.phase} · {task.priority} priority · Due {formatShortDate(task.dueDate)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove "${task.title}"`}
                    onClick={() =>
                      setDraftPlan({
                        ...draftPlan,
                        tasks: draftPlan.tasks.filter((t) => t.id !== task.id),
                      })
                    }
                    className="p-2 rounded-lg text-[#5B5968] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#10121B]/[0.07] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={closePlanGenerator}
              className="px-4 py-2.5 rounded-full text-sm font-medium text-[#55586B] dark:text-[#A4A8BE] hover:bg-[#10121B]/[0.05] dark:hover:bg-white/[0.06] transition-colors"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome"
            >
              <span>Save & Open Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : mode === 'ai' ? (
        <form onSubmit={handleGenerate} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="ai-plan-situation"
              className="block text-sm font-medium text-[#14131A] dark:text-[#F4F3F8] mb-1.5"
            >
              What are you preparing for?
            </label>
            <textarea
              id="ai-plan-situation"
              rows={3}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError('');
              }}
              placeholder="Example: I am relocating to a new city next month for a new role and need to sort out housing, onboarding documents, and my moving budget."
              disabled={loading}
              className="w-full px-4 py-3.5 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white placeholder:text-[#8E92A8] focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF] resize-none"
            />
          </div>

          {/* Horizon selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mr-1">
              Target horizon:
            </span>
            {['This week', 'Next 30 days', '2–3 months', '6 months'].map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={loading}
                onClick={() => setHorizon(opt)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  horizon === opt
                    ? 'bg-[#10121B] text-white dark:bg-white dark:text-[#090B12] shadow-sm'
                    : 'bg-[#10121B]/[0.05] dark:bg-white/[0.07] text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Starter situations */}
          {!loading && (
            <div className="pt-1">
              <p className="text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-2.5">
                Try an example situation
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EXAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setPrompt(sample);
                      setError('');
                    }}
                    className="text-left px-4 py-3 rounded-2xl bg-white/70 dark:bg-white/[0.04] border border-[#10121B]/[0.07] dark:border-white/[0.09] text-xs leading-relaxed text-[#383B4D] dark:text-[#C8CCE0] hover:border-[#5752D6]/40 dark:hover:border-[#8C82FF]/45 hover:bg-white/95 dark:hover:bg-white/[0.08] transition-all"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* AI Loading Skeleton */}
          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="glass-pass dot-matrix-subtle rounded-[24px] p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4742B8] dark:text-[#B8C4FF]">
                <NextAppIcon size="sm" alt="NEXT AI" />
                <Wand2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Structuring timeline, checklist, required documents, and budget...</span>
              </div>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-3.5 w-2/3 rounded-full bg-[#3563E9]/20 dark:bg-[#7A9CFF]/25" />
                <div className="h-3 w-full rounded-full bg-[#10121B]/10 dark:bg-white/12" />
                <div className="h-3 w-5/6 rounded-full bg-[#10121B]/10 dark:bg-white/12" />
              </div>
            </div>
          )}

          {/* Validation / API Error Banner */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl p-3.5 bg-rose-500/10 border border-rose-500/20 text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('manual');
                    setManualTitle(prompt.trim().slice(0, 60));
                    setError('');
                  }}
                  className="text-xs font-semibold underline hover:opacity-80"
                >
                  Switch to manual plan builder instead
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closePlanGenerator}
              className="px-4 py-2.5 rounded-full text-sm font-medium text-[#55586B] dark:text-[#A4A8BE] hover:bg-[#10121B]/[0.05] dark:hover:bg-white/[0.06] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4" />
              <span>{loading ? 'Generating plan...' : 'Generate Plan'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleManualCreate} className="space-y-4" noValidate>
          <div>
            <label htmlFor="manual-plan-title" className="block text-sm font-medium text-[#14131A] dark:text-[#F4F3F8] mb-1.5">
              Plan title
            </label>
            <input
              id="manual-plan-title"
              type="text"
              value={manualTitle}
              onChange={(e) => {
                setManualTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Moving to Lisbon in March"
              className="w-full px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white focus:outline-none focus:border-[#6D5BD0]"
            />
          </div>

          <div>
            <label htmlFor="manual-plan-desc" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1.5">
              Description
            </label>
            <textarea
              id="manual-plan-desc"
              rows={2}
              value={manualDesc}
              onChange={(e) => setManualDesc(e.target.value)}
              placeholder="What does a successful outcome look like?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white focus:outline-none focus:border-[#6D5BD0] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="manual-plan-cat" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1.5">
                Category
              </label>
              <select
                id="manual-plan-cat"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as PlanCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-plan-date" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1.5">
                Target date
              </label>
              <input
                id="manual-plan-date"
                type="date"
                value={manualTargetDate}
                onChange={(e) => setManualTargetDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="manual-first-task" className="block text-xs font-medium text-[#5B5968] dark:text-[#9B99AD] mb-1.5">
              First task (optional)
            </label>
            <input
              id="manual-first-task"
              type="text"
              value={manualFirstTask}
              onChange={(e) => setManualFirstTask(e.target.value)}
              placeholder="e.g. Gather visa application documents"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closePlanGenerator}
              className="px-4 py-2.5 rounded-full text-sm font-medium text-[#55586B] dark:text-[#A4A8BE] hover:bg-[#10121B]/[0.05] dark:hover:bg-white/[0.06] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome"
            >
              <Plus className="w-4 h-4" />
              <span>Create Plan</span>
            </button>
          </div>
        </form>
      )}
      <span className="sr-only">
        <Layers className="w-4 h-4" />
        <Pencil className="w-4 h-4" />
      </span>
    </ModalSheet>
  );
}
