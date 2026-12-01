export type NavTab = 'home' | 'plans' | 'focus' | 'live' | 'profile';

export type ThemeMode = 'light' | 'dark';

export type PlanStatus = 'active' | 'upcoming' | 'completed';

export type TaskPriority = 'high' | 'medium' | 'low';

export type PlanCategory =
  | 'Relocation'
  | 'Travel'
  | 'Career'
  | 'Education'
  | 'Business'
  | 'Finance'
  | 'Health'
  | 'Home'
  | 'Event'
  | 'Personal';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface PlanTask {
  id: string;
  title: string;
  phase: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  dependsOn?: string;
  assigneeId?: string;
  subtasks: SubTask[];
  notes?: string;
}

export interface TimelinePhase {
  id: string;
  title: string;
  timeframe: string;
  summary: string;
}

export interface PlanMilestone {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface PlanDocument {
  id: string;
  name: string;
  category: string;
  sizeBytes?: number;
  mimeType?: string;
  uploadedAt?: string;
  linkedTaskId?: string;
  notes?: string;
  status: 'required' | 'attached';
  previewDataUrl?: string;
  textPreview?: string;
}

export interface PlanExpense {
  id: string;
  label: string;
  amount: number;
  category: string;
  paid: boolean;
}

export interface PlanReminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  done: boolean;
}

export interface PlanNote {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  pinned?: boolean;
}

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Collaborator' | 'Viewer';
  initials: string;
  syncStatus: 'local-preview' | 'invited-local';
}

export interface PlanAiSuggestion {
  id: string;
  title: string;
  rationale: string;
  priority: TaskPriority;
  addedAsTask?: boolean;
}

export interface LifePlan {
  id: string;
  title: string;
  description: string;
  category: PlanCategory;
  status: PlanStatus;
  targetDate: string; // YYYY-MM-DD
  createdAt: string;
  currency: string;
  coverImage?: string;
  accentHue: 'violet' | 'sage' | 'amber' | 'slate';
  timelinePhases: TimelinePhase[];
  tasks: PlanTask[];
  milestones: PlanMilestone[];
  documents: PlanDocument[];
  expenses: PlanExpense[];
  reminders: PlanReminder[];
  notes: PlanNote[];
  collaborators: Collaborator[];
  aiSuggestions: PlanAiSuggestion[];
}

export interface StandaloneTask {
  id: string;
  title: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  isEvent?: boolean;
  completed: boolean;
  linkedPlanId?: string;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  error?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  location: string;
  avatarUrl: string;
  bio: string;
}

export interface AppPreferences {
  theme: ThemeMode;
  language: string;
  notifications: {
    morningBriefing: boolean;
    milestoneAlerts: boolean;
    focusReminders: boolean;
    liveUpdatesEnabled: boolean;
  };
  privacy: {
    localFirstStorage: boolean;
    sharePlanContextWithAi: boolean;
  };
}

export interface FocusSessionState {
  durationMinutes: number;
  remainingSeconds: number;
  status: 'idle' | 'running' | 'paused' | 'completed';
  focusedTaskTitle: string;
  focusedTaskId?: string;
  completedSessionsToday: number;
  focusedMinutesToday: number;
}

export interface NextWorkspaceState {
  plans: LifePlan[];
  standaloneTasks: StandaloneTask[];
  activeLivePlanId: string | null;
  chatHistory: ChatMessage[];
  profile: UserProfile;
  preferences: AppPreferences;
  focusStats: {
    completedSessionsToday: number;
    focusedMinutesToday: number;
    lastUpdatedDate: string;
  };
  onboardingCompleted: boolean;
}
