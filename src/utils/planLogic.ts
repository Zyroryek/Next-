import type {
  LifePlan,
  PlanCategory,
  PlanStatus,
  PlanTask,
  StandaloneTask,
  TaskPriority,
} from '../types/next';

export interface PlanProgressSummary {
  completedTasks: number;
  totalTasks: number;
  percentage: number;
  nextTask: PlanTask | null;
  nextMilestone: { id: string; title: string; date: string } | null;
  overdueCount: number;
  totalEstimatedBudget: number;
  paidBudget: number;
}

export type TaskBucket = 'today' | 'upcoming' | 'overdue' | 'completed';

const VALID_CATEGORIES: PlanCategory[] = [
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

const VALID_PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];

export function getTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const parts = baseIso.split('-').map(Number);
  const d = new Date(Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(targetIso: string, todayIso: string = getTodayIso()): number {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
  };
  const diffMs = parse(targetIso) - parse(todayIso);
  return Math.round(diffMs / 86_400_000);
}

export function calculatePlanProgress(
  plan: LifePlan,
  todayIso: string = getTodayIso()
): PlanProgressSummary {
  const totalTasks = plan.tasks.length;
  const completedTasks = plan.tasks.filter((t) => t.completed).length;

  // Factor subtasks subtly into granular progress while keeping 100% strictly when all tasks complete
  let weightedDone = 0;
  for (const task of plan.tasks) {
    if (task.completed) {
      weightedDone += 1;
    } else if (task.subtasks.length > 0) {
      const doneSubs = task.subtasks.filter((s) => s.completed).length;
      weightedDone += (doneSubs / task.subtasks.length) * 0.85;
    }
  }

  const percentage =
    totalTasks === 0
      ? plan.status === 'completed'
        ? 100
        : 0
      : completedTasks === totalTasks
        ? 100
        : Math.round((weightedDone / totalTasks) * 100);

  const pendingTasks = plan.tasks.filter((t) => !t.completed);
  const nextTask =
    pendingTasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;

  const upcomingMilestones = plan.milestones
    .filter((m) => !m.completed)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextMilestone = upcomingMilestones[0]
    ? {
        id: upcomingMilestones[0].id,
        title: upcomingMilestones[0].title,
        date: upcomingMilestones[0].date,
      }
    : null;

  const overdueCount = pendingTasks.filter((t) => t.dueDate < todayIso).length;

  const totalEstimatedBudget = plan.expenses.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
    0
  );
  const paidBudget = plan.expenses.reduce(
    (sum, item) => sum + (item.paid && Number.isFinite(item.amount) ? item.amount : 0),
    0
  );

  return {
    completedTasks,
    totalTasks,
    percentage,
    nextTask,
    nextMilestone,
    overdueCount,
    totalEstimatedBudget,
    paidBudget,
  };
}

export function classifyTaskBucket(
  task: { completed: boolean; dueDate: string },
  todayIso: string = getTodayIso()
): TaskBucket {
  if (task.completed) return 'completed';
  if (!task.dueDate || task.dueDate === todayIso) return 'today';
  if (task.dueDate < todayIso) return 'overdue';
  return 'upcoming';
}

export function derivePlanStatus(plan: LifePlan): PlanStatus {
  if (plan.tasks.length > 0 && plan.tasks.every((t) => t.completed)) {
    return 'completed';
  }
  if (plan.status === 'completed' && plan.tasks.some((t) => !t.completed)) {
    return 'active';
  }
  return plan.status;
}

export function filterPlans(
  plans: LifePlan[],
  options: {
    statusFilter: 'all' | PlanStatus;
    category: 'All' | PlanCategory;
    query: string;
  }
): LifePlan[] {
  const q = options.query.trim().toLowerCase();
  return plans.filter((plan) => {
    if (options.statusFilter !== 'all' && plan.status !== options.statusFilter) {
      return false;
    }
    if (options.category !== 'All' && plan.category !== options.category) {
      return false;
    }
    if (q) {
      const inTitle = plan.title.toLowerCase().includes(q);
      const inDesc = plan.description.toLowerCase().includes(q);
      const inCategory = plan.category.toLowerCase().includes(q);
      const inTasks = plan.tasks.some((t) => t.title.toLowerCase().includes(q));
      if (!inTitle && !inDesc && !inCategory && !inTasks) {
        return false;
      }
    }
    return true;
  });
}

