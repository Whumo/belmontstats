"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, RotateCcw, WifiOff, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AIOverviewCard } from "./ai-overview-card";
import { EntityCardGrid } from "./entity-card-grid";
import { FollowUpChips } from "./follow-up-chips";
import type {
  AutocompleteSuggestion,
  ConversationalTurn,
  SearchResponse,
} from "@/lib/ai-search/types";

export function SearchForm() {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ConversationalTurn[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [isOffline, setIsOffline] = useState(false);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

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
    setSubmitting(true);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
      setError("You are currently offline. Check your internet connection.");
      setLastFailedQuery(trimmed);
      setSubmitting(false);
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

      const newTurn: ConversationalTurn = {
        id: crypto.randomUUID(),
        question: trimmed,
        overview: body.overview || body.answer,
        sourceUrl: body.sourceUrl,
        entities: body.entities || [],
        followUpChips: body.followUpChips || [],
        timestamp: Date.now(),
      };

      setConversationId(body.conversationId ?? null);
      setTurns((prev) => [...prev, newTurn]);
      setQuestion("");

      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Something went wrong";
      setError(errMsg);
      setLastFailedQuery(trimmed);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    executeSearch(question);
  }

  function handleChipSelect(chipQuery: string) {
    executeSearch(chipQuery);
  }

  function handleResetTopic() {
    setTurns([]);
    setConversationId(null);
    setQuestion("");
    setError(null);
    setLastFailedQuery(null);
    setSuggestions([]);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }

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

      {/* Main Conversation Stream */}
      {turns.length > 0 && (
        <div role="status" className="space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-slate-800">
            <span className="text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
              Active Conversation ({turns.length} {turns.length === 1 ? "query" : "queries"})
            </span>
            <button
              type="button"
              onClick={handleResetTopic}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 transition hover:border-maroon hover:text-maroon dark:border-slate-800 dark:bg-slate-900 dark:text-gray-300 dark:hover:border-rose-400 dark:hover:text-rose-400"
            >
              <RotateCcw size={12} />
              <span>New Topic</span>
            </button>
          </div>

          {turns.map((turn, index) => (
            <motion.div
              key={turn.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 sm:p-6"
            >
              {/* Question bubble */}
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-maroon text-2xs font-bold text-white dark:bg-rose-900 dark:text-rose-200">
                  Q
                </span>
                <h2 className="text-base font-bold text-navy dark:text-white sm:text-lg">
                  {turn.question}
                </h2>
              </div>

              {/* Synthesized Google AI Overview card */}
              <AIOverviewCard
                overview={turn.overview}
                sourceUrl={turn.sourceUrl}
              />

              {/* Linked entity cards (athletes, teams, box scores) */}
              {turn.entities.length > 0 && (
                <div className="pt-2">
                  <EntityCardGrid entities={turn.entities} />
                </div>
              )}

              {/* Follow-up question chips on the latest turn */}
              {index === turns.length - 1 && turn.followUpChips.length > 0 && (
                <div className="pt-2">
                  <FollowUpChips
                    chips={turn.followUpChips}
                    onSelect={handleChipSelect}
                    disabled={submitting}
                  />
                </div>
              )}
            </motion.div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Primary Input Container */}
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
                  ? "Ask a follow up question or switch topics..."
                  : "Search an athlete, team, game, or ask a question"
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
              <span>{submitting ? "Searching..." : "Ask"}</span>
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

        {/* Starter Suggestion Chips (when no query has been entered yet) */}
        {turns.length === 0 && (
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
              <Sparkles size={12} className="text-maroon dark:text-rose-400" />
              <span>Suggested starter questions:</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[
                "Who scored the most goals?",
                "What was their previous match?",
                "Next upcoming game?",
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => executeSearch(starter)}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-600 transition hover:border-maroon hover:bg-rose-50/50 hover:text-maroon dark:border-slate-800 dark:bg-slate-800 dark:text-gray-300 dark:hover:border-rose-400 dark:hover:text-rose-300"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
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
