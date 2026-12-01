import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function sanitizeDiagnosticText(input: string): string {
  return input
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260);
}

interface ParsedGeminiError {
  status: number;
  code:
    | 'AUTH_ERROR'
    | 'QUOTA_EXCEEDED'
    | 'INVALID_REQUEST'
    | 'MODEL_NOT_FOUND'
    | 'NETWORK_ERROR'
    | 'SERVICE_UNAVAILABLE'
    | 'SERVER_ERROR';
  message: string;
  retryable: boolean;
  diagnostic?: string;
}

function extractGeminiErrorDetails(err: unknown): {
  httpStatus?: number;
  apiStatus?: string;
  apiMessage: string;
  causeCode?: string;
} {
  const errObj = (err && typeof err === 'object' ? err : {}) as {
    status?: number;
    code?: string | number;
    message?: string;
    cause?: { code?: string; message?: string };
  };

  let httpStatus = typeof errObj.status === 'number' ? errObj.status : undefined;
  let apiStatus: string | undefined;
  let apiMessage = typeof errObj.message === 'string' ? errObj.message : String(err);
  const causeCode = typeof errObj.cause?.code === 'string' ? errObj.cause.code : undefined;

  // @google/genai ApiError often embeds JSON in err.message (sometimes double-nested)
  for (let depth = 0; depth < 2; depth += 1) {
    const trimmed = apiMessage.trim();
    if (!trimmed.startsWith('{')) break;
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { code?: number; status?: string; message?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.code === 'number') httpStatus = parsed.error.code;
        if (typeof parsed.error.status === 'string') apiStatus = parsed.error.status;
        if (typeof parsed.error.message === 'string') apiMessage = parsed.error.message;
      } else {
        break;
      }
    } catch {
      break;
    }
  }

  return {
    httpStatus,
    apiStatus,
    apiMessage: sanitizeDiagnosticText(apiMessage),
    causeCode,
  };
}

function classifyGeminiError(err: unknown): ParsedGeminiError {
  const { httpStatus, apiStatus, apiMessage, causeCode } = extractGeminiErrorDetails(err);
  const combined = `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage} ${causeCode ?? ''}`.toUpperCase();

  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    combined.includes('API_KEY_INVALID') ||
    combined.includes('API KEY NOT VALID') ||
    combined.includes('PERMISSION_DENIED') ||
    combined.includes('UNAUTHENTICATED')
  ) {
    return {
      status: 403,
      code: 'AUTH_ERROR',
      message:
        'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
      diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
    };
  }

  if (
    httpStatus === 429 ||
    combined.includes('RESOURCE_EXHAUSTED') ||
    combined.includes('QUOTA') ||
    combined.includes('RATE LIMIT')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Gemini API quota or rate limit was reached. Please wait a moment and try again, or check your billing/quota in Settings > Secrets.',
      retryable: false,
      diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
    };
  }

  if (httpStatus === 404 || combined.includes('NOT_FOUND')) {
    return {
      status: 502,
      code: 'MODEL_NOT_FOUND',
      message: `The Gemini model (${MODEL_NAME}) was not found or is not enabled for this API key.`,
      retryable: false,
      diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
    };
  }

  if (httpStatus === 400 || combined.includes('INVALID_ARGUMENT') || combined.includes('FAILED_PRECONDITION')) {
    return {
      status: 400,
      code: 'INVALID_REQUEST',
      message: `Gemini rejected the request: ${apiMessage || 'Invalid request parameters.'}`,
      retryable: false,
      diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
    };
  }

  if (
    combined.includes('FETCH FAILED') ||
    combined.includes('ECONNREFUSED') ||
    combined.includes('ECONNRESET') ||
    combined.includes('ENOTFOUND') ||
    combined.includes('ETIMEDOUT') ||
    combined.includes('UND_ERR')
  ) {
    return {
      status: 503,
      code: 'NETWORK_ERROR',
      message:
        'Could not connect to the Gemini API due to a network error. Please check connectivity and try again.',
      retryable: true,
      diagnostic: `${causeCode ?? ''} ${apiMessage}`.trim(),
    };
  }

  if (
    httpStatus === 503 ||
    httpStatus === 504 ||
    combined.includes('UNAVAILABLE') ||
    combined.includes('OVERLOADED') ||
    combined.includes('DEADLINE_EXCEEDED')
  ) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Gemini is temporarily busy. Please try again in a few seconds.',
      retryable: true,
      diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
    };
  }

  return {
    status: 500,
    code: 'SERVER_ERROR',
    message: apiMessage
      ? `Gemini service error: ${apiMessage}`
      : 'Unable to complete the AI request right now. Please try again in a moment.',
    retryable: httpStatus === 500 || httpStatus === 502,
    diagnostic: `${httpStatus ?? ''} ${apiStatus ?? ''} ${apiMessage}`.trim(),
  };
}

