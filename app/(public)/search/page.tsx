import type { Metadata } from "next";
import { defaultChips } from "@/lib/ai-search/chips";
import { getNameIndex } from "@/lib/ai-search/name-index";
import { answerQuestion } from "@/lib/ai-search/orchestrator";
import { MAX_QUESTION_LENGTH, type SearchApiResponse } from "@/lib/ai-search/types";
import { SearchChat } from "./search-chat";

export const metadata: Metadata = {
  title: "Ask Belmont Stats",
  description: "Ask about Belmont varsity records, scores, schedules and season stats.",
  // the open-ended ?q= space should not be crawled
  robots: { index: false, follow: false },
};

interface SearchPageProps {
  searchParams?: Promise<{ q?: string | string[] }>;
}

/**
 * `/search?q=...` is the shareable link for a router answer. It runs the
 * router only, so opening a link never calls Gemini and cannot spend quota.
 */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const raw = Array.isArray(params?.q) ? params?.q[0] : params?.q;
  const question = typeof raw === "string" ? raw.trim().slice(0, MAX_QUESTION_LENGTH) : "";

  let suggestions: string[] = [];
  let initial: SearchApiResponse | undefined;
  try {
    if (question) {
      initial = (await answerQuestion(question, [], "shared-link", { routerOnly: true })).response;
    } else {
      suggestions = defaultChips(await getNameIndex()).slice(0, 3);
    }
  } catch {
    // fall through to an empty start screen; the composer still works
  }

  return <SearchChat initialQuestion={initial ? question : undefined} initialResponse={initial} suggestions={suggestions} />;
}
