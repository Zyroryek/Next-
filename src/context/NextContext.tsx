import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppPreferences,
  ChatMessage,
  FocusSessionState,
  LifePlan,
  NavTab,
  NextWorkspaceState,
  PlanDocument,
  PlanExpense,
  PlanMilestone,
  PlanNote,
  PlanReminder,
  PlanTask,
  StandaloneTask,
  ThemeMode,
  UserProfile,
} from '../types/next';
import { workspaceRepository } from '../services/storageRepository';
import { derivePlanStatus, getTodayIso, reorderItems } from '../utils/planLogic';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

interface NextContextValue {
  // Navigation & overlays
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedPlanId: string | null;
  openPlanWorkspace: (planId: string) => void;
  closePlanWorkspace: () => void;

  planGeneratorOpen: boolean;
  openPlanGenerator: (initialPrompt?: string) => void;
  closePlanGenerator: () => void;
  planGeneratorSeedPrompt: string;

  askNextOpen: boolean;
  openAskNext: (initialQuery?: string) => void;
  closeAskNext: () => void;
  askNextPendingQuery: string | null;
  consumeAskNextPendingQuery: () => void;

  quickCreateMode: 'task' | 'event' | null;
  openQuickCreate: (mode: 'task' | 'event') => void;
  closeQuickCreate: () => void;

  // Workspace Data
  plans: LifePlan[];
  standaloneTasks: StandaloneTask[];
  activeLivePlanId: string | null;
  activeLivePlan: LifePlan | null;
  chatHistory: ChatMessage[];
  profile: UserProfile;
  preferences: AppPreferences;
  onboardingCompleted: boolean;
  completeOnboarding: (options?: { name?: string; theme?: ThemeMode }) => void;

  // Plan CRUD
  addPlan: (plan: LifePlan) => void;
  updatePlan: (planId: string, updater: (plan: LifePlan) => LifePlan) => void;
  deletePlan: (planId: string) => void;
  setActiveLivePlanId: (planId: string | null) => void;

  // Plan Task CRUD
  togglePlanTask: (planId: string, taskId: string) => void;
  addPlanTask: (planId: string, task: Omit<PlanTask, 'id'>) => void;
  updatePlanTask: (planId: string, taskId: string, patch: Partial<PlanTask>) => void;
  deletePlanTask: (planId: string, taskId: string) => void;
  reorderPlanTasks: (planId: string, fromIndex: number, toIndex: number) => void;
  toggleSubtask: (planId: string, taskId: string, subtaskId: string) => void;
  addSubtask: (planId: string, taskId: string, title: string) => void;
  deleteSubtask: (planId: string, taskId: string, subtaskId: string) => void;

  // Plan Entities (Milestones, Expenses, Reminders, Documents, Notes, Collaborators)
  addPlanMilestone: (planId: string, milestone: Omit<PlanMilestone, 'id'>) => void;
  togglePlanMilestone: (planId: string, milestoneId: string) => void;
  deletePlanMilestone: (planId: string, milestoneId: string) => void;
  addPlanExpense: (planId: string, expense: Omit<PlanExpense, 'id'>) => void;
  togglePlanExpensePaid: (planId: string, expenseId: string) => void;
  deletePlanExpense: (planId: string, expenseId: string) => void;
  addPlanReminder: (planId: string, reminder: Omit<PlanReminder, 'id'>) => void;
  togglePlanReminder: (planId: string, reminderId: string) => void;
  deletePlanReminder: (planId: string, reminderId: string) => void;
  addPlanDocument: (planId: string, doc: Omit<PlanDocument, 'id'>) => void;
  updatePlanDocument: (planId: string, docId: string, patch: Partial<PlanDocument>) => void;
  deletePlanDocument: (planId: string, docId: string) => void;
  addPlanNote: (planId: string, note: Omit<PlanNote, 'id' | 'updatedAt'>) => void;
  updatePlanNote: (planId: string, noteId: string, patch: Partial<PlanNote>) => void;
  deletePlanNote: (planId: string, noteId: string) => void;
  inviteCollaborator: (planId: string, name: string, email: string, role: 'Collaborator' | 'Viewer') => void;
  removeCollaborator: (planId: string, collabId: string) => void;

  // Standalone Focus Tasks
  addStandaloneTask: (task: Omit<StandaloneTask, 'id'>) => void;
  updateStandaloneTask: (taskId: string, patch: Partial<StandaloneTask>) => void;
  toggleStandaloneTask: (taskId: string) => void;
  deleteStandaloneTask: (taskId: string) => void;

