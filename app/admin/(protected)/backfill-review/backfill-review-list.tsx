"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PendingAthleteGroup } from "@/lib/db/backfill-review";

const INPUT =
  "min-h-9 w-16 rounded-lg border border-gray-200 bg-gray-50 px-2 text-sm outline-none focus:border-maroon";
const PRIMARY_BUTTON =
  "font-display min-h-9 rounded-lg bg-navy px-4 text-xs font-semibold tracking-widest text-white uppercase hover:bg-navy-light disabled:opacity-50";
const SECONDARY_BUTTON =
  "font-display min-h-9 rounded-lg border border-gray-200 px-4 text-xs font-semibold tracking-widest text-maroon uppercase hover:bg-gray-50 disabled:opacity-50";

export interface DisplayGroup extends PendingAthleteGroup {
  sportLabel: string;
}

export function BackfillReviewList({ groups }: { groups: DisplayGroup[] }) {
  return (
    <ul className="space-y-3">
      {groups.map((group) => (
        <GroupRow key={`${group.teamId}::${group.athleteName}`} group={group} />
      ))}
    </ul>
  );
}

function GroupRow({ group }: { group: DisplayGroup }) {
  const router = useRouter();
  const [grade, setGrade] = useState("9");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"create" | "ignore" | null>(null);
  const [resolved, setResolved] = useState(false);

  async function resolve(action: "create" | "ignore") {
    setError(null);
    setPending(action);
    try {
      const response = await fetch("/api/admin/backfill-review/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: group.teamId,
          athleteName: group.athleteName,
          action,
          ...(action === "create" && { grade: Number(grade) }),
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setResolved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(null);
    }
  }

  if (resolved) {
    return null; // router.refresh() re-fetches the real list momentarily; hide immediately for snappy feedback
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div>
        <p className="font-semibold text-navy">{group.athleteName}</p>
        <p className="text-sm text-gray-500">
          {group.sportLabel} — {group.resultCount} result
          {group.resultCount === 1 ? "" : "s"} ({group.eventNames.join(", ")})
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-xs font-semibold text-gray-600">
          Grade
          <select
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
          type="button"
          onClick={() => resolve("create")}
          disabled={pending !== null}
          className={PRIMARY_BUTTON}
        >
          {pending === "create" ? "Creating..." : "Create & attach"}
        </button>
        <button
          type="button"
          onClick={() => resolve("ignore")}
          disabled={pending !== null}
          className={SECONDARY_BUTTON}
        >
          {pending === "ignore" ? "Ignoring..." : "Ignore"}
        </button>
      </div>
    </li>
  );
}