export function reorderItems<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items.slice();
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || 'No date';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${safeCurrency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function validateDocumentUpload(file: {
  name: string;
  size: number;
  type: string;
}): { valid: boolean; error?: string } {
  const MAX_BYTES = 5 * 1024 * 1024; // 5MB
  const allowedExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.md', '.csv', '.doc', '.docx'];
  const lowerName = file.name.trim().toLowerCase();

  if (!lowerName) {
    return { valid: false, error: 'File name is missing.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected file appears to be empty.' };
  }
  if (file.size > MAX_BYTES) {
    return { valid: false, error: 'File exceeds the 5 MB limit. Please upload a smaller document.' };
  }
  const hasAllowedExt = allowedExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: 'Unsupported file type. Upload PDF, PNG, JPG, WEBP, TXT, CSV, or DOCX files.',
    };
  }
  return { valid: true };
}

function normalizeIsoDate(value: unknown, fallbackIso: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  return fallbackIso;
}

function normalizePriority(value: unknown): TaskPriority {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase() as TaskPriority;
    if (VALID_PRIORITIES.includes(lower)) return lower;
  }
  return 'medium';
}

function normalizeCategory(value: unknown): PlanCategory {
  if (typeof value === 'string') {
    const match = VALID_CATEGORIES.find(
      (c) => c.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) return match;
  }
  return 'Personal';
}