  // Focus Timer
  focusSession: FocusSessionState;
  setFocusDuration: (minutes: number) => void;
  setFocusTask: (title: string, taskId?: string) => void;
  startFocusTimer: () => void;
  pauseFocusTimer: () => void;
  resetFocusTimer: () => void;

  // Chat
  setChatHistory: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  clearChatHistory: () => void;

  // Profile, Preferences & Workspace Maintenance
  updateProfile: (patch: Partial<UserProfile>) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  resetWorkspaceData: () => void;
  exportWorkspace: () => void;
  importWorkspace: (rawJson: string) => { ok: boolean; error?: string };

  // Toast feedback
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const NextContext = createContext<NextContextValue | null>(null);

export function NextProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<NextWorkspaceState>(() =>
    workspaceRepository.loadWorkspace()
  );

  const [activeTab, setActiveTabState] = useState<NavTab>('home');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [planGeneratorOpen, setPlanGeneratorOpen] = useState(false);
  const [planGeneratorSeedPrompt, setPlanGeneratorSeedPrompt] = useState('');

  const [askNextOpen, setAskNextOpen] = useState(false);
  const [askNextPendingQuery, setAskNextPendingQuery] = useState<string | null>(null);

  const [quickCreateMode, setQuickCreateMode] = useState<'task' | 'event' | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [focusSession, setFocusSession] = useState<FocusSessionState>(() => ({
    durationMinutes: 25,
    remainingSeconds: 25 * 60,
    status: 'idle',
    focusedTaskTitle: 'Deep work session',
    focusedTaskId: undefined,
    completedSessionsToday: workspace.focusStats.completedSessionsToday,
    focusedMinutesToday: workspace.focusStats.focusedMinutesToday,
  }));

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = `toast_${Date.now()}`;
    setToast({ id, text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist workspace to repository
  useEffect(() => {
    workspaceRepository.saveWorkspace(workspace);
  }, [workspace]);

  // Sync theme to <html class="dark"> and mobile status-bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    const isDark = workspace.preferences.theme === 'dark';
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.content = isDark ? '#05060B' : '#F3F3F7';
    }
    workspaceRepository.saveTheme(workspace.preferences.theme);
  }, [workspace.preferences.theme]);

  const completedSessionLoggedRef = useRef(false);

  // Focus countdown interval (pure state updater — side-effects run in effect below)
  useEffect(() => {
    if (focusSession.status !== 'running') return;
    completedSessionLoggedRef.current = false;
    const interval = window.setInterval(() => {
      setFocusSession((prev) => {
        if (prev.status !== 'running') return prev;
        if (prev.remainingSeconds <= 1) {
          const addedMins = prev.durationMinutes;
          return {
            ...prev,
            remainingSeconds: 0,
            status: 'completed',
            completedSessionsToday: prev.completedSessionsToday + 1,
            focusedMinutesToday: prev.focusedMinutesToday + addedMins,
          };
        }
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [focusSession.status]);

  // Persist focus completion stats & toast exactly once per completed session
  useEffect(() => {
    if (focusSession.status !== 'completed') {
      completedSessionLoggedRef.current = false;
      return;
    }
    if (completedSessionLoggedRef.current) return;
    completedSessionLoggedRef.current = true;
    const addedMins = focusSession.durationMinutes;
    setWorkspace((ws) => ({
      ...ws,
      focusStats: {
        completedSessionsToday: ws.focusStats.completedSessionsToday + 1,
        focusedMinutesToday: ws.focusStats.focusedMinutesToday + addedMins,
        lastUpdatedDate: getTodayIso(),
      },
    }));
    showToast(`Focus session complete (${addedMins} min logged).`, 'success');
  }, [focusSession.status, focusSession.durationMinutes, showToast]);

  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState(tab);
    setSelectedPlanId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openPlanWorkspace = useCallback((planId: string) => {
    setSelectedPlanId(planId);
    setActiveTabState('plans');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const closePlanWorkspace = useCallback(() => {
    setSelectedPlanId(null);
  }, []);

  const openPlanGenerator = useCallback((initialPrompt = '') => {
    setPlanGeneratorSeedPrompt(initialPrompt);
    setPlanGeneratorOpen(true);
  }, []);

  const closePlanGenerator = useCallback(() => {
    setPlanGeneratorOpen(false);
    setPlanGeneratorSeedPrompt('');
  }, []);

  const openAskNext = useCallback((initialQuery?: string) => {
    if (initialQuery && initialQuery.trim()) {
      setAskNextPendingQuery(initialQuery.trim());
    }
    setAskNextOpen(true);
  }, []);

  const closeAskNext = useCallback(() => {
    setAskNextOpen(false);
  }, []);

  const consumeAskNextPendingQuery = useCallback(() => {
    setAskNextPendingQuery(null);
  }, []);

  const openQuickCreate = useCallback((mode: 'task' | 'event') => {
    setQuickCreateMode(mode);
  }, []);

  const closeQuickCreate = useCallback(() => {
    setQuickCreateMode(null);
  }, []);

  // Plan CRUD
  const addPlan = useCallback(
    (plan: LifePlan) => {
      setWorkspace((prev) => ({
        ...prev,
        plans: [plan, ...prev.plans],
        activeLivePlanId: prev.activeLivePlanId ?? plan.id,
      }));
      showToast(`Created plan "${plan.title}"`, 'success');
    },
    [showToast]
  );

  const updatePlan = useCallback((planId: string, updater: (plan: LifePlan) => LifePlan) => {
    setWorkspace((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => {
        if (p.id !== planId) return p;
        const updated = updater(p);
        return { ...updated, status: derivePlanStatus(updated) };
      }),
    }));
  }, []);

  const deletePlan = useCallback(
    (planId: string) => {
      const deletedPlan = workspace.plans.find((p) => p.id === planId);
      const deletedTaskIds = new Set(deletedPlan?.tasks.map((t) => t.id) ?? []);
      setWorkspace((prev) => {
        const remaining = prev.plans.filter((p) => p.id !== planId);
        return {
          ...prev,
          plans: remaining,
          activeLivePlanId:
            prev.activeLivePlanId === planId ? (remaining[0]?.id ?? null) : prev.activeLivePlanId,
        };
      });
      if (deletedTaskIds.size > 0) {
        setFocusSession((curr) =>
          curr.focusedTaskId && deletedTaskIds.has(curr.focusedTaskId)
            ? { ...curr, focusedTaskId: undefined, focusedTaskTitle: 'Deep work block' }
            : curr
        );
      }
      setSelectedPlanId((curr) => (curr === planId ? null : curr));
      showToast('Plan removed from workspace.');
    },
    [workspace.plans, showToast]
  );

  const setActiveLivePlanId = useCallback(
    (planId: string | null) => {
      setWorkspace((prev) => ({ ...prev, activeLivePlanId: planId }));
      if (planId) {
        showToast('Pinned to NEXT Live.', 'success');
      }
    },
    [showToast]
  );

  // Plan Task CRUD
  const togglePlanTask = useCallback(
    (planId: string, taskId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t
        ),
      }));
    },
    [updatePlan]
  );

  const addPlanTask = useCallback(
    (planId: string, task: Omit<PlanTask, 'id'>) => {
      const newTask: PlanTask = {
        ...task,
        id: `ptask_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: [...plan.tasks, newTask],
      }));
    },
    [updatePlan]
  );

  const updatePlanTask = useCallback(
    (planId: string, taskId: string, patch: Partial<PlanTask>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
    },
    [updatePlan]
  );

  const deletePlanTask = useCallback(
    (planId: string, taskId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.filter((t) => t.id !== taskId),
      }));
      setFocusSession((curr) =>
        curr.focusedTaskId === taskId
          ? { ...curr, focusedTaskId: undefined, focusedTaskTitle: 'Deep work block' }
          : curr
      );
    },
    [updatePlan]
  );

  const reorderPlanTasks = useCallback(
    (planId: string, fromIndex: number, toIndex: number) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: reorderItems(plan.tasks, fromIndex, toIndex),
      }));
    },
    [updatePlan]
  );

  const toggleSubtask = useCallback(
    (planId: string, taskId: string, subtaskId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((s) =>
              s.id === subtaskId ? { ...s, completed: !s.completed } : s
            ),
          };
        }),
      }));
    },
    [updatePlan]
  );

  const addSubtask = useCallback(
    (planId: string, taskId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: [
                  ...t.subtasks,
                  {
                    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                    title: clean,
                    completed: false,
                  },
                ],
              }
            : t
        ),
      }));
    },
    [updatePlan]
  );

  const deleteSubtask = useCallback(
    (planId: string, taskId: string, subtaskId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        tasks: plan.tasks.map((t) =>
          t.id === taskId
            ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
            : t
        ),
      }));
    },
    [updatePlan]
  );

  // Plan Entities
  const addPlanMilestone = useCallback(
    (planId: string, milestone: Omit<PlanMilestone, 'id'>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        milestones: [...plan.milestones, { ...milestone, id: `ms_${Date.now()}` }],
      }));
    },
    [updatePlan]
  );

  const togglePlanMilestone = useCallback(
    (planId: string, milestoneId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        milestones: plan.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        ),
      }));
    },
    [updatePlan]
  );

  const deletePlanMilestone = useCallback(
    (planId: string, milestoneId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        milestones: plan.milestones.filter((m) => m.id !== milestoneId),
      }));
    },
    [updatePlan]
  );

  const addPlanExpense = useCallback(
    (planId: string, expense: Omit<PlanExpense, 'id'>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        expenses: [...plan.expenses, { ...expense, id: `exp_${Date.now()}` }],
      }));
    },
    [updatePlan]
  );

  const togglePlanExpensePaid = useCallback(
    (planId: string, expenseId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        expenses: plan.expenses.map((e) => (e.id === expenseId ? { ...e, paid: !e.paid } : e)),
      }));
    },
    [updatePlan]
  );

  const deletePlanExpense = useCallback(
    (planId: string, expenseId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        expenses: plan.expenses.filter((e) => e.id !== expenseId),
      }));
    },
    [updatePlan]
  );

  const addPlanReminder = useCallback(
    (planId: string, reminder: Omit<PlanReminder, 'id'>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        reminders: [...plan.reminders, { ...reminder, id: `rem_${Date.now()}` }],
      }));
    },
    [updatePlan]
  );

  const togglePlanReminder = useCallback(
    (planId: string, reminderId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        reminders: plan.reminders.map((r) => (r.id === reminderId ? { ...r, done: !r.done } : r)),
      }));
    },
    [updatePlan]
  );

  const deletePlanReminder = useCallback(
    (planId: string, reminderId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        reminders: plan.reminders.filter((r) => r.id !== reminderId),
      }));
    },
    [updatePlan]
  );

  const addPlanDocument = useCallback(
    (planId: string, doc: Omit<PlanDocument, 'id'>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        documents: [{ ...doc, id: `doc_${Date.now()}` }, ...plan.documents],
      }));
      showToast(`Attached "${doc.name}"`, 'success');
    },
    [updatePlan, showToast]
  );

  const updatePlanDocument = useCallback(
    (planId: string, docId: string, patch: Partial<PlanDocument>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        documents: plan.documents.map((d) => (d.id === docId ? { ...d, ...patch } : d)),
      }));
    },
    [updatePlan]
  );

  const deletePlanDocument = useCallback(
    (planId: string, docId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        documents: plan.documents.filter((d) => d.id !== docId),
      }));
    },
    [updatePlan]
  );

  const addPlanNote = useCallback(
    (planId: string, note: Omit<PlanNote, 'id' | 'updatedAt'>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        notes: [
          { ...note, id: `note_${Date.now()}`, updatedAt: getTodayIso() },
          ...plan.notes,
        ],
      }));
    },
    [updatePlan]
  );

  const updatePlanNote = useCallback(
    (planId: string, noteId: string, patch: Partial<PlanNote>) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        notes: plan.notes.map((n) =>
          n.id === noteId ? { ...n, ...patch, updatedAt: getTodayIso() } : n
        ),
      }));
    },
    [updatePlan]
  );

  const deletePlanNote = useCallback(
    (planId: string, noteId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        notes: plan.notes.filter((n) => n.id !== noteId),
      }));
    },
    [updatePlan]
  );

  const inviteCollaborator = useCallback(
    (planId: string, name: string, email: string, role: 'Collaborator' | 'Viewer') => {
      const initials =
        name
          .trim()
          .split(/\s+/)
          .map((p) => p[0]?.toUpperCase() || '')
          .join('')
          .slice(0, 2) || 'CO';
      updatePlan(planId, (plan) => ({
        ...plan,
        collaborators: [
          ...plan.collaborators,
          {
            id: `collab_${Date.now()}`,
            name: name.trim(),
            email: email.trim(),
            role,
            initials,
            syncStatus: 'invited-local',
          },
        ],
      }));
      showToast(`Added ${name.trim()} to local plan roster.`, 'success');
    },
    [updatePlan, showToast]
  );

  const removeCollaborator = useCallback(
    (planId: string, collabId: string) => {
      updatePlan(planId, (plan) => ({
        ...plan,
        collaborators: plan.collaborators.filter((c) => c.id !== collabId),
        tasks: plan.tasks.map((t) => (t.assigneeId === collabId ? { ...t, assigneeId: undefined } : t)),
      }));
    },
    [updatePlan]
  );

  // Standalone Tasks
  const addStandaloneTask = useCallback(
    (task: Omit<StandaloneTask, 'id'>) => {
      const created: StandaloneTask = {
        ...task,
        id: `stask_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setWorkspace((prev) => ({
        ...prev,
        standaloneTasks: [created, ...prev.standaloneTasks],
      }));
      showToast(task.isEvent ? `Scheduled "${task.title}"` : `Added "${task.title}"`, 'success');
    },
    [showToast]
  );

  const updateStandaloneTask = useCallback((taskId: string, patch: Partial<StandaloneTask>) => {
    setWorkspace((prev) => ({
      ...prev,
      standaloneTasks: prev.standaloneTasks.map((t) =>
        t.id === taskId ? { ...t, ...patch } : t
      ),
    }));
  }, []);

  const toggleStandaloneTask = useCallback((taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      standaloneTasks: prev.standaloneTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  }, []);

  const deleteStandaloneTask = useCallback((taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      standaloneTasks: prev.standaloneTasks.filter((t) => t.id !== taskId),
    }));
    setFocusSession((curr) =>
      curr.focusedTaskId === taskId
        ? { ...curr, focusedTaskId: undefined, focusedTaskTitle: 'Deep work block' }
        : curr
    );
  }, []);

  // Focus Timer Controls
  const setFocusDuration = useCallback((minutes: number) => {
    setFocusSession((prev) => ({
      ...prev,
      durationMinutes: minutes,
      remainingSeconds: minutes * 60,
      status: 'idle',
    }));
  }, []);

  const setFocusTask = useCallback((title: string, taskId?: string) => {
    setFocusSession((prev) => ({
      ...prev,
      focusedTaskTitle: title,
      focusedTaskId: taskId,
    }));
  }, []);

  const startFocusTimer = useCallback(() => {
    setFocusSession((prev) => ({
      ...prev,
      remainingSeconds: prev.remainingSeconds === 0 ? prev.durationMinutes * 60 : prev.remainingSeconds,
      status: 'running',
    }));
  }, []);

  const pauseFocusTimer = useCallback(() => {
    setFocusSession((prev) => ({
      ...prev,
      status: prev.status === 'running' ? 'paused' : prev.status,
    }));
  }, []);

  const resetFocusTimer = useCallback(() => {
    setFocusSession((prev) => ({
      ...prev,
      remainingSeconds: prev.durationMinutes * 60,
      status: 'idle',
    }));
  }, []);

  // Chat
  const setChatHistory = useCallback(
    (updater: React.SetStateAction<ChatMessage[]>) => {
      setWorkspace((prev) => ({
        ...prev,
        chatHistory: typeof updater === 'function' ? updater(prev.chatHistory) : updater,
      }));
    },
    []
  );

  const clearChatHistory = useCallback(() => {
    setWorkspace((prev) => ({
      ...prev,
      chatHistory: [
        {
          id: `chat_fresh_${Date.now()}`,
          role: 'assistant',
          content: 'Conversation cleared. Ask me anything about your plans, schedule, or next decision.',
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  // Profile & Preferences
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      showToast('Profile saved.', 'success');
    },
    [showToast]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setWorkspace((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setWorkspace((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setWorkspace((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
        notifications: {
          ...prev.preferences.notifications,
          ...(patch.notifications ?? {}),
        },
        privacy: {
          ...prev.preferences.privacy,
          ...(patch.privacy ?? {}),
        },
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (options?: { name?: string; theme?: ThemeMode }) => {
      setWorkspace((prev) => ({
        ...prev,
        onboardingCompleted: true,
        profile: {
          ...prev.profile,
          name: options?.name !== undefined ? options.name.trim() : prev.profile.name,
        },
        preferences: {
          ...prev.preferences,
          theme: options?.theme ?? prev.preferences.theme,
        },
      }));
    },
    []
  );

  const resetWorkspaceData = useCallback(() => {
    const fresh = workspaceRepository.resetWorkspace();
    setWorkspace(fresh);
    setSelectedPlanId(null);
    completedSessionLoggedRef.current = false;
    setFocusSession({
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      status: 'idle',
      focusedTaskTitle: 'Deep work session',
      focusedTaskId: undefined,
      completedSessionsToday: fresh.focusStats.completedSessionsToday,
      focusedMinutesToday: fresh.focusStats.focusedMinutesToday,
    });
    showToast('Workspace cleared. Ready for a fresh start.', 'success');
  }, [showToast]);

  const exportWorkspace = useCallback(() => {
    const json = workspaceRepository.exportWorkspaceJson(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `next-workspace-${getTodayIso()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast('Workspace backup exported.', 'success');
  }, [workspace, showToast]);

  const importWorkspace = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      const result = workspaceRepository.importWorkspaceJson(rawJson);
      if (!result.ok) {
        showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }
      setWorkspace(result.workspace);
      setSelectedPlanId(null);
      completedSessionLoggedRef.current = false;
      setFocusSession({
        durationMinutes: 25,
        remainingSeconds: 25 * 60,
        status: 'idle',
        focusedTaskTitle: 'Deep work session',
        focusedTaskId: undefined,
        completedSessionsToday: result.workspace.focusStats.completedSessionsToday,
        focusedMinutesToday: result.workspace.focusStats.focusedMinutesToday,
      });
      showToast('Workspace backup restored.', 'success');
      return { ok: true };
    },
    [showToast]
  );

  const activeLivePlan = useMemo(() => {
    return (
      workspace.plans.find((p) => p.id === workspace.activeLivePlanId) ??
      workspace.plans.find((p) => p.status === 'active') ??
      workspace.plans[0] ??
      null
    );
  }, [workspace.plans, workspace.activeLivePlanId]);

  const value = useMemo<NextContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      selectedPlanId,
      openPlanWorkspace,
      closePlanWorkspace,
      planGeneratorOpen,
      openPlanGenerator,
      closePlanGenerator,
      planGeneratorSeedPrompt,
      askNextOpen,
      openAskNext,
      closeAskNext,
      askNextPendingQuery,
      consumeAskNextPendingQuery,
      quickCreateMode,
      openQuickCreate,
      closeQuickCreate,
      plans: workspace.plans,
      standaloneTasks: workspace.standaloneTasks,
      activeLivePlanId: workspace.activeLivePlanId,
      activeLivePlan,
      chatHistory: workspace.chatHistory,
      profile: workspace.profile,
      preferences: workspace.preferences,
      onboardingCompleted: workspace.onboardingCompleted,
      completeOnboarding,
      addPlan,
      updatePlan,
      deletePlan,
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
      addStandaloneTask,
      updateStandaloneTask,
      toggleStandaloneTask,
      deleteStandaloneTask,
      focusSession,
      setFocusDuration,
      setFocusTask,
      startFocusTimer,
      pauseFocusTimer,
      resetFocusTimer,
      setChatHistory,
      clearChatHistory,
      updateProfile,
      setTheme,
      toggleTheme,
      updatePreferences,
      resetWorkspaceData,
      exportWorkspace,
      importWorkspace,
      toast,
      showToast,
    }),
    [
      activeTab,
      setActiveTab,
      selectedPlanId,
      openPlanWorkspace,
      closePlanWorkspace,
      planGeneratorOpen,
      openPlanGenerator,
      closePlanGenerator,
      planGeneratorSeedPrompt,
      askNextOpen,
      openAskNext,
      closeAskNext,
      askNextPendingQuery,
      consumeAskNextPendingQuery,
      quickCreateMode,
      openQuickCreate,
      closeQuickCreate,
      workspace,
      activeLivePlan,
      addPlan,
      updatePlan,
      deletePlan,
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
      addStandaloneTask,
      updateStandaloneTask,
      toggleStandaloneTask,
      deleteStandaloneTask,
      focusSession,
      setFocusDuration,
      setFocusTask,
      startFocusTimer,
      pauseFocusTimer,
      resetFocusTimer,
      setChatHistory,
      clearChatHistory,
      updateProfile,
      setTheme,
      toggleTheme,
      updatePreferences,
      completeOnboarding,
      resetWorkspaceData,
      exportWorkspace,
      importWorkspace,
      toast,
      showToast,
    ]
  );

  return <NextContext.Provider value={value}>{children}</NextContext.Provider>;
}

export function useNext(): NextContextValue {
  const ctx = useContext(NextContext);
  if (!ctx) {
    throw new Error('useNext must be used within a NextProvider');
  }
  return ctx;
}
