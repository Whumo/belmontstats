"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Send, RotateCcw, WifiOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AIOverviewCard, renderMarkdownBlocks } from "./ai-overview-card";
import { AIOverviewSkeleton } from "./ai-overview-skeleton";
import { EntityCardGrid } from "./entity-card-grid";
import type {
  AutocompleteSuggestion,
  ConversationalTurn,
  SearchResponse,
} from "@/lib/ai-search/types";

interface SearchFormProps {
  initialQuery?: string;
  redirectOnSubmit?: boolean;
}

const ACTIVE_CHAT_STORAGE_KEY = "belmont_active_chat_v1";
const QUERY_CACHE_STORAGE_KEY = "belmont_query_cache_v1";
const QUERY_CACHE_TTL_MS = 15 * 60 * 1000;

function loadStoredChat(): {
  conversationId: string | null;
  turns: ConversationalTurn[];
} {
  if (typeof window === "undefined") {
    return { conversationId: null, turns: [] };
  }
  try {
    const raw = window.localStorage.getItem(ACTIVE_CHAT_STORAGE_KEY);
    if (!raw) return { conversationId: null, turns: [] };
    const parsed = JSON.parse(raw) as {
      conversationId?: string | null;
      turns?: ConversationalTurn[];
    };
    return {
      conversationId:
        typeof parsed.conversationId === "string" ? parsed.conversationId : null,
      turns: Array.isArray(parsed.turns) ? parsed.turns : [],
    };
  } catch {
    return { conversationId: null, turns: [] };
  }
}