export function validateAndNormalizeGeneratedPlan(
  raw: unknown,
  owner: { name: string; email: string },
  todayIso: string = getTodayIso()
): { valid: true; plan: LifePlan } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'AI returned an invalid plan payload.' };
  }
  const data = raw as Record<string, unknown>;
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const description = typeof data.description === 'string' ? data.description.trim() : '';

  if (title.length < 3) {
    return { valid: false, error: 'Generated plan is missing a valid title.' };
  }

  const rawTasks = Array.isArray(data.tasks) ? data.tasks : [];
  if (rawTasks.length === 0) {
    return { valid: false, error: 'Generated plan did not include actionable tasks.' };
  }

  const idSeed = `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const category = normalizeCategory(data.category);
  const defaultTarget = addDaysIso(todayIso, 30);
  const targetDate = normalizeIsoDate(data.targetDate, defaultTarget);
  const currency =
    typeof data.currency === 'string' && /^[A-Z]{3}$/.test(data.currency.trim().toUpperCase())
      ? data.currency.trim().toUpperCase()
      : 'USD';

  const timelinePhases = (Array.isArray(data.timelinePhases) ? data.timelinePhases : [])
    .slice(0, 6)
    .map((p, idx) => {
      const obj = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      return {
        id: `${idSeed}_phase_${idx + 1}`,
        title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `Phase ${idx + 1}`,
        timeframe:
          typeof obj.timeframe === 'string' && obj.timeframe.trim()
            ? obj.timeframe.trim()
            : `Week ${idx + 1}`,
        summary: typeof obj.summary === 'string' ? obj.summary.trim() : '',
      };
    });

  const tasks: PlanTask[] = rawTasks
    .slice(0, 20)
    .map((t, idx): PlanTask | null => {
      const obj = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      const tTitle = typeof obj.title === 'string' ? obj.title.trim() : '';
      if (!tTitle) return null;
      const rawSubs = Array.isArray(obj.subtasks) ? obj.subtasks : [];
      const subtasks = rawSubs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 8)
        .map((s, sIdx) => ({
          id: `${idSeed}_t${idx}_s${sIdx}`,
          title: s.trim(),
          completed: false,
        }));
      return {
        id: `${idSeed}_task_${idx + 1}`,
        title: tTitle,
        phase:
          typeof obj.phase === 'string' && obj.phase.trim()
            ? obj.phase.trim()
            : timelinePhases[0]?.title || 'Getting Started',
        priority: normalizePriority(obj.priority),
        dueDate: normalizeIsoDate(obj.dueDate, addDaysIso(todayIso, Math.min(3 + idx * 3, 28))),
        completed: false,
        dependsOn:
          typeof obj.dependsOn === 'string' && obj.dependsOn.trim()
            ? obj.dependsOn.trim()
            : undefined,
        subtasks,
      };
    })
    .filter((t): t is PlanTask => t !== null);

  if (tasks.length === 0) {
    return { valid: false, error: 'Generated plan contained no valid tasks after validation.' };
  }

  const milestones = (Array.isArray(data.milestones) ? data.milestones : [])
    .slice(0, 8)
    .map((m, idx) => {
      const obj = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
      const mTitle = typeof obj.title === 'string' ? obj.title.trim() : '';
      if (!mTitle) return null;
      return {
        id: `${idSeed}_ms_${idx + 1}`,
        title: mTitle,
        date: normalizeIsoDate(obj.date, addDaysIso(todayIso, (idx + 1) * 7)),
        completed: false,
      };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);

  const documents = (Array.isArray(data.requiredDocuments) ? data.requiredDocuments : [])
    .slice(0, 10)
    .map((d, idx) => {
      const obj = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
      const dName = typeof obj.name === 'string' ? obj.name.trim() : '';
      if (!dName) return null;
      return {
        id: `${idSeed}_doc_${idx + 1}`,
        name: dName,
        category:
          typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim() : 'General',
        notes: typeof obj.notes === 'string' ? obj.notes.trim() : undefined,
        status: 'required' as const,
      };
    })
    .filter((d): d is NonNullable<typeof d> => d !== null);

  const expenses = (Array.isArray(data.expenses) ? data.expenses : [])
    .slice(0, 10)
    .map((e, idx) => {
      const obj = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
      const label = typeof obj.label === 'string' ? obj.label.trim() : '';
      const amount = typeof obj.amount === 'number' && Number.isFinite(obj.amount) && obj.amount >= 0 ? obj.amount : 0;
      if (!label) return null;
      return {
        id: `${idSeed}_exp_${idx + 1}`,
        label,
        amount: Math.round(amount),
        category:
          typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim() : 'General',
        paid: false,
      };
    })
    .filter((e): e is NonNullable<typeof e> => e !== null);

  const reminders = (Array.isArray(data.reminders) ? data.reminders : [])
    .slice(0, 8)
    .map((r, idx) => {
      const obj = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
      const rTitle = typeof obj.title === 'string' ? obj.title.trim() : '';
      if (!rTitle) return null;
      return {
        id: `${idSeed}_rem_${idx + 1}`,
        title: rTitle,
        date: normalizeIsoDate(obj.date, addDaysIso(todayIso, (idx + 1) * 4)),
        done: false,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const aiSuggestions = (Array.isArray(data.aiSuggestions) ? data.aiSuggestions : [])
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .slice(0, 6)
    .map((s, idx) => ({
      id: `${idSeed}_sug_${idx + 1}`,
      title: s.trim(),
      rationale: 'Suggested by NEXT based on your situation and target timeline.',
      priority: 'medium' as const,
    }));

  const ownerDisplayName = owner.name.trim() || 'You';
  const initials =
    ownerDisplayName
      .split(/\s+/)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('')
      .slice(0, 2) || 'YO';

  const hueMap: Record<PlanCategory, LifePlan['accentHue']> = {
    Relocation: 'violet',
    Travel: 'sage',
    Career: 'violet',
    Education: 'slate',
    Business: 'amber',
    Finance: 'sage',
    Health: 'sage',
    Home: 'amber',
    Event: 'violet',
    Personal: 'slate',
  };

  return {
    valid: true,
    plan: {
      id: idSeed,
      title,
      description: description || 'Structured action plan generated by NEXT.',
      category,
      status: 'active',
      targetDate,
      createdAt: todayIso,
      currency,
      accentHue: hueMap[category],
      timelinePhases,
      tasks,
      milestones,
      documents,
      expenses,
      reminders,
      notes: [
        {
          id: `${idSeed}_note_1`,
          title: 'Plan Overview Notes',
          content: description || 'Key decisions and notes for this plan.',
          updatedAt: todayIso,
          pinned: true,
        },
      ],
      collaborators: [
        {
          id: 'collab_owner',
          name: ownerDisplayName,
          email: owner.email.trim(),
          role: 'Owner',
          initials,
          syncStatus: 'local-preview',
        },
      ],
      aiSuggestions,
    },
  };
}

export function buildWorkspaceContextSummary(
  plans: LifePlan[],
  standaloneTasks: StandaloneTask[],
  todayIso: string = getTodayIso()
): string {
  const lines: string[] = [`Today's date: ${todayIso}`];

  const activePlans = plans.filter((p) => p.status !== 'completed');
  const openFocus = standaloneTasks.filter((t) => !t.completed);

  if (activePlans.length === 0 && openFocus.length === 0) {
    lines.push('Workspace status: Brand-new workspace with no active life plans or daily tasks yet.');
    lines.push('Help the user clarify their immediate priorities, suggest a practical first step, or outline a plan they can create in NEXT.');
    return lines.join('\n');
  }

  lines.push(`Active/Upcoming Plans (${activePlans.length}):`);
  for (const plan of activePlans.slice(0, 6)) {
    const prog = calculatePlanProgress(plan, todayIso);
    const nextStr = prog.nextTask
      ? `Next task: "${prog.nextTask.title}" (due ${prog.nextTask.dueDate}, ${prog.nextTask.priority} priority)`
      : 'All tasks completed';
    lines.push(
      `- ${plan.title} [${plan.category}, ${prog.percentage}% done, target ${plan.targetDate}]. ${nextStr}.`
    );
  }

  if (openFocus.length > 0) {
    lines.push(`Personal Daily Tasks (${openFocus.length} open):`);
    for (const task of openFocus.slice(0, 8)) {
      const bucket = classifyTaskBucket(task, todayIso);
      lines.push(`- [${bucket.toUpperCase()}] ${task.title} (due ${task.dueDate}, ${task.priority})`);
    }
  }

  return lines.join('\n');
}
