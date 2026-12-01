import type { NextWorkspaceState, ThemeMode } from '../types/next';
import { createFreshWorkspaceState } from '../data/seedData';
import { getTodayIso } from '../utils/planLogic';

const LEGACY_STORAGE_KEY = 'next_os_workspace_v1';
const STORAGE_KEY = 'next_os_workspace_v2';
const THEME_KEY = 'next_os_theme_v1';

export interface WorkspaceRepository {
  readonly providerName: string;
  readonly isCloudSynced: boolean;
  loadWorkspace(): NextWorkspaceState;
  saveWorkspace(state: NextWorkspaceState): void;
  saveTheme(theme: ThemeMode): void;
  resetWorkspace(): NextWorkspaceState;
  exportWorkspaceJson(state: NextWorkspaceState): string;
  importWorkspaceJson(
    rawJson: string
  ): { ok: true; workspace: NextWorkspaceState } | { ok: false; error: string };
}

export function normalizeWorkspacePayload(
  parsed: Partial<NextWorkspaceState> | null | undefined,
  todayIso: string = getTodayIso()
): NextWorkspaceState {
  const fallback = createFreshWorkspaceState(todayIso);
  if (!parsed || typeof parsed !== 'object') {
    return fallback;
  }

  return {
    plans: Array.isArray(parsed.plans) ? parsed.plans : fallback.plans,
    standaloneTasks: Array.isArray(parsed.standaloneTasks)
      ? parsed.standaloneTasks
      : fallback.standaloneTasks,
    activeLivePlanId:
      typeof parsed.activeLivePlanId === 'string' || parsed.activeLivePlanId === null
        ? parsed.activeLivePlanId
        : fallback.activeLivePlanId,
    chatHistory:
      Array.isArray(parsed.chatHistory) && parsed.chatHistory.length > 0
        ? parsed.chatHistory
        : fallback.chatHistory,
    profile: {
      ...fallback.profile,
      ...(parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : {}),
    },
    preferences: {
      ...fallback.preferences,
      ...(parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {}),
      notifications: {
        ...fallback.preferences.notifications,
        ...(parsed.preferences?.notifications ?? {}),
      },
      privacy: {
        ...fallback.preferences.privacy,
        ...(parsed.preferences?.privacy ?? {}),
      },
    },
    focusStats:
      parsed.focusStats && parsed.focusStats.lastUpdatedDate === todayIso
        ? {
            completedSessionsToday: Number(parsed.focusStats.completedSessionsToday) || 0,
            focusedMinutesToday: Number(parsed.focusStats.focusedMinutesToday) || 0,
            lastUpdatedDate: todayIso,
          }
        : {
            completedSessionsToday: 0,
            focusedMinutesToday: 0,
            lastUpdatedDate: todayIso,
          },
    onboardingCompleted:
      typeof parsed.onboardingCompleted === 'boolean'
        ? parsed.onboardingCompleted
        : Boolean(
            (Array.isArray(parsed.plans) && parsed.plans.length > 0) ||
              (Array.isArray(parsed.standaloneTasks) && parsed.standaloneTasks.length > 0) ||
              parsed.profile?.name?.trim()
          ),
  };
}

export function parseWorkspaceBackupJson(
  rawJson: string,
  todayIso: string = getTodayIso()
): { ok: true; workspace: NextWorkspaceState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as {
      workspace?: Partial<NextWorkspaceState>;
    } & Partial<NextWorkspaceState>;

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup file is not a valid NEXT JSON export.' };
    }

    const candidate =
      parsed.workspace && typeof parsed.workspace === 'object' ? parsed.workspace : parsed;

    if (!Array.isArray(candidate.plans) && !Array.isArray(candidate.standaloneTasks) && !candidate.profile) {
      return { ok: false, error: 'Backup file does not contain recognizable NEXT workspace data.' };
    }

    const normalized = normalizeWorkspacePayload(candidate, todayIso);
    normalized.onboardingCompleted = true;
    return { ok: true, workspace: normalized };
  } catch {
    return { ok: false, error: 'Could not read backup file. Please select a valid .json export.' };
  }
}

class LocalStorageRepository implements WorkspaceRepository {
  readonly providerName = 'On-Device Private Storage';
  readonly isCloudSynced = false;

  loadWorkspace(): NextWorkspaceState {
    const todayIso = getTodayIso();
    const fallback = createFreshWorkspaceState(todayIso);

    if (typeof window === 'undefined') {
      return fallback;
    }

    try {
      // Remove legacy demo-seeded v1 key so upgrades open to a genuinely clean app
      if (window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      }

      const raw = window.localStorage.getItem(STORAGE_KEY);
      const savedTheme = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;

      if (!raw) {
        if (savedTheme === 'dark' || savedTheme === 'light') {
          fallback.preferences.theme = savedTheme;
        }
        return fallback;
      }

      const parsed = JSON.parse(raw) as Partial<NextWorkspaceState>;
      const merged = normalizeWorkspacePayload(parsed, todayIso);

      if (savedTheme === 'dark' || savedTheme === 'light') {
        merged.preferences.theme = savedTheme;
      }

      return merged;
    } catch {
      return fallback;
    }
  }

  saveWorkspace(state: NextWorkspaceState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.localStorage.setItem(THEME_KEY, state.preferences.theme);
    } catch (err) {
      console.warn('[NEXT] Unable to persist workspace state (storage quota or private mode):', err);
    }
  }

  saveTheme(theme: ThemeMode): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }

  resetWorkspace(): NextWorkspaceState {
    const todayIso = getTodayIso();
    const fresh = createFreshWorkspaceState(todayIso);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
    fresh.onboardingCompleted = true;
    this.saveWorkspace(fresh);
    return fresh;
  }

  exportWorkspaceJson(state: NextWorkspaceState): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        schemaVersion: 2,
        workspace: state,
      },
      null,
      2
    );
  }

  importWorkspaceJson(
    rawJson: string
  ): { ok: true; workspace: NextWorkspaceState } | { ok: false; error: string } {
    const result = parseWorkspaceBackupJson(rawJson, getTodayIso());
    if (result.ok) {
      this.saveWorkspace(result.workspace);
    }
    return result;
  }
}

export const workspaceRepository: WorkspaceRepository = new LocalStorageRepository();
