"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";

export interface SeasonOption {
  teamId: string;
  seasonLabel: string;
}

/**
 * FR-003/FR-016 (003-v3-roadmap/design-overhaul): season selection is
 * URL-driven via a `?season=<teamId>` query param on the canonical team
 * page — `Team` rows are already partitioned per season (`schema/team.ts`'s
 * `unique(sport, gender, seasonId)` means a new season IS a new `teamId`),
 * so the param overrides which season's data the page fetches, without
 * the user leaving "the team page" (FR-003's own wording) the way a full
 * navigation to a sibling season's own URL would. A normal server
 * re-render, matching this app's existing ISR/no-client-fetching pattern.
 * Disables and shows a spinner from pick to round-trip completion
 * (source design review's loading-state finding).
 */
export function SeasonSelect({
  options,
  currentTeamId,
}: {
  options: SeasonOption[];
  currentTeamId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(currentTeamId);

  function handleChange(nextTeamId: string) {
    setValue(nextTeamId);
    startTransition(() => {
      router.push(`${pathname}?season=${nextTeamId}`);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="season-select" className="sr-only">
        Season
      </label>
      <select
        id="season-select"
        value={value}
        disabled={pending}
        onChange={(e) => handleChange(e.target.value)}
        className="min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-navy outline-none focus:border-maroon disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.teamId} value={o.teamId}>
            {o.seasonLabel}
          </option>
        ))}
      </select>
      {pending && (
        <span
          role="status"
          aria-label="Loading season"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-maroon border-t-transparent"
        />
      )}
    </div>
  );
}
