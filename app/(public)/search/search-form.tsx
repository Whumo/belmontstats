"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";

interface SearchResult {
  answer: string;
  sourceUrl: string | null;
}

interface Suggestion {
  kind: "athlete" | "team" | "game";
  id: string;
  label: string;
  url: string;
}

/**
 * 003-v3-roadmap/search-architecture User Stories 1-3: one input, dual
 * behavior. As-you-type suggestions (structured lookup, no LLM call) show
 * below the box; submitting without picking one routes to the full
 * question-answering path instead (FR-003/FR-004).
 */
export function SearchForm() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuggestions([]);
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setResult(body as SearchResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 text-left shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="question" className="sr-only">
          Search or ask a question
        </label>
        <input
          id="question"
          value={question}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search an athlete, team, game — or ask a question"
          required
          autoComplete="off"
          className="min-h-11 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-maroon"
        />
        <button
          type="submit"
          disabled={submitting || question.trim().length === 0}
          className="font-display flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-maroon px-6 py-2.5 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-maroon-light disabled:opacity-50"
        >
          <Send size={14} />
          {submitting ? "Searching..." : "Ask"}
        </button>
      </form>
      {suggestions.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white shadow-sm">
          {suggestions.map((s) => (
            <li key={`${s.kind}:${s.id}`}>
              <Link
                href={s.url}
                onClick={() => setSuggestions([])}
                className="block px-4 py-2.5 text-sm text-ink hover:bg-surface-muted"
              >
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className="mt-4 rounded-xl bg-surface-muted p-4">
          <p className="text-sm text-ink">{result.answer}</p>
          {result.sourceUrl && (
            <Link
              href={result.sourceUrl}
              className="font-display mt-2 inline-block text-xs font-semibold tracking-widest text-maroon uppercase hover:underline"
            >
              View source
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
