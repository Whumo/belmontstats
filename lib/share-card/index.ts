import { createElement as h } from "react";
import { ImageResponse } from "next/og";
import type { BoxScoreMeta, BoxScoreStats } from "@/lib/db/box-score-read";
import { formatSportLabel } from "@/lib/game/labels";
import { RenderError } from "@/lib/errors";

export const SHARE_CARD_WIDTH = 1200;
export const SHARE_CARD_HEIGHT = 630;

const MAX_LINES = 12;

/** Turns one game's recorded stats into the short lines shown on the card. */
function summarizeRows(stats: BoxScoreStats): string[] {
  if (stats.kind === "flat") {
    return stats.rows.map((r) => {
      const fields = Object.entries(r)
        .filter(([k]) => !["athleteId", "firstName", "lastName"].includes(k))
        .map(([k, v]) => `${k} ${v}`)
        .join(" · ");
      return `${r.firstName} ${r.lastName}: ${fields}`;
    });
  }
  if (stats.kind === "tennis") {
    return stats.rows.map(
      (r) =>
        `${r.firstName} ${r.lastName}: ${r.matchResult} (${r.setsWon}-${r.setsLost})`,
    );
  }
  if (stats.kind === "wrestling") {
    return stats.rows.map(
      (r) => `${r.firstName} ${r.lastName}: ${r.weightClass}lb ${r.result}`,
    );
  }
  return stats.rows.flatMap((r) =>
    r.events.map(
      (e) => `${r.firstName} ${r.lastName}, ${e.eventName}: ${e.resultValue}`,
    ),
  );
}

/**
 * T058 (US5): renders a shareable PNG card from already-fetched box-score
 * data. Throws RenderError when there's nothing meaningful to show — per
 * RenderError's empty `userMessage` (lib/errors), callers hide the share
 * button on this error rather than surfacing a message to the visitor.
 *
 * Built with `React.createElement` rather than JSX: this file is compiled
 * both by Next's SWC pipeline (build/dev) and directly by Vitest's Vite
 * transform (unit tests) — the two disagree on how to handle a `.tsx`
 * file given this project's `tsconfig.json` (`jsx: "preserve"`, needed by
 * Next), so plain function calls sidestep the mismatch entirely.
 */
export function renderShareCard(
  meta: BoxScoreMeta,
  stats: BoxScoreStats,
): ImageResponse {
  const lines = summarizeRows(stats).slice(0, MAX_LINES);
  if (lines.length === 0) {
    throw new RenderError();
  }

  return new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 60,
          backgroundColor: "#111111",
          color: "#ffffff",
          fontFamily: "sans-serif",
        },
      },
      h(
        "div",
        { style: { fontSize: 56, fontWeight: 700 } },
        formatSportLabel(meta.sport, meta.gender),
      ),
      h(
        "div",
        { style: { fontSize: 32, opacity: 0.8, marginBottom: 24 } },
        `vs ${meta.opponent} · ${meta.date}`,
      ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 8 } },
        lines.map((line, i) =>
          h("div", { key: i, style: { fontSize: 26 } }, line),
        ),
      ),
    ),
    { width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT },
  );
}
