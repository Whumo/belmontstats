"use client";

import { useRef, useState } from "react";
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

interface AddAllResult {
  athleteName: string;
  status: "added" | "failed";
  athleteId?: string;
  reason?: string;
}

/**
 * 003-v3-roadmap/admin-panel-ux User Story 5 (contracts/backfill-add-all.md):
 * split into "Looks Fine" (confident current-roster name match, event
 * consistency) and "Needs Review" (unchanged one-at-a-time flow). "Looks
 * Fine" groups by team since Add All (`{teamId}`) is scoped per team.
 */
export function BackfillReviewList({ groups }: { groups: DisplayGroup[] }) {
  const looksFine = groups.filter((g) => g.confidence === "looksFine");
  const needsReview = groups.filter((g) => g.confidence === "needsReview");

  const looksFineByTeam = new Map<
    string,
    { sportLabel: string; groups: DisplayGroup[] }
  >();
  for (const g of looksFine) {
    const entry = looksFineByTeam.get(g.teamId) ?? {
      sportLabel: g.sportLabel,
      groups: [],
    };
    entry.groups.push(g);
    looksFineByTeam.set(g.teamId, entry);
  }

  return (
    <div className="space-y-8">
      {looksFineByTeam.size > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-base font-semibold tracking-wider text-navy uppercase">
            Looks Fine
          </h2>
          {[...looksFineByTeam.entries()].map(
            ([teamId, { sportLabel, groups: teamGroups }]) => (
              <LooksFineTeamSection
                key={teamId}
                teamId={teamId}
                sportLabel={sportLabel}
                groups={teamGroups}
              />
            ),
          )}
        </section>
      )}

      {needsReview.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-base font-semibold tracking-wider text-navy uppercase">
            Needs Review
          </h2>
          <ul className="space-y-3">
            {needsReview.map((group) => (
              <GroupRow
                key={`${group.teamId}::${group.athleteName}`}
                group={group}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function LooksFineTeamSection({
  teamId,
  sportLabel,
  groups,
}: {
  teamId: string;
  sportLabel: string;
  groups: DisplayGroup[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AddAllResult[] | null>(null);

  async function confirmAddAll() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/backfill-review/add-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setResults(body.results);
      dialogRef.current?.close();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-navy">
          {sportLabel} — {groups.length} athlete{groups.length === 1 ? "" : "s"}
        </p>
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className={PRIMARY_BUTTON}
        >
          Add All
        </button>
      </div>
      <ul className="mt-3 divide-y divide-gray-100">
        {groups.map((group) => {
          const outcome = results?.find(
            (r) => r.athleteName === group.athleteName,
          );
          return (
            <li
              key={group.athleteName}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <span className="text-gray-700">{group.athleteName}</span>
              <span className="text-gray-500">
                Class of {group.inferredClassYear}
              </span>
              {outcome &&
                (outcome.status === "added" ? (
                  <span className="font-display text-xs font-semibold tracking-wide text-green-700 uppercase">
                    Added
                  </span>
                ) : (
                  <span className="font-display text-xs font-semibold tracking-wide text-maroon uppercase">
                    Failed: {outcome.reason}
                  </span>
                ))}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setError(null)}
        className="m-auto w-full max-w-sm rounded-2xl border border-gray-100 p-6 shadow-xl backdrop:bg-black/40"
      >
        <h2 className="font-display text-lg font-semibold tracking-wide text-navy uppercase">
          Add {groups.length} athlete{groups.length === 1 ? "" : "s"}?
        </h2>
        <p className="mt-3 text-sm text-gray-600">
          Each athlete is added at the graduation year shown above, inferred
          from a confident match on the current roster.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="font-display min-h-11 rounded-lg border border-gray-200 px-4 text-xs font-semibold tracking-widest text-gray-600 uppercase hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmAddAll}
            disabled={pending}
            className="font-display min-h-11 rounded-lg bg-maroon px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-maroon-light disabled:opacity-50"
          >
            {pending ? "Adding..." : "Add All"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

interface SearchMatch {
  athleteId: string;
  firstName: string;
  lastName: string;
  grade: number | null;
}

/**
 * Same search/reuse pattern as `add-roster-entry-form.tsx` — a duplicate
 * Athlete (one per sport for the same real person) was found live
 * 2026-09-22, traced to this flow always creating fresh instead of
 * checking for an existing match first. Debounced search on classYear
 * entry; a match shows a suggestion card requiring an explicit human
 * choice, same safety bar as the manual roster-add form.
 */
function GroupRow({ group }: { group: DisplayGroup }) {
  const router = useRouter();
  const [classYear, setClassYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"create" | "ignore" | null>(null);
  const [resolved, setResolved] = useState(false);
  const [match, setMatch] = useState<SearchMatch | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleSearch(nextClassYear: string) {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setDismissed(false);
    debounceRef.current = setTimeout(async () => {
      if (nextClassYear.trim().length === 0) {
        setMatch(null);
        return;
      }
      const params = new URLSearchParams({
        name: group.athleteName,
        classYear: nextClassYear,
      });
      try {
        const response = await fetch(`/api/admin/rosters/search?${params}`);
        const body = await response.json();
        setMatch(body.match ?? null);
      } catch {
        setMatch(null);
      }
    }, 400);
  }

  async function resolve(action: "create" | "ignore", reuseAthleteId?: string) {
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
          ...(action === "create" && {
            classYear: Number(classYear),
            reuseAthleteId: reuseAthleteId ?? null,
          }),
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
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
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
            Grad. year
            <input
              type="number"
              value={classYear}
              onChange={(e) => {
                setClassYear(e.target.value);
                scheduleSearch(e.target.value);
              }}
              required
              className={INPUT}
            />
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
      </div>

      {match && !dismissed && (
        <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm text-gray-700">
            Found an existing athlete:{" "}
            <span className="font-semibold text-navy">
              {match.firstName} {match.lastName}
            </span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => resolve("create", match.athleteId)}
              disabled={pending !== null}
              className={SECONDARY_BUTTON}
            >
              Use existing
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className={SECONDARY_BUTTON}
            >
              Create new instead
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
