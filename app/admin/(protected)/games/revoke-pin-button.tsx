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
    return <p>New access code: {newPin}</p>;
  }

  return (
    <>
      {" "}
      <button type="button" onClick={handleClick} disabled={pending}>
        {pending ? "Revoking..." : "Revoke & reissue PIN"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