function buildGeminiChatContents(
  history: unknown[],
  currentMessage: string
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const item of history) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof (item as { role?: unknown }).role !== 'string' ||
      typeof (item as { content?: unknown }).content !== 'string'
    ) {
      continue;
    }
    const text = (item as { content: string }).content.trim().slice(0, 2000);
    if (!text) continue;

    const role: 'user' | 'model' =
      (item as { role: string }).role === 'assistant' || (item as { role: string }).role === 'model'
        ? 'model'
        : 'user';

    // Gemini multi-turn requests must start with a 'user' turn (skip leading welcome assistant turns)
    if (normalized.length === 0 && role === 'model') {
      continue;
    }

    // Merge consecutive turns of the same role so turns strictly alternate user/model
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${text}`.slice(0, 3000);
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }

  const prev = normalized[normalized.length - 1];
  if (prev && prev.role === 'user') {
    prev.parts[0].text = `${prev.parts[0].text}\n\n${currentMessage}`.slice(0, 3000);
  } else {
    normalized.push({ role: 'user', parts: [{ text: currentMessage }] });
  }

  return normalized;
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      const classified = classifyGeminiError(err);
      if (!classified.retryable || attempt >= maxRetries) {
        throw err;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
    }
  }
}

async function withGeminiModelFallback<T>(
  runner: (model: string, isPrimary: boolean) => Promise<T>
): Promise<T> {
  try {
    return await withTransientRetry(() => runner(MODEL_NAME, true), 1);
  } catch (primaryErr) {
    const classified = classifyGeminiError(primaryErr);
    const shouldTryFallback =
      classified.code === 'SERVICE_UNAVAILABLE' ||
      classified.code === 'QUOTA_EXCEEDED' ||
      classified.code === 'MODEL_NOT_FOUND';

    if (!shouldTryFallback) {
      throw primaryErr;
    }

    console.warn(
      `[NEXT] Primary model ${MODEL_NAME} returned ${classified.code}; retrying with ${FALLBACK_MODEL_NAME}.`
    );
    return await withTransientRetry(() => runner(FALLBACK_MODEL_NAME, false), 1);
  }
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PLAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Clear, concise title of the life plan (3-8 words).' },
    description: { type: Type.STRING, description: 'Helpful 1-2 sentence overview of the plan goal.' },
    category: {
      type: Type.STRING,
      description:
        'One of: Relocation, Travel, Career, Education, Business, Finance, Health, Home, Event, Personal.',
    },
    targetDate: {
      type: Type.STRING,
      description: 'Target completion date in YYYY-MM-DD format.',
    },
    currency: {
      type: Type.STRING,
      description: '3-letter ISO currency code such as USD, EUR, GBP, INR, JPY.',
    },
    timelinePhases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          timeframe: { type: Type.STRING, description: 'e.g. Week 1-2 or Days 1-7' },
          summary: { type: Type.STRING },
        },
        required: ['title', 'timeframe', 'summary'],
      },
    },
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          phase: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'high, medium, or low' },
          dueDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
          dependsOn: { type: Type.STRING, description: 'Optional prerequisite task title or empty string' },
          subtasks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'phase', 'priority', 'dueDate', 'subtasks'],
      },
    },
    milestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          date: { type: Type.STRING, description: 'YYYY-MM-DD' },
        },
        required: ['title', 'date'],
      },
    },
    requiredDocuments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['name', 'category', 'notes'],
      },
    },
    expenses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          amount: { type: Type.NUMBER },
          category: { type: Type.STRING },
        },
        required: ['label', 'amount', 'category'],
      },
    },
    reminders: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          date: { type: Type.STRING, description: 'YYYY-MM-DD' },
        },
        required: ['title', 'date'],
      },
    },
    aiSuggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'title',
    'description',
    'category',
    'targetDate',
    'currency',
    'timelinePhases',
    'tasks',
    'milestones',
    'requiredDocuments',
    'expenses',
    'reminders',
    'aiSuggestions',
  ],
};

const SUGGESTIONS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          rationale: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'high, medium, or low' },
        },
        required: ['title', 'rationale', 'priority'],
      },
    },
  },
  required: ['suggestions'],
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // Health & AI availability check
  app.get('/api/health', (_req: Request, res: Response) => {
    const ai = createGeminiClient();
    res.json({
      status: 'ok',
      aiConfigured: ai !== null,
      model: MODEL_NAME,
    });
  });

  // Structured AI Life Plan Generator
  app.post('/api/ai/generate-plan', async (req: Request, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const horizon = typeof req.body?.horizon === 'string' ? req.body.horizon.trim().slice(0, 80) : '';
    const todayIso =
      typeof req.body?.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.todayIso)
        ? req.body.todayIso
        : new Date().toISOString().slice(0, 10);

    if (prompt.length < 5 || prompt.length > 1500) {
      res.status(400).json({ error: 'Please describe your situation in 5 to 1500 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets, or use the manual plan builder.',
      });
      return;
    }

    try {
      const systemInstruction = [
        'You are NEXT, a calm, pragmatic, globally aware personal life operating system.',
        `Today's date is ${todayIso}. All suggested dates MUST be realistic dates on or after ${todayIso}.`,
        'Create a deeply practical, actionable, region-aware structured life plan tailored specifically to the user situation.',
        'Include 3-4 timeline phases, 6-9 concrete tasks with 2-3 clear subtasks each, 3-4 milestones, 3-5 required documents, 3-5 realistic estimated expenses (use the local currency relevant to the situation), 3-4 key reminders, and 3-4 insightful next-step suggestions.',
        'Avoid generic filler. Be specific, human, and globally knowledgeable.',
      ].join(' ');

      const userContent = horizon
        ? `User situation: ${prompt}\nPreferred timeframe: ${horizon}`
        : `User situation: ${prompt}`;

      const response = await withGeminiModelFallback((model, isPrimary) =>
        ai.models.generateContent({
          model,
          contents: userContent,
          config: {
            systemInstruction,
            ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: PLAN_RESPONSE_SCHEMA,
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from Gemini. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ plan: parsed });
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[NEXT] Plan generation error (${classified.code}):`, classified.diagnostic);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  // Streaming Ask NEXT conversational endpoint (SSE)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];
    const contextSummary =
      typeof req.body?.contextSummary === 'string' ? req.body.contextSummary.slice(0, 6000) : '';

    if (message.length < 1 || message.length > 2000) {
      res.status(400).json({ error: 'Message must be between 1 and 2000 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to chat with NEXT.',
        code: 'AUTH_ERROR',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    try {
      const systemInstruction = [
        'You are NEXT, a thoughtful, calm, high-clarity personal life assistant inside the NEXT Life OS app.',
        'Your core philosophy is: "Know what to do next."',
        'Give concise, well-structured, practical guidance tailored to the user’s real plans, deadlines, and daily focus tasks.',
        'When the user asks "What should I do next?", reference their actual pending tasks, overdue items, or upcoming milestones from the workspace context below.',
        'Format responses cleanly with short paragraphs and crisp numbered or dashed lists when helpful. Write in clean plain text without raw markdown syntax such as **asterisks** or ### headings. Avoid fluff, corporate jargon, or emoji overload.',
        contextSummary ? `\nCurrent user workspace context:\n${contextSummary}` : '',
      ].join('\n');

      const transcript = buildGeminiChatContents(history, message);

      const stream = await withGeminiModelFallback((model, isPrimary) =>
        ai.models.generateContentStream({
          model,
          contents: transcript,
          config: {
            systemInstruction,
            ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          },
        })
      );

      let emittedAnyChunk = false;
      for await (const chunk of stream) {
        if (clientClosed) break;
        const text = chunk.text;
        if (text) {
          emittedAnyChunk = true;
          res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
        }
      }

      if (!clientClosed) {
        if (!emittedAnyChunk) {
          res.write(
            `data: ${JSON.stringify({
              type: 'error',
              code: 'SERVER_ERROR',
              error: 'Gemini returned an empty response. Please try regenerating.',
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[NEXT] Chat stream error (${classified.code}):`, classified.diagnostic);
      if (!clientClosed && !res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'error',
            code: classified.code,
            error: classified.message,
          })}\n\n`
        );
        res.end();
      }
    }
  });

  // Contextual Plan Suggestions
  app.post('/api/ai/plan-suggestions', async (req: Request, res: Response) => {
    const planSummary = typeof req.body?.planSummary === 'string' ? req.body.planSummary.trim() : '';
    if (planSummary.length < 10 || planSummary.length > 5000) {
      res.status(400).json({ error: 'Valid plan summary is required.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'AUTH_ERROR',
      });
      return;
    }

    try {
      const response = await withGeminiModelFallback((model, isPrimary) =>
        ai.models.generateContent({
          model,
          contents: `Analyze this active personal plan and suggest 4 concrete, non-duplicate high-impact next actions or blind-spot checks:\n\n${planSummary}`,
          config: {
            systemInstruction:
              'You are NEXT. Return concise, practical suggestions tailored specifically to the plan details provided.',
            ...(isPrimary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: SUGGESTIONS_SCHEMA,
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"suggestions":[]}').trim());
      res.json(parsed);
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[NEXT] Suggestions error (${classified.code}):`, classified.diagnostic);
      res.status(classified.status).json({ error: classified.message, code: classified.code });
    }
  });

  // Mount Vite dev middleware or serve static production dist/
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXT server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXT server:', err);
  process.exit(1);
});
