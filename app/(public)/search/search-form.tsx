"use client";

import { useState } from "react";
import Link from "next/link";

interface SearchResult {
  answer: string;
  sourceUrl: string | null;
}

export function SearchForm() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
    <>
      <form onSubmit={handleSubmit}>
        <label htmlFor="question">Your question</label>
        <input
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="How many goals did Jane Doe score this season?"
          required
        />
        <button
          type="submit"
          disabled={submitting || question.trim().length === 0}
        >
          {submitting ? "Searching..." : "Ask"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div role="status">
          <p>{result.answer}</p>
          {result.sourceUrl && <Link href={result.sourceUrl}>View source</Link>}
        </div>
      )}
    </>
  );
}
