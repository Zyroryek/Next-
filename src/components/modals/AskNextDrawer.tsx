import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { NextAppIcon } from '../ui/BrandLogo';
import { streamAskNextChat } from '../../services/aiService';
import { buildWorkspaceContextSummary } from '../../utils/planLogic';
import type { ChatMessage } from '../../types/next';

const SUGGESTED_PROMPTS = [
  'What should I do next today?',
  'Help me map out my top priorities for this week',
  'Help me prepare for a major life transition',
  'Help me organise my daily life without burnout',
];

export function AskNextDrawer() {
  const {
    askNextOpen,
    closeAskNext,
    askNextPendingQuery,
    consumeAskNextPendingQuery,
    chatHistory,
    setChatHistory,
    clearChatHistory,
    plans,
    standaloneTasks,
    preferences,
    showToast,
  } = useNext();

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [includeContext, setIncludeContext] = useState(preferences.privacy.sharePlanContextWithAi);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setIncludeContext(preferences.privacy.sharePlanContextWithAi);
  }, [preferences.privacy.sharePlanContextWithAi]);

  const contextSummary = useMemo(
    () => (includeContext ? buildWorkspaceContextSummary(plans, standaloneTasks) : ''),
    [includeContext, plans, standaloneTasks]
  );

  useEffect(() => {
    if (askNextOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [askNextOpen, chatHistory.length, streaming]);

  // Abort active stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleClose = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    closeAskNext();
  }, [closeAskNext]);

  const handleClearHistory = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    clearChatHistory();
  }, [clearChatHistory]);

  // Escape key dismissal & mobile background scroll lock
  useEffect(() => {
    if (!askNextOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [askNextOpen, handleClose]);

  const sendMessage = useCallback(
    async (rawText: string, baseHistory?: ChatMessage[]) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      const userMsg: ChatMessage = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };
      const assistantId = `msg_a_${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
      };

      const historySnapshot = baseHistory ?? chatHistory;
      setChatHistory([...historySnapshot, userMsg, assistantPlaceholder]);
      setInput('');
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const res = await streamAskNextChat({
        message: text,
        history: historySnapshot,
        contextSummary,
        signal: controller.signal,
        onChunk: (delta) => {
          setChatHistory((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + delta } : m
            )
          );
        },
      });

      setStreaming(false);
      abortRef.current = null;

      if (res.aborted) {
        setChatHistory((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.content.trim()))
        );
        return;
      }

      if (!res.ok) {
        setChatHistory((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: res.error || 'Unable to generate a response right now.',
                  error: true,
                }
              : m
          )
        );
      } else {
        setChatHistory((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.content.trim()
              ? {
                  ...m,
                  content: 'I did not receive any response text. Please try regenerating.',
                  error: true,
                }
              : m
          )
        );
      }
    },
    [chatHistory, contextSummary, setChatHistory, streaming]
  );

  useEffect(() => {
    if (askNextOpen && askNextPendingQuery && !streaming) {
      const pending = askNextPendingQuery;
      consumeAskNextPendingQuery();
      void sendMessage(pending);
    }
  }, [askNextOpen, askNextPendingQuery, consumeAskNextPendingQuery, sendMessage, streaming]);

  function handleCopy(msg: ChatMessage) {
    const markCopied = () => {
      setCopiedId(msg.id);
      showToast('Response copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 1800);
    };

    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = msg.content;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markCopied();
      } catch {
        showToast('Could not copy automatically. Please select and copy text.', 'error');
      }
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg.content).then(markCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function handleRegenerate(assistantMsgIndex: number) {
    if (streaming) return;
    // Find preceding user message
    const prevUserIdx = assistantMsgIndex - 1;
    const prevUser = chatHistory[prevUserIdx];
    if (!prevUser || prevUser.role !== 'user') return;
    const trimmedHistory = chatHistory.slice(0, prevUserIdx);
    void sendMessage(prevUser.content, trimmedHistory);
  }

  const activePlanCount = plans.filter((p) => p.status !== 'completed').length;

  return (
    <AnimatePresence>
      {askNextOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Ask NEXT AI Assistant"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#05060B]/55 dark:bg-black/75 backdrop-blur-md"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="relative w-full max-w-xl h-[100dvh] flex flex-col bg-[#F9F9FC]/96 dark:bg-[#0B0D18]/96 backdrop-blur-3xl border-l border-[#10121B]/10 dark:border-white/12 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.6)] overflow-hidden"
          >
            {/* Subtle top zenith bloom */}
            <div
              className="pointer-events-none absolute -top-24 right-0 w-72 h-56 rounded-full bg-[#3563E9]/14 dark:bg-[#3563E9]/22 blur-3xl"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-white/25 to-transparent pointer-events-none" />

            {/* Header */}
            <div className="relative flex items-center justify-between gap-2.5 px-4 sm:px-6 pt-safe pb-3.5 sm:py-4 border-b border-[#10121B]/[0.07] dark:border-white/[0.08]">
              <div className="flex items-center gap-3 min-w-0">
                <NextAppIcon size="md" alt="NEXT AI" />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold tracking-tight text-[#10121B] dark:text-white leading-tight">
                    Ask NEXT
                  </h2>
                  <p className="text-xs text-[#55586B] dark:text-[#9CA0B8] mt-0.5 truncate">
                    {includeContext
                      ? `Context-aware · Reading ${activePlanCount} active plans & today’s focus`
                      : 'General mode · Plan context paused'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIncludeContext((v) => !v)}
                  className={`px-3 sm:px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap active:scale-[0.96] ${
                    includeContext
                      ? 'bg-[#3563E9]/12 dark:bg-[#5B8CFF]/20 text-[#2E54C8] dark:text-[#B4C8FF]'
                      : 'bg-[#10121B]/[0.06] dark:bg-white/[0.08] text-[#55586B] dark:text-[#A4A8BE]'
                  }`}
                >
                  {includeContext ? 'Context On' : 'Context Off'}
                </button>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  aria-label="Clear conversation history"
                  className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full glass-circle-btn text-[#55586B] dark:text-[#A4A8BE] hover:text-rose-600 dark:hover:text-rose-400 active:scale-[0.95]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close Ask NEXT"
                  className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full glass-circle-btn text-[#55586B] dark:text-[#A4A8BE] hover:text-[#10121B] dark:hover:text-white active:scale-[0.95]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="relative flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-4">
              {chatHistory.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isEmptyStreaming = !isUser && streaming && idx === chatHistory.length - 1 && !msg.content;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-[22px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#10121B] text-white dark:bg-white dark:text-[#090B12] rounded-br-md shadow-[0_10px_28px_-12px_rgba(16,18,27,0.35)]'
                          : msg.error
                            ? 'bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 rounded-bl-md'
                            : 'bg-white/85 dark:bg-white/[0.06] border border-[#10121B]/[0.08] dark:border-white/[0.10] text-[#10121B] dark:text-[#ECEEF8] rounded-bl-md backdrop-blur-xl shadow-[0_8px_24px_-14px_rgba(16,18,27,0.16)]'
                      }`}
                    >
                      {isEmptyStreaming ? (
                        <div className="flex items-center gap-1.5 py-1" aria-label="NEXT is thinking">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4B56E8] dark:bg-[#8CA8FF] animate-bounce [animation-delay:-0.2s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4B56E8] dark:bg-[#8CA8FF] animate-bounce [animation-delay:-0.1s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4B56E8] dark:bg-[#8CA8FF] animate-bounce" />
                        </div>
                      ) : msg.error ? (
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{msg.content}</span>
                        </div>
                      ) : (
                        msg.content
                      )}
                    </div>

                    {!isUser && !isEmptyStreaming && idx > 0 && (
                      <div className="flex items-center gap-2 mt-1.5 px-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#55586B] dark:text-[#9CA0B8] hover:text-[#10121B] dark:hover:text-white transition-colors"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#2E8B6E]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <span className="text-[#10121B]/20 dark:text-white/20" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          disabled={streaming}
                          onClick={() => handleRegenerate(idx)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#55586B] dark:text-[#9CA0B8] hover:text-[#10121B] dark:hover:text-white disabled:opacity-40 transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Suggested Prompts */}
            {chatHistory.length <= 2 && !streaming && (
              <div className="relative px-5 sm:px-6 pb-2.5 flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="text-left text-xs px-3.5 py-2 rounded-full bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/[0.08] dark:border-white/[0.10] text-[#383B4D] dark:text-[#C8CCE0] hover:border-[#5752D6]/40 dark:hover:border-[#8C82FF]/45 hover:bg-white dark:hover:bg-white/[0.10] transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="relative px-4 pt-3 sm:p-5 border-t border-[#10121B]/[0.07] dark:border-white/[0.08] pb-safe"
            >
              <div className="flex items-center gap-2 rounded-full bg-white/92 dark:bg-white/[0.07] border border-[#10121B]/12 dark:border-white/14 pl-4 sm:pl-5 pr-1.5 py-1.5 shadow-[0_12px_32px_-16px_rgba(16,18,27,0.2)] focus-within:border-[#5752D6] dark:focus-within:border-[#8C82FF] transition-colors">
                <input
                  type="text"
                  aria-label="Ask NEXT a question"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask NEXT what to do next..."
                  disabled={streaming}
                  className="flex-1 bg-transparent text-[16px] sm:text-sm text-[#10121B] dark:text-white placeholder:text-[#8E92A8] focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  disabled={streaming || !input.trim()}
                  aria-label="Send message to NEXT"
                  className="min-w-[42px] min-h-[42px] rounded-full btn-monochrome flex items-center justify-center disabled:opacity-35 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
