import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  FileText,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { CategoryIcon, MediaCover, ModalSheet, ProgressBar, SegmentedGlassControl } from '../ui/GlassSurface';
import {
  addDaysIso,
  calculatePlanProgress,
  daysUntil,
  formatCurrency,
  formatShortDate,
  getTodayIso,
  validateDocumentUpload,
} from '../../utils/planLogic';
import { fetchPlanAiSuggestions } from '../../services/aiService';
import type { LifePlan, PlanDocument, TaskPriority } from '../../types/next';

type WorkspaceTab =
  | 'overview'
  | 'checklist'
  | 'timeline'
  | 'dates'
  | 'documents'
  | 'notes'
  | 'shared'
  | 'suggestions';

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'dates', label: 'Dates & Budget' },
  { id: 'documents', label: 'Documents' },
  { id: 'notes', label: 'Notes' },
  { id: 'shared', label: 'Shared' },
  { id: 'suggestions', label: 'AI Suggestions' },
];

export function PlanDetailWorkspace({ plan }: { plan: LifePlan }) {
  const {
    closePlanWorkspace,
    updatePlan,
    deletePlan,
    activeLivePlanId,
    setActiveLivePlanId,
    togglePlanTask,
    addPlanTask,
    updatePlanTask,
    deletePlanTask,
    reorderPlanTasks,
    toggleSubtask,
    addSubtask,
    deleteSubtask,
    addPlanMilestone,
    togglePlanMilestone,
    deletePlanMilestone,
    addPlanExpense,
    togglePlanExpensePaid,
    deletePlanExpense,
    addPlanReminder,
    togglePlanReminder,
    deletePlanReminder,
    addPlanDocument,
    updatePlanDocument,
    deletePlanDocument,
    addPlanNote,
    updatePlanNote,
    deletePlanNote,
    inviteCollaborator,
    removeCollaborator,
    openAskNext,
    showToast,
  } = useNext();

  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [confirmDeletePlan, setConfirmDeletePlan] = useState(false);
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerTitle, setHeaderTitle] = useState(plan.title);
  const [headerDesc, setHeaderDesc] = useState(plan.description);
  const [headerTarget, setHeaderTarget] = useState(plan.targetDate);

  // New task form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPhase, setNewTaskPhase] = useState(plan.timelinePhases[0]?.title || 'General');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskDue, setNewTaskDue] = useState(addDaysIso(getTodayIso(), 3));
  const [taskError, setTaskError] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskDraft, setEditTaskDraft] = useState({ title: '', dueDate: '', priority: 'medium' as TaskPriority });
  const [editTaskError, setEditTaskError] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtaskError, setSubtaskError] = useState('');

  // Dates, expenses, reminders forms
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(addDaysIso(getTodayIso(), 10));
  const [msError, setMsError] = useState('');
  const [expLabel, setExpLabel] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('General');
  const [expError, setExpError] = useState('');
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState(addDaysIso(getTodayIso(), 2));
  const [remError, setRemError] = useState('');

  // Documents
  const [uploadError, setUploadError] = useState('');
  const [docCategory, setDocCategory] = useState('General');
  const [docTaskId, setDocTaskId] = useState('');
  const [previewDoc, setPreviewDoc] = useState<PlanDocument | null>(null);

  // Notes
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteError, setNoteError] = useState('');

  // Collaborators
  const [collabName, setCollabName] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabRole, setCollabRole] = useState<'Collaborator' | 'Viewer'>('Collaborator');
  const [collabError, setCollabError] = useState('');

  // AI Suggestions
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState('');

  const progress = useMemo(() => calculatePlanProgress(plan), [plan]);
  const isLive = activeLivePlanId === plan.id;

  function saveHeaderEdits(e: React.FormEvent) {
    e.preventDefault();
    if (headerTitle.trim().length < 3) {
      showToast('Plan title must be at least 3 characters.', 'error');
      return;
    }
    updatePlan(plan.id, (p) => ({
      ...p,
      title: headerTitle.trim(),
      description: headerDesc.trim(),
      targetDate: headerTarget || p.targetDate,
    }));
    setEditingHeader(false);
    showToast('Plan details updated.', 'success');
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = newTaskTitle.trim();
    if (clean.length < 2) {
      setTaskError('Enter a task title before adding.');
      return;
    }
    addPlanTask(plan.id, {
      title: clean,
      phase: newTaskPhase || 'General',
      priority: newTaskPriority,
      dueDate: newTaskDue || getTodayIso(),
      completed: false,
      subtasks: [],
    });
    setNewTaskTitle('');
    setTaskError('');
    showToast('Task added to checklist.', 'success');
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateDocumentUpload({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!validation.valid) {
      setUploadError(validation.error || 'Invalid file.');
      return;
    }
    setUploadError('');

    const isImage = file.type.startsWith('image/');
    const isText = file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.csv');

    if (isImage && file.size <= 1.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        addPlanDocument(plan.id, {
          name: file.name,
          category: docCategory,
          sizeBytes: file.size,
          mimeType: file.type,
          uploadedAt: getTodayIso(),
          linkedTaskId: docTaskId || undefined,
          status: 'attached',
          previewDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        });
      };
      reader.readAsDataURL(file);
    } else if (isText && file.size <= 300_000) {
      const reader = new FileReader();
      reader.onload = () => {
        addPlanDocument(plan.id, {
          name: file.name,
          category: docCategory,
          sizeBytes: file.size,
          mimeType: file.type || 'text/plain',
          uploadedAt: getTodayIso(),
          linkedTaskId: docTaskId || undefined,
          status: 'attached',
          textPreview: typeof reader.result === 'string' ? reader.result.slice(0, 4000) : undefined,
        });
      };
      reader.readAsText(file);
    } else {
      addPlanDocument(plan.id, {
        name: file.name,
        category: docCategory,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        uploadedAt: getTodayIso(),
        linkedTaskId: docTaskId || undefined,
        status: 'attached',
      });
    }
  }

  async function handleRefreshSuggestions() {
    setLoadingSuggestions(true);
    setSuggestionsError('');
    const result = await fetchPlanAiSuggestions(plan);
    setLoadingSuggestions(false);
    if (result.error || !result.suggestions) {
      setSuggestionsError(result.error || 'Could not load AI suggestions.');
      return;
    }
    updatePlan(plan.id, (p) => ({ ...p, aiSuggestions: result.suggestions! }));
    showToast('Fresh NEXT AI suggestions ready.', 'success');
  }

  const priorityTextClass = (priority: TaskPriority) =>
    priority === 'high'
      ? 'text-rose-600 dark:text-rose-400'
      : priority === 'medium'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-[#5B5968] dark:text-[#9E9CB2]';

  return (
    <div className="space-y-6 pb-dock-safe">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={closePlanWorkspace}
          className="inline-flex items-center gap-2.5 text-sm font-medium text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white transition-colors group min-h-[42px]"
        >
          <span className="w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </span>
          <span>Back to Plans</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveLivePlanId(plan.id)}
            className={`inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
              isLive
                ? 'bg-[#3563E9]/14 dark:bg-[#5B8CFF]/22 text-[#2E54C8] dark:text-[#B4C8FF] border border-[#3563E9]/25 dark:border-[#5B8CFF]/30'
                : 'glass-panel text-[#383B4D] dark:text-[#D6DAE8] hover:text-[#10121B] dark:hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{isLive ? 'Pinned in NEXT Live' : 'Track in NEXT Live'}</span>
          </button>

          <button
            type="button"
            onClick={() => openAskNext(`Help me figure out the smartest next step for my plan "${plan.title}".`)}
            className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold glass-panel text-[#10121B] dark:text-white hover:border-[#5752D6]/40 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4B56E8] dark:text-[#8CA8FF]" />
            <span>Ask NEXT</span>
          </button>

          {confirmDeletePlan ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => deletePlan(plan.id)}
                className="px-3.5 min-h-[42px] rounded-full text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors whitespace-nowrap"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeletePlan(false)}
                className="px-3 min-h-[42px] rounded-full text-xs font-medium glass-panel text-[#55586B] dark:text-[#A4A8BE] whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeletePlan(true)}
              aria-label={`Delete plan ${plan.title}`}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full glass-circle-btn text-[#55586B] dark:text-[#A4A8BE] hover:text-rose-600 dark:hover:text-rose-400"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Plan Summary Banner */}
      <section className="glass-pass dot-matrix-subtle rounded-[34px] overflow-hidden">
        <div className="relative">
          <MediaCover
            src={plan.coverImage}
            alt={plan.title}
            category={plan.category}
            accentHue={plan.accentHue}
            className="h-44 sm:h-52"
          />
          <div className="absolute inset-x-6 bottom-4 flex items-center justify-between gap-3 pointer-events-none">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-white/95 drop-shadow-sm">
              <CategoryIcon category={plan.category} className="w-3.5 h-3.5" />
              <span>{plan.category}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{plan.status}</span>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-white/90 drop-shadow-sm">
              Target {formatShortDate(plan.targetDate)}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {editingHeader ? (
            <form onSubmit={saveHeaderEdits} className="space-y-3.5">
              <input
                type="text"
                aria-label="Edit plan title"
                value={headerTitle}
                onChange={(e) => setHeaderTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-[#10121B]/15 dark:border-white/15 font-display text-xl font-bold text-[#10121B] dark:text-white"
              />
              <textarea
                rows={2}
                aria-label="Edit plan description"
                value={headerDesc}
                onChange={(e) => setHeaderDesc(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-[#10121B]/15 dark:border-white/15 text-sm text-[#10121B] dark:text-white resize-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="edit-target-date" className="text-xs text-[#55586B] dark:text-[#9CA0B8]">
                    Target date:
                  </label>
                  <input
                    id="edit-target-date"
                    type="date"
                    value={headerTarget}
                    onChange={(e) => setHeaderTarget(e.target.value)}
                    className="px-3.5 py-2 rounded-xl bg-white/85 dark:bg-white/[0.06] border border-[#10121B]/15 dark:border-white/15 text-xs text-[#10121B] dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingHeader(false)}
                    className="px-4 py-2 rounded-full text-xs font-medium text-[#55586B] dark:text-[#A4A8BE]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full text-xs font-semibold btn-monochrome"
                  >
                    Save changes
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#55586B] dark:text-[#9CA0B8]">
                  <span className="tabular-nums">
                    {daysUntil(plan.targetDate) >= 0
                      ? `${daysUntil(plan.targetDate)} days remaining`
                      : 'Target date passed'}
                  </span>
                  {progress.totalEstimatedBudget > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatCurrency(progress.paidBudget, plan.currency)} /{' '}
                        {formatCurrency(progress.totalEstimatedBudget, plan.currency)} paid
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-start gap-3">
                  <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#10121B] dark:text-white leading-[1.1]">
                    {plan.title}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderTitle(plan.title);
                      setHeaderDesc(plan.description);
                      setHeaderTarget(plan.targetDate);
                      setEditingHeader(true);
                    }}
                    aria-label="Edit plan title and description"
                    className="w-9 h-9 mt-0.5 rounded-full glass-circle-btn flex items-center justify-center text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm sm:text-[15px] text-[#55586B] dark:text-[#A4A8BE] leading-relaxed">
                  {plan.description}
                </p>
              </div>

              <div className="lg:w-80 shrink-0 space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] tabular-nums">
                    {progress.completedTasks} of {progress.totalTasks} steps complete
                  </span>
                  <span className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight text-[#10121B] dark:text-white leading-none">
                    {progress.percentage}%
                  </span>
                </div>
                <ProgressBar value={progress.percentage} tone={plan.accentHue} heightClass="h-2.5" />
              </div>
            </div>
          )}

          {/* Workspace Sub-Navigation Tabs */}
          <div className="pt-4 border-t border-[#10121B]/[0.08] dark:border-white/[0.09]">
            <SegmentedGlassControl
              ariaLabel="Plan workspace sections"
              layoutGroupId="workspace-section-tabs"
              value={tab}
              onChange={(next) => setTab(next)}
              items={TABS}
            />
          </div>
        </div>
      </section>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel rounded-[26px] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
                Immediate Next Steps
              </h2>
              <button
                type="button"
                onClick={() => setTab('checklist')}
                className="text-xs font-semibold text-[#6D5BD0] dark:text-[#B4A7FF]"
              >
                Full checklist
              </button>
            </div>

            {plan.tasks.filter((t) => !t.completed).length === 0 ? (
              <div className="py-6 text-sm text-[#2E8B6E] dark:text-[#34D399] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                <span>Every task in this plan is complete.</span>
              </div>
            ) : (
              <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
                {plan.tasks
                  .filter((t) => !t.completed)
                  .slice(0, 4)
                  .map((task) => (
                    <li key={task.id} className="py-3.5 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => togglePlanTask(plan.id, task.id)}
                        aria-label={`Complete "${task.title}"`}
                        className="flex items-start gap-3 text-left flex-1 min-w-0 group"
                      >
                        <Circle className="w-5 h-5 mt-0.5 shrink-0 text-[#6D5BD0] dark:text-[#9D8CFF] group-hover:scale-110 transition-transform" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#14131A] dark:text-[#F4F3F8]">
                            {task.title}
                          </p>
                          <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-0.5">
                            {task.phase} · <span className={`capitalize ${priorityTextClass(task.priority)}`}>{task.priority}</span> · Due{' '}
                            <span className="font-mono-tabular">{formatShortDate(task.dueDate)}</span>
                            {task.dependsOn ? ` · After "${task.dependsOn}"` : ''}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#14131A] dark:text-white">
                  Key Reminders
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('dates')}
                  className="text-xs font-semibold text-[#6D5BD0] dark:text-[#B4A7FF]"
                >
                  Manage
                </button>
              </div>
              {plan.reminders.length === 0 ? (
                <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2]">No reminders yet.</p>
              ) : (
                <ul className="divide-y divide-[#14131A]/[0.06] dark:divide-white/[0.06]">
                  {plan.reminders.map((rem) => (
                    <li key={rem.id} className="py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => togglePlanReminder(plan.id, rem.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                      >
                        {rem.done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#2E8B6E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#848294] shrink-0" />
                        )}
                        <span
                          className={`text-sm truncate ${
                            rem.done ? 'line-through text-[#848294]' : 'text-[#14131A] dark:text-[#F4F3F8]'
                          }`}
                        >
                          {rem.title}
                        </span>
                      </button>
                      <span className="font-mono-tabular text-xs text-[#5B5968] dark:text-[#9E9CB2] shrink-0">
                        {formatShortDate(rem.date)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#14131A] dark:text-white">
                At a Glance
              </h2>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">Documents</p>
                  <p className="font-mono-tabular text-lg font-semibold text-[#14131A] dark:text-white mt-0.5">
                    {plan.documents.filter((d) => d.status === 'attached').length}/{plan.documents.length} ready
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">Milestones</p>
                  <p className="font-mono-tabular text-lg font-semibold text-[#14131A] dark:text-white mt-0.5">
                    {plan.milestones.filter((m) => m.completed).length}/{plan.milestones.length} hit
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">Notes</p>
                  <p className="font-mono-tabular text-lg font-semibold text-[#14131A] dark:text-white mt-0.5">
                    {plan.notes.length} saved
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">People</p>
                  <p className="font-mono-tabular text-lg font-semibold text-[#14131A] dark:text-white mt-0.5">
                    {plan.collaborators.length} member{plan.collaborators.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHECKLIST (Full CRUD + Reorder + Subtasks + Assignee) */}
      {tab === 'checklist' && (
        <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-6">
          <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start" noValidate>
            <div className="md:col-span-5">
              <input
                type="text"
                aria-label="New task title"
                value={newTaskTitle}
                onChange={(e) => {
                  setNewTaskTitle(e.target.value);
                  if (taskError) setTaskError('');
                }}
                placeholder="Add a new step to this plan..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
              />
              {taskError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                  {taskError}
                </p>
              )}
            </div>
            <div className="md:col-span-2">
              <select
                aria-label="New task phase"
                value={newTaskPhase}
                onChange={(e) => setNewTaskPhase(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
              >
                {plan.timelinePhases.length > 0 ? (
                  plan.timelinePhases.map((ph) => (
                    <option key={ph.id} value={ph.title}>
                      {ph.title}
                    </option>
                  ))
                ) : (
                  <option value="General">General</option>
                )}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                aria-label="New task priority"
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <input
                type="date"
                aria-label="New task due date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
              />
            </div>
            <div className="md:col-span-1">
              <button
                type="submit"
                aria-label="Add task"
                className="w-full min-h-[42px] rounded-full btn-monochrome text-sm font-semibold flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {plan.tasks.length === 0 ? (
            <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2] py-6 text-center">
              No tasks yet. Add your first step above.
            </p>
          ) : (
            <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
              {plan.tasks.map((task, idx) => {
                const isExpanded = expandedTaskId === task.id;
                const isEditing = editingTaskId === task.id;
                const assignee = plan.collaborators.find((c) => c.id === task.assigneeId);

                return (
                  <li key={task.id} className="py-4 space-y-3">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editTaskDraft.title.trim().length < 2) {
                            setEditTaskError('Task title must be at least 2 characters.');
                            return;
                          }
                          updatePlanTask(plan.id, task.id, {
                            title: editTaskDraft.title.trim(),
                            dueDate: editTaskDraft.dueDate || task.dueDate,
                            priority: editTaskDraft.priority,
                          });
                          setEditTaskError('');
                          setEditingTaskId(null);
                        }}
                        className="space-y-2"
                        noValidate
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            aria-label="Edit task title"
                            value={editTaskDraft.title}
                            onChange={(e) => {
                              setEditTaskDraft({ ...editTaskDraft, title: e.target.value });
                              if (editTaskError) setEditTaskError('');
                            }}
                            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-white/80 dark:bg-white/[0.06] border border-[#14131A]/15 dark:border-white/15 text-sm text-[#14131A] dark:text-white"
                          />
                          <input
                            type="date"
                            aria-label="Edit task due date"
                            value={editTaskDraft.dueDate}
                            onChange={(e) => setEditTaskDraft({ ...editTaskDraft, dueDate: e.target.value })}
                            className="px-3 py-2 rounded-lg bg-white/80 dark:bg-white/[0.06] border border-[#14131A]/15 dark:border-white/15 text-xs text-[#14131A] dark:text-white"
                          />
                          <select
                            aria-label="Edit task priority"
                            value={editTaskDraft.priority}
                            onChange={(e) =>
                              setEditTaskDraft({ ...editTaskDraft, priority: e.target.value as TaskPriority })
                            }
                            className="px-3 py-2 rounded-lg bg-white/80 dark:bg-[#191926] border border-[#14131A]/15 dark:border-white/15 text-xs text-[#14131A] dark:text-white"
                          >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                          <button
                            type="submit"
                            className="px-3.5 min-h-[38px] rounded-lg bg-[#6D5BD0] text-white text-xs font-semibold"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditTaskError('');
                              setEditingTaskId(null);
                            }}
                            className="px-3 min-h-[38px] rounded-lg text-xs text-[#5B5968] dark:text-[#A4A2B8]"
                          >
                            Cancel
                          </button>
                        </div>
                        {editTaskError && (
                          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                            {editTaskError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => togglePlanTask(plan.id, task.id)}
                            aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} "${task.title}"`}
                            className="mt-0.5 shrink-0 min-w-[28px] min-h-[28px] flex items-center justify-center"
                          >
                            {task.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-[#2E8B6E] dark:text-[#34D399]" />
                            ) : (
                              <Circle className="w-5 h-5 text-[#848294] hover:text-[#6D5BD0]" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedTaskId(isExpanded ? null : task.id);
                                setSubtaskDraft('');
                                setSubtaskError('');
                              }}
                              className="text-left block w-full"
                            >
                              <p
                                className={`text-sm font-medium ${
                                  task.completed
                                    ? 'line-through text-[#848294]'
                                    : 'text-[#14131A] dark:text-[#F4F3F8]'
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span>{task.phase}</span>
                                <span aria-hidden="true">·</span>
                                <span className={`capitalize font-medium ${priorityTextClass(task.priority)}`}>
                                  {task.priority}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">Due {formatShortDate(task.dueDate)}</span>
                                {task.subtasks.length > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                      {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} subtasks
                                    </span>
                                  </>
                                )}
                                {assignee && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Assigned to {assignee.name}</span>
                                  </>
                                )}
                              </p>
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => reorderPlanTasks(plan.id, idx, idx - 1)}
                            aria-label={`Move "${task.title}" up`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5B5968] hover:text-[#14131A] dark:hover:text-white disabled:opacity-25"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === plan.tasks.length - 1}
                            onClick={() => reorderPlanTasks(plan.id, idx, idx + 1)}
                            aria-label={`Move "${task.title}" down`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5B5968] hover:text-[#14131A] dark:hover:text-white disabled:opacity-25"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setEditTaskError('');
                              setEditTaskDraft({
                                title: task.title,
                                dueDate: task.dueDate,
                                priority: task.priority,
                              });
                            }}
                            aria-label={`Edit "${task.title}"`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5B5968] hover:text-[#14131A] dark:hover:text-white"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePlanTask(plan.id, task.id)}
                            aria-label={`Delete "${task.title}"`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5B5968] hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Expanded Subtasks & Assignment Drawer */}
                    {isExpanded && (
                      <div className="pl-8 space-y-3 pt-1">
                        {task.dependsOn && (
                          <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                            Dependency: waits on <span className="font-medium text-[#14131A] dark:text-white">{task.dependsOn}</span>
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <label htmlFor={`assign-${task.id}`} className="text-[#5B5968] dark:text-[#9E9CB2]">
                            Owner:
                          </label>
                          <select
                            id={`assign-${task.id}`}
                            value={task.assigneeId || ''}
                            onChange={(e) =>
                              updatePlanTask(plan.id, task.id, {
                                assigneeId: e.target.value || undefined,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
                          >
                            <option value="">Unassigned</option>
                            {plan.collaborators.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} ({c.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        <ul className="space-y-1.5">
                          {task.subtasks.map((sub) => (
                            <li key={sub.id} className="flex items-center justify-between gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => toggleSubtask(plan.id, task.id, sub.id)}
                                className="flex items-center gap-2 text-left flex-1"
                              >
                                {sub.completed ? (
                                  <Check className="w-3.5 h-3.5 text-[#2E8B6E]" />
                                ) : (
                                  <Circle className="w-3.5 h-3.5 text-[#848294]" />
                                )}
                                <span className={sub.completed ? 'line-through text-[#848294]' : 'text-[#3C3A47] dark:text-[#D5D3E4]'}>
                                  {sub.title}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSubtask(plan.id, task.id, sub.id)}
                                aria-label={`Delete subtask ${sub.title}`}
                                className="p-1 text-[#848294] hover:text-rose-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </li>
                          ))}
                        </ul>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (subtaskDraft.trim().length < 2) {
                              setSubtaskError('Enter a subtask before adding.');
                              return;
                            }
                            addSubtask(plan.id, task.id, subtaskDraft);
                            setSubtaskDraft('');
                            setSubtaskError('');
                          }}
                          className="space-y-1.5 max-w-md"
                          noValidate
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              aria-label={`Add subtask for ${task.title}`}
                              value={subtaskDraft}
                              onChange={(e) => {
                                setSubtaskDraft(e.target.value);
                                if (subtaskError) setSubtaskError('');
                              }}
                              placeholder="Add a subtask..."
                              className="flex-1 px-3 py-2 rounded-lg bg-white/70 dark:bg-white/[0.05] border border-[#14131A]/10 dark:border-white/10 text-xs text-[#14131A] dark:text-white"
                            />
                            <button
                              type="submit"
                              className="px-3.5 min-h-[36px] rounded-lg bg-[#14131A]/[0.07] dark:bg-white/[0.09] text-xs font-medium text-[#14131A] dark:text-white"
                            >
                              Add
                            </button>
                          </div>
                          {subtaskError && (
                            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                              {subtaskError}
                            </p>
                          )}
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* TAB 3: TIMELINE — Signature Vertical Dotted-Node Rail */}
      {tab === 'timeline' && (
        <motion.div
          key="tab-timeline"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="glass-panel rounded-[30px] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#10121B] dark:text-white">
                Phased Roadmap
              </h2>
              <p className="text-xs text-[#55586B] dark:text-[#9CA0B8] mt-0.5">
                Sequential execution milestones ordered from first actions to target date.
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-[#55586B] dark:text-[#9CA0B8]">
              {plan.timelinePhases.length} phases
            </span>
          </div>

          {plan.timelinePhases.length === 0 ? (
            <p className="text-sm text-[#55586B] dark:text-[#9CA0B8]">
              No timeline phases configured yet.
            </p>
          ) : (
            <div className="relative pl-7 sm:pl-9">
              {/* Vertical dotted timeline rail */}
              <div
                aria-hidden="true"
                className="absolute left-[11px] sm:left-[13px] top-3 bottom-4 border-l border-dashed border-[#10121B]/20 dark:border-white/22"
              />

              <div className="space-y-8">
                {plan.timelinePhases.map((phase, idx) => {
                  const phaseTasks = plan.tasks.filter((t) => t.phase === phase.title);
                  const doneCount = phaseTasks.filter((t) => t.completed).length;
                  const pct = phaseTasks.length ? Math.round((doneCount / phaseTasks.length) * 100) : 0;
                  const allDone = phaseTasks.length > 0 && doneCount === phaseTasks.length;

                  return (
                    <div key={phase.id} className="relative space-y-3.5">
                      {/* Glowing timeline node */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[25px] sm:-left-[31px] top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          allDone
                            ? 'bg-[#2E8B6E] border-[#34D399]/60 shadow-[0_0_12px_rgba(52,211,153,0.55)]'
                            : 'bg-white dark:bg-[#0D1020] border-[#4B56E8] dark:border-[#7A9CFF] shadow-[0_0_14px_rgba(91,140,255,0.55)]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            allDone ? 'bg-white' : 'bg-[#4B56E8] dark:bg-[#8CA8FF]'
                          }`}
                        />
                      </span>

                      <div className="rounded-[24px] p-5 bg-white/65 dark:bg-white/[0.04] border border-[#10121B]/[0.07] dark:border-white/[0.08] space-y-3.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.14em] font-mono-tabular text-[#4B56E8] dark:text-[#8CA8FF] font-semibold">
                              0{idx + 1} · {phase.timeframe}
                            </p>
                            <h3 className="font-display text-lg font-bold tracking-tight text-[#10121B] dark:text-white mt-0.5">
                              {phase.title}
                            </h3>
                          </div>
                          <span className="font-mono-tabular text-xs font-semibold text-[#55586B] dark:text-[#9CA0B8]">
                            {doneCount}/{phaseTasks.length} done · {pct}%
                          </span>
                        </div>
                        {phase.summary && (
                          <p className="text-sm text-[#55586B] dark:text-[#A4A8BE] leading-relaxed">
                            {phase.summary}
                          </p>
                        )}
                        <ProgressBar value={pct} tone={plan.accentHue} />
                        {phaseTasks.length > 0 && (
                          <ul className="pt-1 divide-y divide-[#10121B]/[0.06] dark:divide-white/[0.06]">
                            {phaseTasks.map((task) => (
                              <li key={task.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                                <button
                                  type="button"
                                  onClick={() => togglePlanTask(plan.id, task.id)}
                                  className="flex items-center gap-2.5 text-left min-w-0 group"
                                >
                                  {task.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-[#2E8B6E] dark:text-[#34D399] shrink-0" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-[#8488A0] group-hover:text-[#4B56E8] dark:group-hover:text-[#8CA8FF] shrink-0 transition-colors" />
                                  )}
                                  <span
                                    className={
                                      task.completed
                                        ? 'line-through text-[#8488A0]'
                                        : 'text-[#10121B] dark:text-[#ECEEF8] font-medium'
                                    }
                                  >
                                    {task.title}
                                  </span>
                                </button>
                                <span className="font-mono-tabular text-xs text-[#55586B] dark:text-[#9CA0B8] shrink-0">
                                  {formatShortDate(task.dueDate)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* TAB 4: IMPORTANT DATES, REMINDERS & BUDGET */}
      {tab === 'dates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
              Milestones & Key Dates
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (msTitle.trim().length < 2) {
                  setMsError('Enter a milestone title (at least 2 characters).');
                  return;
                }
                addPlanMilestone(plan.id, { title: msTitle.trim(), date: msDate, completed: false });
                setMsTitle('');
                setMsError('');
                showToast('Milestone added.', 'success');
              }}
              className="space-y-1.5"
              noValidate
            >
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="New milestone title"
                  value={msTitle}
                  onChange={(e) => {
                    setMsTitle(e.target.value);
                    if (msError) setMsError('');
                  }}
                  placeholder="Add milestone..."
                  className="flex-1 min-w-[160px] px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
                />
                <input
                  type="date"
                  aria-label="New milestone date"
                  value={msDate}
                  onChange={(e) => setMsDate(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
                />
                <button
                  type="submit"
                  className="px-4 min-h-[42px] rounded-full btn-monochrome text-xs font-semibold"
                >
                  Add
                </button>
              </div>
              {msError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {msError}
                </p>
              )}
            </form>

            <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
              {plan.milestones.map((ms) => (
                <li key={ms.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => togglePlanMilestone(plan.id, ms.id)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    {ms.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2E8B6E] shrink-0" />
                    ) : (
                      <Calendar className="w-4 h-4 text-[#6D5BD0] dark:text-[#9D8CFF] shrink-0" />
                    )}
                    <span className={`text-sm ${ms.completed ? 'line-through text-[#848294]' : 'text-[#14131A] dark:text-white'}`}>
                      {ms.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-tabular text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                      {formatShortDate(ms.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deletePlanMilestone(plan.id, ms.id)}
                      aria-label={`Delete milestone ${ms.title}`}
                      className="p-1.5 text-[#848294] hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[#14131A]/[0.07] dark:border-white/[0.08] space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#14131A] dark:text-white">
                Reminders
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (remTitle.trim().length < 2) {
                    setRemError('Enter a reminder title (at least 2 characters).');
                    return;
                  }
                  addPlanReminder(plan.id, { title: remTitle.trim(), date: remDate, done: false });
                  setRemTitle('');
                  setRemError('');
                  showToast('Reminder added.', 'success');
                }}
                className="space-y-1.5"
                noValidate
              >
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    aria-label="New reminder title"
                    value={remTitle}
                    onChange={(e) => {
                      setRemTitle(e.target.value);
                      if (remError) setRemError('');
                    }}
                    placeholder="Add reminder..."
                    className="flex-1 min-w-[160px] px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
                  />
                  <input
                    type="date"
                    aria-label="New reminder date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
                  />
                  <button type="submit" className="px-4 min-h-[42px] rounded-full btn-monochrome text-xs font-semibold">
                    Add
                  </button>
                </div>
                {remError && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                    {remError}
                  </p>
                )}
              </form>
              <ul className="divide-y divide-[#14131A]/[0.06] dark:divide-white/[0.06]">
                {plan.reminders.map((rem) => (
                  <li key={rem.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => togglePlanReminder(plan.id, rem.id)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0 text-sm"
                    >
                      {rem.done ? <CheckCircle2 className="w-4 h-4 text-[#2E8B6E]" /> : <Circle className="w-4 h-4 text-[#848294]" />}
                      <span className={rem.done ? 'line-through text-[#848294]' : 'text-[#14131A] dark:text-white'}>
                        {rem.title}
                      </span>
                    </button>
                    <span className="font-mono-tabular text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                      {formatShortDate(rem.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deletePlanReminder(plan.id, rem.id)}
                      aria-label={`Delete reminder ${rem.title}`}
                      className="p-1.5 text-[#848294] hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
                Estimated Expenses
              </h2>
              <span className="font-mono-tabular text-sm font-semibold text-[#14131A] dark:text-white">
                {formatCurrency(progress.totalEstimatedBudget, plan.currency)}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(expAmount);
                if (expLabel.trim().length < 2) {
                  setExpError('Enter an expense item name.');
                  return;
                }
                if (!expAmount.trim() || !Number.isFinite(amt) || amt < 0) {
                  setExpError('Enter a valid non-negative amount.');
                  return;
                }
                addPlanExpense(plan.id, {
                  label: expLabel.trim(),
                  amount: Math.round(amt),
                  category: expCategory.trim() || 'General',
                  paid: false,
                });
                setExpLabel('');
                setExpAmount('');
                setExpError('');
                showToast('Expense added to plan budget.', 'success');
              }}
              className="space-y-2"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  aria-label="Expense label"
                  value={expLabel}
                  onChange={(e) => {
                    setExpLabel(e.target.value);
                    if (expError) setExpError('');
                  }}
                  placeholder="Item name..."
                  className="sm:col-span-5 px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
                />
                <select
                  aria-label="Expense category"
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="sm:col-span-3 px-3 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-xs text-[#14131A] dark:text-white"
                >
                  <option value="General">General</option>
                  <option value="Housing">Housing</option>
                  <option value="Travel">Travel</option>
                  <option value="Food">Food</option>
                  <option value="Documents">Documents</option>
                  <option value="Utilities">Utilities</option>
                  <option value="Gear">Gear</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="number"
                  min="0"
                  aria-label="Expense amount"
                  value={expAmount}
                  onChange={(e) => {
                    setExpAmount(e.target.value);
                    if (expError) setExpError('');
                  }}
                  placeholder="Amount"
                  className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white font-mono-tabular"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-full btn-monochrome text-xs font-semibold"
                >
                  Add Cost
                </button>
              </div>
              {expError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {expError}
                </p>
              )}
            </form>

            {plan.expenses.length === 0 ? (
              <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2]">No expenses tracked yet.</p>
            ) : (
              <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
                {plan.expenses.map((exp) => (
                  <li key={exp.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => togglePlanExpensePaid(plan.id, exp.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      {exp.paid ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2E8B6E] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#848294] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm ${exp.paid ? 'line-through text-[#848294]' : 'text-[#14131A] dark:text-white'}`}>
                          {exp.label}
                        </p>
                        <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                          {exp.category} · {exp.paid ? 'Paid' : 'Estimated'}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular text-sm font-medium text-[#14131A] dark:text-white">
                        {formatCurrency(exp.amount, plan.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deletePlanExpense(plan.id, exp.id)}
                        aria-label={`Delete expense ${exp.label}`}
                        className="p-1.5 text-[#848294] hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: DOCUMENTS */}
      {tab === 'documents' && (
        <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
                Documents & Attachments
              </h2>
              <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-0.5">
                Attach PDFs, images, text files, or spreadsheets (max 5 MB) and associate them with tasks.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label htmlFor="doc-cat" className="block text-xs font-medium text-[#5B5968] dark:text-[#9E9CB2] mb-1">
                Category
              </label>
              <input
                id="doc-cat"
                type="text"
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                placeholder="e.g. Housing, Identity, Flights"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
              />
            </div>
            <div className="md:col-span-4">
              <label htmlFor="doc-task-link" className="block text-xs font-medium text-[#5B5968] dark:text-[#9E9CB2] mb-1">
                Associate with task (optional)
              </label>
              <select
                id="doc-task-link"
                value={docTaskId}
                onChange={(e) => setDocTaskId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
              >
                <option value="">General plan document</option>
                {plan.tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="w-full min-h-[44px] px-4 py-2.5 rounded-full btn-monochrome text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Upload document</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.doc,.docx"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {uploadError && (
            <div role="alert" className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-4 h-4" />
              <span>{uploadError}</span>
            </div>
          )}

          {plan.documents.length === 0 ? (
            <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2] py-6 text-center">
              No documents attached yet. Upload files above to keep every confirmation and contract in one place.
            </p>
          ) : (
            <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
              {plan.documents.map((doc) => {
                const linkedTask = plan.tasks.find((t) => t.id === doc.linkedTaskId);
                return (
                  <li key={doc.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#14131A]/[0.05] dark:bg-white/[0.07] flex items-center justify-center shrink-0 text-[#6D5BD0] dark:text-[#9D8CFF]">
                        {doc.status === 'attached' ? <Paperclip className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#14131A] dark:text-white truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-0.5">
                          {doc.category} · {doc.status === 'attached' ? 'Attached' : 'Required checklist item'}
                          {doc.sizeBytes ? ` · ${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB` : ''}
                          {linkedTask ? ` · Linked to "${linkedTask.title}"` : ''}
                        </p>
                        {doc.notes && (
                          <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-1">{doc.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {(doc.previewDataUrl || doc.textPreview) && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#14131A]/[0.06] dark:bg-white/[0.08] text-[#14131A] dark:text-white"
                        >
                          Preview
                        </button>
                      )}
                      {doc.status === 'required' && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePlanDocument(plan.id, doc.id, {
                              status: 'attached',
                              uploadedAt: getTodayIso(),
                            })
                          }
                          className="px-3 py-1.5 rounded-full text-xs font-medium text-[#2E8B6E] dark:text-[#34D399] bg-[#2E8B6E]/10"
                        >
                          Mark ready
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deletePlanDocument(plan.id, doc.id)}
                        aria-label={`Remove document ${doc.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#848294] hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* TAB 6: NOTES */}
      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (noteTitle.trim().length < 2 || noteBody.trim().length < 2) {
                setNoteError('Enter both a note heading and body text.');
                return;
              }
              addPlanNote(plan.id, { title: noteTitle.trim(), content: noteBody.trim() });
              setNoteTitle('');
              setNoteBody('');
              setNoteError('');
              showToast('Note saved to plan.', 'success');
            }}
            className="lg:col-span-5 glass-panel rounded-[26px] p-5 sm:p-6 space-y-3 h-fit"
            noValidate
          >
            <h2 className="font-display text-base font-semibold text-[#14131A] dark:text-white">
              Add a Note
            </h2>
            <input
              type="text"
              aria-label="Note title"
              value={noteTitle}
              onChange={(e) => {
                setNoteTitle(e.target.value);
                if (noteError) setNoteError('');
              }}
              placeholder="Note heading..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
            />
            <textarea
              rows={4}
              aria-label="Note content"
              value={noteBody}
              onChange={(e) => {
                setNoteBody(e.target.value);
                if (noteError) setNoteError('');
              }}
              placeholder="Decisions, phone numbers, neighborhood research, or packing reminders..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white resize-none"
            />
            {noteError && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {noteError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full btn-monochrome text-sm font-semibold"
            >
              Save Note
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {plan.notes.length === 0 ? (
              <div className="glass-panel rounded-[26px] p-8 text-center text-sm text-[#5B5968] dark:text-[#9E9CB2]">
                No notes saved for this plan yet.
              </div>
            ) : (
              plan.notes.map((note) => (
                <article key={note.id} className="glass-panel rounded-[24px] p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#14131A] dark:text-white">
                        {note.title}
                      </h3>
                      <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                        Updated {formatShortDate(note.updatedAt)} {note.pinned ? '· Pinned' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updatePlanNote(plan.id, note.id, { pinned: !note.pinned })}
                        aria-label={`${note.pinned ? 'Unpin' : 'Pin'} note ${note.title}`}
                        className={`p-2 rounded-lg ${note.pinned ? 'text-[#6D5BD0] dark:text-[#B4A7FF]' : 'text-[#848294]'}`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlanNote(plan.id, note.id)}
                        aria-label={`Delete note ${note.title}`}
                        className="p-2 rounded-lg text-[#848294] hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#3C3A47] dark:text-[#D5D3E4] leading-relaxed whitespace-pre-wrap">
                    {note.content}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: SHARED RESPONSIBILITIES */}
      {tab === 'shared' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel rounded-[26px] p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#6D5BD0] dark:text-[#9D8CFF]" />
                <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
                  Shared Responsibilities
                </h2>
              </div>
              <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2]">
                Add family members, partners, or teammates to this plan so you can assign checklist steps and track shared progress clearly.
              </p>
            </div>

            <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
              {plan.collaborators.map((member) => {
                const assigned = plan.tasks.filter((t) => t.assigneeId === member.id);
                const done = assigned.filter((t) => t.completed).length;
                return (
                  <li key={member.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#6D5BD0]/14 dark:bg-[#9D8CFF]/18 text-[#5240B8] dark:text-[#C4B8FF] font-display text-xs font-bold flex items-center justify-center shrink-0">
                        {member.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#14131A] dark:text-white truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] truncate">
                          {[member.email, member.role].filter(Boolean).join(' · ')} ·{' '}
                          <span className="tabular-nums">
                            {done}/{assigned.length} tasks done
                          </span>
                        </p>
                      </div>
                    </div>
                    {member.role !== 'Owner' && (
                      <button
                        type="button"
                        onClick={() => removeCollaborator(plan.id, member.id)}
                        aria-label={`Remove ${member.name}`}
                        className="p-2 text-[#848294] hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (collabName.trim().length < 2 || !collabEmail.includes('@')) {
                setCollabError('Enter a valid name and email address.');
                return;
              }
              inviteCollaborator(plan.id, collabName, collabEmail, collabRole);
              setCollabName('');
              setCollabEmail('');
              setCollabError('');
            }}
            className="lg:col-span-5 glass-panel rounded-[26px] p-5 sm:p-6 space-y-3.5 h-fit"
            noValidate
          >
            <h3 className="font-display text-base font-semibold text-[#14131A] dark:text-white">
              Add Person to Plan Roster
            </h3>
            <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] leading-relaxed">
              Add people involved in this plan so you can assign tasks and keep everyone’s responsibilities organised in one place.
            </p>
            <input
              type="text"
              aria-label="Collaborator name"
              value={collabName}
              onChange={(e) => {
                setCollabName(e.target.value);
                if (collabError) setCollabError('');
              }}
              placeholder="Full name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
            />
            <input
              type="email"
              aria-label="Collaborator email"
              value={collabEmail}
              onChange={(e) => {
                setCollabEmail(e.target.value);
                if (collabError) setCollabError('');
              }}
              placeholder="Email address"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
            />
            <select
              aria-label="Collaborator role"
              value={collabRole}
              onChange={(e) => setCollabRole(e.target.value as 'Collaborator' | 'Viewer')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#191926] border border-[#14131A]/12 dark:border-white/12 text-sm text-[#14131A] dark:text-white"
            >
              <option value="Collaborator">Collaborator (can own tasks)</option>
              <option value="Viewer">Viewer (read-only updates)</option>
            </select>
            {collabError && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {collabError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full btn-monochrome text-sm font-semibold"
            >
              Add to Roster
            </button>
          </form>
        </div>
      )}

      {/* TAB 8: AI SUGGESTIONS */}
      {tab === 'suggestions' && (
        <div className="glass-panel rounded-[26px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14131A] dark:text-white">
                AI Recommendations for This Plan
              </h2>
              <p className="text-xs text-[#5B5968] dark:text-[#9E9CB2] mt-0.5">
                Blind-spot checks and high-leverage next steps generated by Gemini for your current checklist.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingSuggestions}
              onClick={() => void handleRefreshSuggestions()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold btn-monochrome disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSuggestions ? 'animate-spin' : ''}`} />
              <span>{loadingSuggestions ? 'Analyzing plan...' : 'Refresh with NEXT AI'}</span>
            </button>
          </div>

          {suggestionsError && (
            <div role="alert" className="flex items-center gap-2 rounded-2xl p-3.5 bg-rose-500/10 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{suggestionsError}</span>
            </div>
          )}

          {plan.aiSuggestions.length === 0 ? (
            <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2] py-6 text-center">
              Click &ldquo;Refresh with NEXT AI&rdquo; to analyze your checklist and surface practical suggestions.
            </p>
          ) : (
            <ul className="divide-y divide-[#14131A]/[0.07] dark:divide-white/[0.08]">
              {plan.aiSuggestions.map((sug) => (
                <li key={sug.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-sm font-semibold text-[#14131A] dark:text-white">{sug.title}</p>
                    {sug.rationale && (
                      <p className="text-xs text-[#5B5968] dark:text-[#A4A2B8] leading-relaxed">
                        {sug.rationale}
                      </p>
                    )}
                    <p className={`text-xs capitalize ${priorityTextClass(sug.priority)}`}>
                      {sug.priority} impact
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sug.addedAsTask}
                    onClick={() => {
                      addPlanTask(plan.id, {
                        title: sug.title,
                        phase: plan.timelinePhases[0]?.title || 'General',
                        priority: sug.priority,
                        dueDate: addDaysIso(getTodayIso(), 4),
                        completed: false,
                        subtasks: [],
                      });
                      updatePlan(plan.id, (p) => ({
                        ...p,
                        aiSuggestions: p.aiSuggestions.map((item) =>
                          item.id === sug.id ? { ...item, addedAsTask: true } : item
                        ),
                      }));
                      showToast('Added suggestion to checklist.', 'success');
                    }}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[#14131A]/[0.06] dark:bg-white/[0.09] text-[#14131A] dark:text-white disabled:opacity-45 hover:bg-[#6D5BD0] hover:text-white transition-colors whitespace-nowrap self-start sm:self-auto"
                  >
                    {sug.addedAsTask ? 'Added to checklist' : 'Add as task'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Document Preview Modal */}
      <ModalSheet
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name || 'Document preview'}
        subtitle={previewDoc ? `${previewDoc.category} · Attached ${previewDoc.uploadedAt || ''}` : undefined}
      >
        {previewDoc?.previewDataUrl ? (
          <img
            src={previewDoc.previewDataUrl}
            alt={previewDoc.name}
            className="w-full max-h-[60vh] object-contain rounded-2xl bg-black/5"
          />
        ) : previewDoc?.textPreview ? (
          <pre className="p-4 rounded-2xl bg-[#14131A]/[0.04] dark:bg-white/[0.05] text-xs font-mono whitespace-pre-wrap overflow-x-auto text-[#14131A] dark:text-[#ECEBF5]">
            {previewDoc.textPreview}
          </pre>
        ) : (
          <p className="text-sm text-[#5B5968] dark:text-[#9E9CB2]">Preview not available for this file type.</p>
        )}
      </ModalSheet>
    </div>
  );
}
