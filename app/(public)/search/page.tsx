import { Sparkles } from "lucide-react";
import { SearchForm } from "./search-form";

export const metadata = {
  title: "Varsity Sports Search | Belmont Stats",
  description:
    "Ask conversational questions about Belmont varsity schedules, box scores, and athlete season statistics.",
};

export default function SearchPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 text-xs font-semibold tracking-wide text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
          <Sparkles size={13} className="text-amber-600 dark:text-amber-400" />
          <span>Conversational Sports Search</span>
        </div>
        <h1 className="athletic-title mt-3 text-2xl font-bold text-navy dark:text-white sm:text-3xl md:text-4xl">
          Varsity AI Overview
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base">
          Ask questions about varsity schedules, game box scores, or athlete stats.
          Follow up with questions to explore team trends and match details.
        </p>
      </div>

      <SearchForm />
    </main>
  );
}
