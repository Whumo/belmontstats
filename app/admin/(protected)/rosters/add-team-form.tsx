"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Gender, SportName } from "@/config/school.config";

const LABEL = "flex flex-col gap-1 text-xs font-semibold text-gray-600";
const INPUT =
  "min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-base outline-none focus:border-maroon";
const PRIMARY_BUTTON =
  "font-display min-h-11 rounded-lg bg-navy px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-navy-light disabled:opacity-50";

export interface SportOption {
  sport: SportName;
  genders: Gender[];
}

/**
 * "Add a team" action (T035, FR-019, FR-020 AMENDED): season/team
 * creation for an already-configured sport/gender. Shows an inline
 * "created and live" success message and stays on the form — no
 * redirect (FR-020 AMENDED).
 */
export function AddTeamForm({ sports }: { sports: SportOption[] }) {
  const router = useRouter();
  const [sport, setSport] = useState(sports[0]?.sport ?? "");
  const genders = sports.find((s) => s.sport === sport)?.genders ?? [];
  const [gender, setGender] = useState(genders[0] ?? "");
  const [seasonLabel, setSeasonLabel] = useState("");
  const [seasonType, setSeasonType] = useState<"fall" | "winter" | "spring">("fall");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/season-teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sport,
          gender,
          seasonLabel,
          seasonType,
          startDate,
          endDate,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setSuccess("Team created and live on the public site.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className={LABEL}>
        Sport
        <select
          value={sport}
          onChange={(e) => {
            setSport(e.target.value as SportName);
            setGender(
              sports.find((s) => s.sport === e.target.value)?.genders[0] ?? "",
            );
          }}
          className={INPUT}
        >
          {sports.map((s) => (
            <option key={s.sport} value={s.sport}>
              {s.sport}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Gender
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value as Gender)}
          className={INPUT}
        >
          {genders.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Season label
        <input
          value={seasonLabel}
          onChange={(e) => setSeasonLabel(e.target.value)}
          placeholder="Fall 2027"
          required
          className={INPUT}
        />
      </label>
      <label className={LABEL}>
        Season type
        <select
          value={seasonType}
          onChange={(e) => setSeasonType(e.target.value as typeof seasonType)}
          className={INPUT}
        >
          <option value="fall">Fall</option>
          <option value="winter">Winter</option>
          <option value="spring">Spring</option>
        </select>
      </label>
      <label className={LABEL}>
        Start date
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
          className={INPUT}
        />
      </label>
      <label className={LABEL}>
        End date
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          required
          className={INPUT}
        />
      </label>
      <button
        type="submit"
        disabled={submitting}
        className={`${PRIMARY_BUTTON} sm:col-span-2`}
      >
        {submitting ? "Creating..." : "Create team"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm font-semibold text-green-700 sm:col-span-2">
          {success}
        </p>
      )}
    </form>
  );
}
