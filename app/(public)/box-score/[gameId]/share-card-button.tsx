"use client";

import { useState } from "react";

/** T059 (US5): shows the shareable card once it loads; hides itself entirely on RenderError (no error text shown per lib/errors). */
export function ShareCardButton({ gameId }: { gameId: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return null;
  }

  const imageUrl = `/box-score/${gameId}/share-image`;
  return (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image can't drive the RenderError-hides-itself onError behavior this needs */}
      <img
        src={imageUrl}
        alt="Shareable box score card"
        onError={() => setFailed(true)}
        style={{ maxWidth: "100%" }}
      />
      <p>
        <a href={imageUrl} download>
          Download share image
        </a>
      </p>
    </div>
  );
}
