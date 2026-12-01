import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlanProgress,
  classifyTaskBucket,
  derivePlanStatus,
  filterPlans,
  formatCurrency,
  formatDuration,
  reorderItems,
  validateAndNormalizeGeneratedPlan,
  validateDocumentUpload,
} from './planLogic';
import type { LifePlan } from '../types/next';

function makeSamplePlan(): LifePlan {
  return {
    id: 'p1',
    title: 'Move to Bangalore',
    description: 'Relocating for first role',
    category: 'Relocation',
    status: 'active',
    targetDate: '2026-12-30',
    createdAt: '2026-12-01',
    currency: 'INR',
    accentHue: 'violet',
    timelinePhases: [],
    tasks: [
      {
        id: 't1',
        title: 'Sign offer letter',
        phase: 'Prep',
        priority: 'high',
        dueDate: '2026-12-02',
        completed: true,
        subtasks: [],
      },
      {
        id: 't2',
        title: 'Book temporary stay',
        phase: 'Housing',
        priority: 'high',
        dueDate: '2026-12-05',
        completed: false,
        subtasks: [
          { id: 's1', title: 'Compare neighborhoods', completed: true },
          { id: 's2', title: 'Confirm dates', completed: false },
        ],
      },
      {
        id: 't3',
        title: 'Book flight',
        phase: 'Travel',
        priority: 'medium',
        dueDate: '2026-11-28',
        completed: false,
        subtasks: [],
      },
    ],
    milestones: [
      { id: 'm1', title: 'Lease Signed', date: '2026-12-15', completed: false },
    ],
    documents: [],
    expenses: [
      { id: 'e1', label: 'Flight', amount: 8500, category: 'Travel', paid: true },
      { id: 'e2', label: 'Deposit', amount: 60000, category: 'Housing', paid: false },
    ],
    reminders: [],
    notes: [],
    collaborators: [],
    aiSuggestions: [],
  };
}

test('calculatePlanProgress computes weighted percentage, next task, overdue, and budget', () => {
  const plan = makeSamplePlan();
  const summary = calculatePlanProgress(plan, '2026-12-01');
  assert.equal(summary.completedTasks, 1);
  assert.equal(summary.totalTasks, 3);
  assert.equal(summary.percentage, 48); // (1 + 0.425) / 3 = 47.5 -> 48
  assert.equal(summary.nextTask?.id, 't3'); // earliest incomplete due date
  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.totalEstimatedBudget, 68500);
  assert.equal(summary.paidBudget, 8500);
});

test('derivePlanStatus marks plan completed when all tasks are done', () => {
  const plan = makeSamplePlan();
  plan.tasks = plan.tasks.map((t) => ({ ...t, completed: true }));
  assert.equal(derivePlanStatus(plan), 'completed');
  assert.equal(calculatePlanProgress(plan, '2026-12-01').percentage, 100);
});

test('classifyTaskBucket classifies overdue, today, upcoming, and completed accurately', () => {
  assert.equal(classifyTaskBucket({ completed: true, dueDate: '2026-11-01' }, '2026-12-01'), 'completed');
  assert.equal(classifyTaskBucket({ completed: false, dueDate: '2026-11-30' }, '2026-12-01'), 'overdue');
  assert.equal(classifyTaskBucket({ completed: false, dueDate: '2026-12-01' }, '2026-12-01'), 'today');
  assert.equal(classifyTaskBucket({ completed: false, dueDate: '2026-12-10' }, '2026-12-01'), 'upcoming');
});

test('filterPlans handles status, category, and search query', () => {
  const p1 = makeSamplePlan();
  const p2: LifePlan = {
    ...makeSamplePlan(),
    id: 'p2',
    title: 'Kyoto Autumn Trip',
    category: 'Travel',
    status: 'upcoming',
  };
  assert.equal(filterPlans([p1, p2], { statusFilter: 'all', category: 'All', query: '' }).length, 2);
  assert.equal(filterPlans([p1, p2], { statusFilter: 'upcoming', category: 'All', query: '' }).length, 1);
  assert.equal(filterPlans([p1, p2], { statusFilter: 'all', category: 'Travel', query: 'kyoto' }).length, 1);
  assert.equal(filterPlans([p1, p2], { statusFilter: 'all', category: 'All', query: 'nonexistent' }).length, 0);
});

