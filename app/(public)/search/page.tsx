import { SearchForm } from "./search-form";

export default function SearchPage() {
  return (
    <main>
      <h1>Ask a question</h1>
      <p>
        Ask about schedules, box scores, or a season stat line — answers are
        grounded in this site&apos;s own public data.
      </p>
      <SearchForm />
    </main>
  );
}
