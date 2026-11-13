import { SearchForm } from "./search-form";

export const metadata = {
  title: "Varsity Sports Search | Belmont Stats",
  description:
    "Ask conversational questions about Belmont varsity schedules, box scores, and athlete season statistics.",
};

interface SearchPageProps {
  searchParams?: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialQuery =
    typeof resolvedParams?.q === "string" ? resolvedParams.q : undefined;

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6">
      <div className="text-center">
        <h1 className="athletic-title text-2xl font-bold text-navy dark:text-white sm:text-3xl md:text-4xl">
          AI Search
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base">
          Ask questions about varsity schedules, game box scores, or athlete stats.
          Follow up with questions to explore team trends and match details.
        </p>
      </div>

      <SearchForm initialQuery={initialQuery} />
    </main>
  );
}
