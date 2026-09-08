"use client";

import { useState } from "react";

export function RevokePinButton({ gameId }: { gameId: string }) {
  const [newPin, setNewPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setError(null);
    setPending(true);
    try {
      const response = await fetch(`/api/admin/games/${gameId}/revoke-pin`, {
        method: "POST",
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setNewPin(body.newPin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  if (newPin) {
    return (
      <p className="font-mono text-sm font-bold text-maroon">
        New access code: {newPin}
      </p>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="font-display min-h-9 rounded-lg bg-navy px-4 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-navy-light disabled:opacity-50"
      >
        {pending ? "Revoking..." : "Revoke & reissue PIN"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
