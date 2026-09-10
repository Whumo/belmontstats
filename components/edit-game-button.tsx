"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { canEnterStats, type GameStatus } from "@/lib/game/effective-status";
import type { SportName } from "@/config/school.config";

/**
 * A small edit icon shown wherever a game appears (home, team schedule,
 * box score) — pops up a PIN-entry dialog rather than requiring the crew
 * to already know the /entry/[gameId] URL. On a valid PIN it hands off to
 * the full entry page (lib/auth/pin.ts's real check runs there too).
 *
 * Renders nothing for a `no_data_available`/`final_score_only` game
 * (T015, FR-006/FR-018), or for any status but `stats_synced` on the 4
 * auto-synced sports (T068, FR-031/FR-047) — no from-scratch PIN-entry
 * flow exists for those sports at all, only the post-sync correction path.
 */
export function EditGameButton({
  gameId,
  status,
  sport,
}: {
  gameId: string;
  status: GameStatus;
  sport: SportName;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  if (!canEnterStats(status, sport)) {
    return null;
  }

  function openDialog() {
    setPin("");
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      const response = await fetch(`/api/entry/${gameId}/verify-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      closeDialog();
      router.push(`/entry/${gameId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Edit stats"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-navy transition hover:bg-gray-50"
      >
        <Pencil size={14} />
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setError(null)}
        className="m-auto w-full max-w-sm rounded-2xl border border-gray-100 p-6 shadow-xl backdrop:bg-black/40"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="font-display text-lg font-semibold tracking-wide text-navy uppercase">
            Enter stats
          </h2>
          <label
            htmlFor={`edit-pin-${gameId}`}
            className="flex flex-col gap-1 text-xs font-semibold text-gray-600"
          >
            Access code
            <input
              id={`edit-pin-${gameId}`}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              required
              autoFocus
              inputMode="numeric"
              className="min-h-12 rounded-lg border border-gray-200 bg-gray-50 px-4 font-mono text-lg tracking-widest outline-none focus:border-maroon"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="font-display min-h-11 rounded-lg border border-gray-200 px-4 text-xs font-semibold tracking-widest text-gray-600 uppercase hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={checking}
              className="font-display min-h-11 rounded-lg bg-maroon px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-maroon-light disabled:opacity-50"
            >
              {checking ? "Checking..." : "Continue"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
