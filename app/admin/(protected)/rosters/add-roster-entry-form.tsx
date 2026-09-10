"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LABEL = "flex flex-col gap-1 text-xs font-semibold text-gray-600";
const INPUT =
  "min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-base outline-none focus:border-maroon";
const PRIMARY_BUTTON =
  "font-display min-h-11 rounded-lg bg-maroon px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-maroon-light disabled:opacity-50";

/** One-at-a-time add-athlete form (T021, FR-007, FR-021) — team picked via the parent page's team picker. */
export function AddRosterEntryForm({ teamId }: { teamId: string }) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [grade, setGrade] = useState("9");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/rosters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId,
          firstName,
          lastName,
          grade: Number(grade),
          reuseAthleteId: null,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setFirstName("");
      setLastName("");
      setGrade("9");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto_auto]"
    >
      <label htmlFor="firstName" className={LABEL}>
        First name
        <input
          id="firstName"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          className={INPUT}
        />
      </label>
      <label htmlFor="lastName" className={LABEL}>
        Last name
        <input
          id="lastName"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
          className={INPUT}
        />
      </label>
      <label htmlFor="grade" className={LABEL}>
        Grade
        <select
          id="grade"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          className={INPUT}
        >
          <option value="9">9</option>
          <option value="10">10</option>
          <option value="11">11</option>
          <option value="12">12</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={submitting}
        className={`${PRIMARY_BUTTON} self-end`}
      >
        {submitting ? "Adding..." : "Add"}
      </button>
      {error && (
        <p role="alert" className="col-span-full text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