test('reorderItems moves elements immutably and guards out-of-range indices', () => {
  const list = ['a', 'b', 'c'];
  assert.deepEqual(reorderItems(list, 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(list, ['a', 'b', 'c']);
  assert.deepEqual(reorderItems(list, -1, 2), ['a', 'b', 'c']);
});

test('validateDocumentUpload rejects oversize and disallowed extensions', () => {
  assert.equal(validateDocumentUpload({ name: 'lease.pdf', size: 1024, type: 'application/pdf' }).valid, true);
  assert.equal(validateDocumentUpload({ name: 'script.exe', size: 500, type: 'application/octet-stream' }).valid, false);
  assert.equal(validateDocumentUpload({ name: 'huge.pdf', size: 7 * 1024 * 1024, type: 'application/pdf' }).valid, false);
});

test('validateAndNormalizeGeneratedPlan rejects broken AI JSON and normalizes valid output', () => {
  const bad = validateAndNormalizeGeneratedPlan({ title: 'Hi', tasks: [] }, { name: 'Maya', email: 'm@example.com' });
  assert.equal(bad.valid, false);

  const good = validateAndNormalizeGeneratedPlan(
    {
      title: 'Start a Bakery',
      description: 'Open a neighborhood sourdough bakery',
      category: 'Business',
      targetDate: '2027-02-15',
      currency: 'usd',
      timelinePhases: [{ title: 'Licensing', timeframe: 'Week 1-2', summary: 'Permits and registration' }],
      tasks: [
        {
          title: 'Register LLC',
          phase: 'Licensing',
          priority: 'HIGH',
          dueDate: '2026-12-12',
          subtasks: ['Check name availability', 'Submit filing'],
        },
      ],
      milestones: [{ title: 'Soft Opening', date: '2027-02-01' }],
      requiredDocuments: [{ name: 'Food Handler Permit', category: 'Legal', notes: 'City health dept' }],
      expenses: [{ label: 'Deck Oven', amount: 4200, category: 'Equipment' }],
      reminders: [{ title: 'Health inspection', date: '2027-01-15' }],
      aiSuggestions: ['Confirm commercial lease ventilation clauses'],
    },
    { name: 'Elena Rostova', email: 'elena@next.app' },
    '2026-12-01'
  );

  assert.equal(good.valid, true);
  if (good.valid) {
    assert.equal(good.plan.currency, 'USD');
    assert.equal(good.plan.tasks[0].priority, 'high');
    assert.equal(good.plan.tasks[0].subtasks.length, 2);
    assert.equal(good.plan.documents[0].status, 'required');
  }
});

test('formatDuration and formatCurrency format cleanly', () => {
  assert.equal(formatDuration(1500), '25:00');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatCurrency(1200, 'USD'), '$1,200');
});

test('createFreshWorkspaceState starts completely empty with zero sample user data', async () => {
  const { createFreshWorkspaceState } = await import('../data/seedData');
  const { buildWorkspaceContextSummary } = await import('./planLogic');

  const fresh = createFreshWorkspaceState('2026-12-01');
  assert.equal(fresh.plans.length, 0);
  assert.equal(fresh.standaloneTasks.length, 0);
  assert.equal(fresh.activeLivePlanId, null);
  assert.equal(fresh.profile.name, '');
  assert.equal(fresh.profile.email, '');
  assert.equal(fresh.profile.avatarUrl, '');
  assert.equal(fresh.focusStats.completedSessionsToday, 0);
  assert.equal(fresh.focusStats.focusedMinutesToday, 0);
  assert.equal(fresh.onboardingCompleted, false);

  const summary = buildWorkspaceContextSummary(fresh.plans, fresh.standaloneTasks, '2026-12-01');
  assert.match(summary, /Brand-new workspace/);
});

test('parseWorkspaceBackupJson validates and restores exported workspace JSON safely', async () => {
  const { parseWorkspaceBackupJson } = await import('../services/storageRepository');
  const invalid = parseWorkspaceBackupJson('{not-valid-json');
  assert.equal(invalid.ok, false);

  const emptyObj = parseWorkspaceBackupJson('{"foo":"bar"}');
  assert.equal(emptyObj.ok, false);

  const valid = parseWorkspaceBackupJson(
    JSON.stringify({
      schemaVersion: 2,
      workspace: {
        plans: [makeSamplePlan()],
        standaloneTasks: [],
        profile: { name: 'Alex', email: '', role: '', location: '', avatarUrl: '', bio: '' },
      },
    }),
    '2026-12-01'
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.workspace.plans.length, 1);
    assert.equal(valid.workspace.profile.name, 'Alex');
    assert.equal(valid.workspace.onboardingCompleted, true);
  }
});
