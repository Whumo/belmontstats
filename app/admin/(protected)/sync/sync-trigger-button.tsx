"use client";

import { useState } from "react";
import type { SyncSource } from "@/lib/scraper/types";

const PRIMARY_BUTTON =
  "font-display min-h-11 rounded-lg bg-navy px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-navy-light disabled:opacity-50";

/**
 * Manual "sync now" trigger (T064, FR-030 AMENDED) — always a
 * single-source button, never a combined "sync all." `source` accepts
 * "maxpreps" too, even though it isn't a `SyncSource` (no lock/
 * sync_status row) — the admin route handles it as a separate case.
 */
export function SyncTriggerButton({
  source,
  label,
}: {
  source: SyncSource | "maxpreps";
  label: string;
}) {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setState("loading");
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/sync/${source}`, {
        method: "POST",
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setState("success");
      setMessage(`Synced — ${body.resultsUpdated} results updated.`);
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={state === "loading"}
        className={PRIMARY_BUTTON}
      >
        {state === "loading" ? "Syncing..." : `Sync ${label} now`}
      </button>
      {message && (
        <p
          role={state === "error" ? "alert" : "status"}
          className={`text-sm ${state === "error" ? "text-red-600" : "text-green-700"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
