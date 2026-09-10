"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminRosterEntry } from "@/lib/db/roster-admin";

const INPUT_SM =
  "min-h-9 w-20 rounded-lg border border-gray-200 bg-gray-50 px-2 text-sm outline-none focus:border-maroon";
const SMALL_BUTTON =
  "font-display min-h-9 rounded-lg border border-gray-200 px-3 text-xs font-semibold tracking-widest text-navy uppercase hover:bg-gray-50";

/** One roster line with inline edit (grade, jersey number) and remove (T021). */
export function RosterEntryRow({
  teamId,
  entry,
}: {
  teamId: string;
  entry: AdminRosterEntry;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [grade, setGrade] = useState(String(entry.grade ?? 9));
  const [jerseyNumber, setJerseyNumber] = useState(
    entry.jerseyNumber === null ? "" : String(entry.jerseyNumber),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSave() {
    setError(null);
    setPending(true);
    try {
      const response = await fetch(
        `/api/admin/rosters/${teamId}/${entry.athleteId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            grade: Number(grade),
            jerseyNumber: jerseyNumber.trim() === "" ? null : Number(jerseyNumber),
          }),
        },
      );
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setPending(true);
    try {
      const response = await fetch(
        `/api/admin/rosters/${teamId}/${entry.athleteId}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message ?? "Something went wrong");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setPending(false);
    }
  }

  if (editing) {
    return (
      <li className="flex flex-wrap items-center gap-3 py-3">
        <span className="font-semibold text-navy">
          {entry.firstName} {entry.lastName}
        </span>
        <label className="flex items-center gap-1 text-xs text-gray-600">
          Grade
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className={INPUT_SM}
          >
            <option value="9">9</option>
            <option value="10">10</option>
            <option value="11">11</option>
            <option value="12">12</option>
          </select>
        </label>
        <label className="flex items-center gap-1 text-xs text-gray-600">
          #
          <input
            type="number"
            value={jerseyNumber}
            onChange={(e) => setJerseyNumber(e.target.value)}
            className={INPUT_SM}
          />
        </label>
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className={SMALL_BUTTON}
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className={SMALL_BUTTON}
        >
          Cancel
        </button>
        {error && (
          <p role="alert" className="w-full text-sm text-red-600">
            {error}
          </p>
        )}
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <span className="text-sm">
        <span className="font-semibold text-navy">
          {entry.firstName} {entry.lastName}
        </span>
        <span className="ml-2 text-gray-500">
          Grade {entry.grade ?? "—"}
          {entry.jerseyNumber !== null ? ` · #${entry.jerseyNumber}` : ""}
        </span>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className={SMALL_BUTTON}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={handleRemove}
          disabled={pending}
          className={`${SMALL_BUTTON} text-maroon`}
        >
          Remove
        </button>
      </div>
      {error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
