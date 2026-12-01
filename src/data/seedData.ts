import type { NextWorkspaceState } from '../types/next';
import { getTodayIso } from '../utils/planLogic';

/**
 * Creates a clean, publish-ready Day-1 workspace with zero sample or placeholder user data.
 */
export function createFreshWorkspaceState(todayIso: string = getTodayIso()): NextWorkspaceState {
  return {
    plans: [],
    standaloneTasks: [],
    activeLivePlanId: null,
    chatHistory: [
      {
        id: 'chat_welcome_1',
        role: 'assistant',
        content:
          'Welcome to NEXT. Tell me what you are planning, navigating, or trying to organise today — I will help you break it down and choose the right next step.',
        createdAt: new Date().toISOString(),
      },
    ],
    profile: {
      name: '',
      email: '',
      role: '',
      location: '',
      avatarUrl: '',
      bio: '',
    },
    preferences: {
      theme: 'light',
      language: 'English (Global)',
      notifications: {
        morningBriefing: true,
        milestoneAlerts: true,
        focusReminders: true,
        liveUpdatesEnabled: true,
      },
      privacy: {
        localFirstStorage: true,
        sharePlanContextWithAi: true,
      },
    },
    focusStats: {
      completedSessionsToday: 0,
      focusedMinutesToday: 0,
      lastUpdatedDate: todayIso,
    },
    onboardingCompleted: false,
  };
}
