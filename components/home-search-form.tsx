"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Send } from "lucide-react";

export function HomeSearchForm() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative flex w-full max-w-lg items-center gap-2"
    >
      <div className="relative flex-1">
        <label htmlFor="home-search-input" className="sr-only">
          Search athletes, teams, or games
        </label>
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
        />
        <input
          id="home-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search an athlete, team, game, or ask a question..."
          className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50/90 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-maroon focus:bg-white focus:ring-2 focus:ring-maroon/20 dark:border-slate-800 dark:bg-slate-800/80 dark:text-white dark:focus:border-rose-400 dark:focus:bg-slate-800"
        />
      </div>
      <button
        type="submit"
        disabled={query.trim().length === 0}
        className="font-display inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-maroon px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-sm transition hover:bg-maroon-dark disabled:opacity-50 dark:bg-rose-900 dark:hover:bg-rose-800"
      >
        <Send size={14} />
        <span>Ask</span>
      </button>
    </form>
  );
}
