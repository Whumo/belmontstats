"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { RevokePinButton } from "./revoke-pin-button";
import { RevokeOnlyButton } from "./revoke-only-button";
import { DeleteGameButton } from "./delete-game-button";

export interface EditableGame {
  gameId: string;
  team: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";
  pinStatus: "active" | "revoked";
}

/**
 * FR-001-007 (003-v3-roadmap/admin-panel-ux): native `<dialog>` edit
 * panel, same focus-trap precedent as `EditGameButton`/`AdminNav`.
 * Opponent/date/home-away fields plus the PIN section (Regenerate
 * primary, Revoke secondary and confirmation-gated).
 */
export function GameEditPanel({ game }: { game: EditableGame }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [opponent, setOpponent] = useState(game.opponent);
  const [date, setDate] = useState(game.date);
  const [homeAway, setHomeAway] = useState(game.homeAway);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function openDialog() {
    setOpponent(game.opponent);
    setDate(game.date);
    setHomeAway(game.homeAway);
    setError(null);
    dialogRef.current?.showModal();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/games/${game.gameId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponent, date, homeAway }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      dialogRef.current?.close();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label={`Edit ${game.team} vs ${game.opponent}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-navy transition hover:bg-gray-50"
      >
        <Pencil size={14} />
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setError(null)}
        className="m-auto w-full max-w-md rounded-2xl border border-gray-100 p-6 shadow-xl backdrop:bg-black/40"
      >
        <h2 className="font-display text-lg font-semibold tracking-wide text-navy uppercase">
          Edit game — {game.team}
        </h2>
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
            Opponent
            <input
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              required
              className="min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-base outline-none focus:border-maroon"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-base outline-none focus:border-maroon"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-gray-600">
            Home / Away
            <select
              value={homeAway}
              onChange={(e) => setHomeAway(e.target.value as "home" | "away")}
              className="min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-base outline-none focus:border-maroon"
            >
              <option value="home">Home</option>
              <option value="away">Away</option>
            </select>
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="font-display min-h-11 rounded-lg border border-gray-200 px-4 text-xs font-semibold tracking-widest text-gray-600 uppercase hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="font-display min-h-11 rounded-lg bg-maroon px-6 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-maroon-light disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-gray-100 pt-4">
          <h3 className="font-display text-xs font-semibold tracking-widest text-navy uppercase">
            Access PIN
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            {game.pinStatus === "revoked"
              ? "This game currently has no working PIN — the stats crew can't enter data until you regenerate one."
              : "PINs can't be viewed after creation (only stored as a one-way hash, SEC-002) — Regenerate to see the current working code again."}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <RevokePinButton gameId={game.gameId} />
            <RevokeOnlyButton gameId={game.gameId} />
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-4">
          <h3 className="font-display text-xs font-semibold tracking-widest text-red-700 uppercase">
            Danger zone
          </h3>
          <div className="mt-3">
            <DeleteGameButton
              gameId={game.gameId}
              onDeleted={() => dialogRef.current?.close()}
            />
          </div>
        </div>
      </dialog>
    </>
  );
}
