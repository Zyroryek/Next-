import type { ChatMessage, LifePlan, PlanAiSuggestion } from '../types/next';
import { getTodayIso, validateAndNormalizeGeneratedPlan } from '../utils/planLogic';

export interface AiHealthStatus {
  status: string;
  aiConfigured: boolean;
  model?: string;
}

export async function checkAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { status: 'error', aiConfigured: false };
    }
    return (await res.json()) as AiHealthStatus;
  } catch {
    return { status: 'offline', aiConfigured: false };
  }
}

export async function generateAiLifePlan(params: {
  prompt: string;
  horizon?: string;
  owner: { name: string; email: string };
}): Promise<{ plan?: LifePlan; error?: string }> {
  try {
    const res = await fetch('/api/ai/generate-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: params.prompt,
        horizon: params.horizon ?? '',
        todayIso: getTodayIso(),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { plan?: unknown; error?: string };
    if (!res.ok) {
      return {
        error: data.error || 'Could not generate your plan right now. Please try again.',
      };
    }

    const validated = validateAndNormalizeGeneratedPlan(data.plan, params.owner, getTodayIso());
    if (!validated.valid) {
      return { error: validated.error };
    }

    return { plan: validated.plan };
  } catch {
    return {
      error: 'Network error while connecting to NEXT AI. Check your connection and try again.',
    };
  }
}

export async function streamAskNextChat(params: {
  message: string;
  history: ChatMessage[];
  contextSummary: string;
  signal?: AbortSignal;
  onChunk: (delta: string) => void;
}): Promise<{ ok: boolean; error?: string; code?: string; aborted?: boolean }> {
  const processSseFrame = (
    evt: string
  ): { error?: string; code?: string; done?: boolean } | null => {
    const dataLines = evt
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart());
    if (dataLines.length === 0) return null;
    const rawJson = dataLines.join('\n');
    try {
      const payload = JSON.parse(rawJson) as {
        type?: 'chunk' | 'done' | 'error';
        text?: string;
        error?: string;
        code?: string;
      };
      if (payload.type === 'chunk' && payload.text) {
        params.onChunk(payload.text);
      } else if (payload.type === 'error') {
        return {
          error: payload.error || 'Gemini AI stream was interrupted. Please try again.',
          code: payload.code,
        };
      } else if (payload.type === 'done') {
        return { done: true };
      }
    } catch {
      // ignore partial/malformed SSE comment or heartbeat
    }
    return null;
  };

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: params.signal,
      body: JSON.stringify({
        message: params.message,
        history: params.history
          .filter((m) => !m.error && m.content.trim().length > 0)
          .slice(-10)
          .map((m) => ({ role: m.role, content: m.content })),
        contextSummary: params.contextSummary,
      }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      return {
        ok: false,
        code: data.code,
        error:
          data.error ||
          (res.status === 403
            ? 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.'
            : res.status === 429
              ? 'Gemini API quota or rate limit was reached. Please wait a moment and try again.'
              : 'NEXT AI could not respond right now. Please try again.'),
      };
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        error?: string;
        code?: string;
      };
      if (data.error) {
        return { ok: false, error: data.error, code: data.code };
      }
      if (data.text) {
        params.onChunk(data.text);
        return { ok: true };
      }
      return { ok: false, error: 'Received an unexpected empty JSON response from NEXT AI.' };
    }

    if (!res.body) {
      return { ok: false, error: 'Streaming response was unavailable from the server.' };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? '';

      for (const evt of events) {
        const outcome = processSseFrame(evt);
        if (outcome?.error) {
          return { ok: false, error: outcome.error, code: outcome.code };
        }
      }
    }

    // Flush any final decoded text or trailing SSE frame without trailing blank line
    buffer += decoder.decode();
    if (buffer.trim()) {
      const outcome = processSseFrame(buffer);
      if (outcome?.error) {
        return { ok: false, error: outcome.error, code: outcome.code };
      }
    }

    return { ok: true };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: true, aborted: true };
    }
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach NEXT AI due to a network error. Check your connection and try again.',
    };
  }
}

export async function fetchPlanAiSuggestions(
  plan: LifePlan
): Promise<{ suggestions?: PlanAiSuggestion[]; error?: string }> {
  const summary = [
    `Title: ${plan.title}`,
    `Category: ${plan.category}`,
    `Description: ${plan.description}`,
    `Target Date: ${plan.targetDate}`,
    `Existing Tasks: ${plan.tasks.map((t) => `${t.title} (${t.completed ? 'done' : 'pending'})`).join('; ')}`,
    `Milestones: ${plan.milestones.map((m) => `${m.title} on ${m.date}`).join('; ')}`,
  ].join('\n');

  try {
    const res = await fetch('/api/ai/plan-suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planSummary: summary }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      suggestions?: Array<{ title?: string; rationale?: string; priority?: string }>;
      error?: string;
    };
    if (!res.ok) {
      return { error: data.error || 'Could not refresh suggestions right now.' };
    }
    const normalized: PlanAiSuggestion[] = (data.suggestions ?? [])
      .filter((s) => typeof s.title === 'string' && s.title.trim().length > 0)
      .map((s, idx) => ({
        id: `sug_${Date.now()}_${idx}`,
        title: s.title!.trim(),
        rationale: typeof s.rationale === 'string' ? s.rationale.trim() : '',
        priority:
          s.priority === 'high' || s.priority === 'low' || s.priority === 'medium'
            ? s.priority
            : 'medium',
      }));
    return { suggestions: normalized };
  } catch {
    return { error: 'Network error while requesting fresh suggestions.' };
  }
}
