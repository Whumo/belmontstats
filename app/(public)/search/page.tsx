import { SearchForm } from "./search-form";

export default function SearchPage() {
  return (
    <main className="mx-auto max-w-xl space-y-6 text-center">
      <div>
        <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
          Ask a Question
        </h1>
        <p className="mt-2 text-gray-600">
          Ask about schedules, box scores, or a season stat line — answers are
          grounded in this site&apos;s own public data.
        </p>
      </div>
      <SearchForm />
    </main>
  );
}