function saveStoredChat(
  conversationId: string | null,
  turns: ConversationalTurn[],
) {
  if (typeof window === "undefined") return;
  try {
    if (turns.length === 0) {
      window.localStorage.removeItem(ACTIVE_CHAT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      ACTIVE_CHAT_STORAGE_KEY,
      JSON.stringify({ conversationId, turns: turns.slice(-20) }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function getCachedQueryTurn(
  normalizedKey: string,
): Omit<ConversationalTurn, "id" | "timestamp"> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<
      string,
      { expiresAt: number; turn: Omit<ConversationalTurn, "id" | "timestamp"> }
    >;
    const entry = map[normalizedKey];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) return null;
    return entry.turn;
  } catch {
    return null;
  }
}

function setCachedQueryTurn(
  normalizedKey: string,
  turn: Omit<ConversationalTurn, "id" | "timestamp">,
) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
    const map = raw
      ? (JSON.parse(raw) as Record<
          string,
          { expiresAt: number; turn: Omit<ConversationalTurn, "id" | "timestamp"> }
        >)
      : {};
    map[normalizedKey] = {
      expiresAt: Date.now() + QUERY_CACHE_TTL_MS,
      turn,
    };
    window.localStorage.setItem(QUERY_CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function SearchForm({ initialQuery, redirectOnSubmit }: SearchFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isSearchPage = pathname === "/search";

  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ConversationalTurn[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingQuery, setPendingQuery] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [isOffline, setIsOffline] = useState(false);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastAutoExecutedQueryRef = useRef<string | null>(null);

  // Hydrate active chat thread silently from localStorage on mount
  useEffect(() => {
    const stored = loadStoredChat();
    if (stored.turns.length > 0) {
      setTurns(stored.turns);
      setConversationId(stored.conversationId);
    }
    setHydrated(true);
  }, []);

  // Persist current chat thread silently whenever turns update
  useEffect(() => {
    if (!hydrated) return;
    saveStoredChat(conversationId, turns);
  }, [turns, conversationId, hydrated]);

  // Monitor browser network status
  useEffect(() => {
    function handleOnline() {
      setIsOffline(false);
    }
    function handleOffline() {
      setIsOffline(true);
    }

    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  // Autocomplete debounce
  function handleChange(value: string) {
    setQuestion(value);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    if (value.trim().length === 0) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: value });
        const response = await fetch(`/api/search/autocomplete?${params}`);
        const body = await response.json();
        setSuggestions(response.ok ? (body.results ?? []) : []);
      } catch {
        setSuggestions([]);
      }
    }, 200);
  }

  async function executeSearch(queryToSubmit: string) {
    const trimmed = queryToSubmit.trim();
    if (trimmed.length === 0) return;

    setSuggestions([]);
    setError(null);
    setLastFailedQuery(null);
    setPendingQuery(trimmed);
    setSubmitting(true);

    // Check silent local query cache
    const cacheKey =
      turns.length === 0
        ? trimmed.toLowerCase()
        : `${conversationId ?? "chat"}:${turns.length}:${trimmed.toLowerCase()}`;
    const cachedHit = getCachedQueryTurn(cacheKey);
    if (cachedHit) {
      const restoredTurn: ConversationalTurn = {
        ...cachedHit,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
      };
      const nextConvId = conversationId ?? crypto.randomUUID();
      setConversationId(nextConvId);
      setTurns((prev) => [...prev, restoredTurn]);
      setQuestion("");
      setSubmitting(false);
      setPendingQuery(null);
      if (typeof window !== "undefined" && window.location.pathname === "/search") {
        window.history.replaceState(null, "", `/search?q=${encodeURIComponent(trimmed)}`);
      }
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
      setError("You are currently offline. Check your internet connection.");
      setLastFailedQuery(trimmed);
      setSubmitting(false);
      setPendingQuery(null);
      return;
    }

    try {
      const historyPayload = turns.map((t) => ({
        question: t.question,
        answer: t.overview,
      }));

      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          conversationId,
          history: historyPayload,
        }),
      });

      const body = (await response.json().catch(() => null)) as
        | (SearchResponse & { message?: string })
        | null;

      if (!response.ok || !body) {
        throw new Error(body?.message ?? "Search service is temporarily unavailable");
      }

      const turnData = {
        question: trimmed,
        overview: body.overview || body.answer,
        sourceUrl: body.sourceUrl,
        entities: body.entities || [],
        followUpChips: body.followUpChips || [],
      };

      setCachedQueryTurn(cacheKey, turnData);

      const newTurn: ConversationalTurn = {
        id: crypto.randomUUID(),
        ...turnData,
        timestamp: Date.now(),
      };

      setConversationId(body.conversationId ?? null);
      setTurns((prev) => [...prev, newTurn]);
      setQuestion("");

      if (typeof window !== "undefined" && window.location.pathname === "/search") {
        window.history.replaceState(null, "", `/search?q=${encodeURIComponent(trimmed)}`);
      }

      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Something went wrong";
      setError(errMsg);
      setLastFailedQuery(trimmed);
    } finally {
      setSubmitting(false);
      setPendingQuery(null);
    }
  }

  // Auto-run query on mount if present in URL query string or initialQuery prop
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname && !pathname.startsWith("/search")) return;

    const urlParams = new URLSearchParams(window.location.search);
    const qFromUrl = urlParams.get("q");
    const queryToRun = (initialQuery ?? qFromUrl)?.trim();

    if (queryToRun && lastAutoExecutedQueryRef.current !== queryToRun) {
      lastAutoExecutedQueryRef.current = queryToRun;
      setQuestion(queryToRun);
      executeSearch(queryToRun);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, pathname]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length === 0) return;

    if (redirectOnSubmit || !isSearchPage) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
      return;
    }

    executeSearch(trimmed);
  }

  function handleResetTopic() {
    setTurns([]);
    setConversationId(null);
    setQuestion("");
    setError(null);
    setLastFailedQuery(null);
    setSuggestions([]);
    lastAutoExecutedQueryRef.current = null;
    saveStoredChat(null, []);
    if (typeof window !== "undefined" && window.location.pathname === "/search") {
      window.history.replaceState(null, "", "/search");
    }
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }

  const latestTurn = turns.length > 0 ? turns[turns.length - 1] : null;
  const priorTurns = submitting ? turns : turns.length > 1 ? turns.slice(0, -1) : [];

  return (
    <div className="space-y-6 text-left">
      {/* Offline Alert Banner */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-xs dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-200"
          >
            <WifiOff size={18} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <span className="font-semibold">Offline Mode Active.</span> Showing cached and locally available records.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Chat Conversation Stream */}
      {(turns.length > 0 || (submitting && pendingQuery)) && (
        <div role="status" className="space-y-4">
          <div className="flex items-center justify-end border-b border-gray-100 pb-2 dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetTopic}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 transition hover:border-maroon hover:text-maroon dark:border-slate-800 dark:bg-slate-900 dark:text-gray-300 dark:hover:border-rose-400 dark:hover:text-rose-400"
            >
              <RotateCcw size={12} />
              <span>New Topic</span>
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 sm:p-6">
            {/* Previous turns remain visible in the chat stream even while a new AI response is loading */}
            {priorTurns.length > 0 && (
              <div className="space-y-4 border-b border-gray-100 pb-4 dark:border-slate-800">
                {priorTurns.map((t) => (
                  <div key={t.id} className="space-y-2.5">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-navy px-4 py-2 text-xs font-semibold text-white dark:bg-slate-800">
                        {t.question}
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div className="max-w-[92%] space-y-2 rounded-2xl rounded-tl-xs border border-gray-100 bg-gray-50/80 px-4 py-3 text-xs leading-relaxed text-gray-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200">
                        {renderMarkdownBlocks(t.overview)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* If submitting, show the new user question bubble and the Framer Motion skeleton loading screen */}
            {submitting ? (
              <div className="space-y-4">
                {pendingQuery && (
                  <div className="flex justify-end">
                    <div className="inline-flex max-w-[85%] items-center gap-2.5 rounded-2xl rounded-tr-xs bg-maroon px-4 py-2.5 text-sm font-semibold text-white shadow-2xs dark:bg-rose-900">
                      <span>{pendingQuery}</span>
                    </div>
                  </div>
                )}
                <AIOverviewSkeleton query={pendingQuery} />
              </div>
            ) : (
              latestTurn && (
                <motion.div
                  key={latestTurn.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  {/* User Question Chat Bubble */}
                  <div className="flex justify-end">
                    <div className="inline-flex max-w-[85%] items-center gap-2.5 rounded-2xl rounded-tr-xs bg-maroon px-4 py-2.5 text-sm font-semibold text-white shadow-2xs dark:bg-rose-900">
                      <span>{latestTurn.question}</span>
                    </div>
                  </div>

                  {/* Single Synthesized Google AI Overview card */}
                  <AIOverviewCard
                    overview={latestTurn.overview}
                    sourceUrl={latestTurn.sourceUrl}
                  />

                  {/* Linked entity cards (athletes, teams, box scores) */}
                  {latestTurn.entities.length > 0 && (
                    <div className="pt-2">
                      <EntityCardGrid entities={latestTurn.entities} />
                    </div>
                  )}
                </motion.div>
              )
            )}
          </div>
          <div ref={bottomRef} />
        </div>
      )}

      {/* Primary Chat Input Bar */}
      <div className="relative rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="question" className="sr-only">
            Search or ask a question
          </label>
          <div className="relative flex-1">
            <input
              ref={inputRef}
              id="question"
              value={question}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={
                turns.length > 0
                  ? "Reply with a follow up question..."
                  : "Ask a question or search an athlete, team, or game"
              }
              required
              autoComplete="off"
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50/90 px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-maroon focus:bg-white focus:ring-2 focus:ring-maroon/20 dark:border-slate-800 dark:bg-slate-800/80 dark:text-white dark:focus:border-rose-400 dark:focus:bg-slate-800"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || question.trim().length === 0}
              className="font-display inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-maroon px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-sm transition hover:bg-maroon-dark disabled:opacity-50 dark:bg-rose-900 dark:hover:bg-rose-800"
            >
              <Send size={14} />
              <span>{submitting ? "Thinking..." : "Send"}</span>
            </button>

            {turns.length > 0 && (
              <button
                type="button"
                onClick={handleResetTopic}
                title="Reset conversation and start a new topic"
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-slate-800 dark:bg-slate-800 dark:text-gray-300 dark:hover:bg-slate-700"
              >
                <RotateCcw size={14} />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </form>

        {/* As-you-type Suggestions Dropdown */}
        {suggestions.length > 0 && (
          <ul className="absolute top-full right-0 left-0 z-20 mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-lg dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {suggestions.map((s) => (
              <li key={`${s.kind}:${s.id}`}>
                <Link
                  href={s.url}
                  onClick={() => setSuggestions([])}
                  className="flex items-center justify-between px-4 py-3 text-sm text-gray-800 transition hover:bg-rose-50/50 hover:text-maroon dark:text-gray-200 dark:hover:bg-slate-800 dark:hover:text-rose-300"
                >
                  <span className="font-medium">{s.label}</span>
                  <span className="rounded-md bg-gray-100 px-2 py-0.5 text-2xs font-semibold text-gray-500 uppercase dark:bg-slate-800 dark:text-gray-400">
                    {s.kind}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Error / Offline Alert */}
        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/70">
            <p role="alert" className="text-sm font-medium text-red-800 dark:text-red-300">
              {error}
            </p>
            {lastFailedQuery && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => executeSearch(lastFailedQuery)}
                  className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 dark:bg-red-900 dark:hover:bg-red-800"
                >
                  Try Again
                </button>
                <Link
                  href="/"
                  className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-slate-800"
                >
                  Browse Teams on Home Page
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
