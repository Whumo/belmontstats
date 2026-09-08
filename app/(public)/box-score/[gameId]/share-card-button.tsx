"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

/** T059 (US5): shows the shareable card once it loads; hides itself entirely on RenderError (no error text shown per lib/errors). */
export function ShareCardButton({ gameId }: { gameId: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return null;
  }

  const imageUrl = `/box-score/${gameId}/share-image`;
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image can't drive the RenderError-hides-itself onError behavior this needs */}
      <img
        src={imageUrl}
        alt="Shareable box score card"
        onError={() => setFailed(true)}
        className="w-full rounded-xl border border-gray-100"
      />
      <a
        href={imageUrl}
        download
        className="font-display mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-maroon uppercase hover:underline"
      >
        <Share2 size={14} />
        Download share image
      </a>
    </section>
  );
}
