import type { SportSummary } from "@/lib/rollup";
import {
  formatDistance,
  formatDuration,
  formatOpponentName,
} from "@/lib/game/labels";

const FIELD_LABELS: Record<string, string> = {
  goals: "Goals",
  assists: "Assists",
  shots: "Shots",
  saves: "Saves",
  kills: "Kills",
  digs: "Digs",
  aces: "Aces",
  blocks: "Blocks",
  atBats: "At Bats",
  hits: "Hits",
  runs: "Runs",
  rbis: "RBIs",
  walks: "Walks",
  strikeouts: "Strikeouts",
  strokes: "Strokes",
  parRelative: "Relative to Par",
};

const TH =
  "p-2 text-left font-display text-xs font-semibold uppercase tracking-wider text-navy";
const TD = "p-2 text-sm text-ink";

/** Renders one team's season summary in whatever shape its sport uses. */
export function SeasonSummary({ summary }: { summary: SportSummary }) {
  if (summary.kind === "totals") {
    return (
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {Object.entries(summary.totals).map(([field, value]) => (
          <div
            key={field}
            className="rounded-xl bg-surface-muted p-3 text-center"
          >
            <dt className="font-display text-[10px] font-semibold tracking-wider text-gray-500 uppercase">
              {FIELD_LABELS[field] ?? field}
            </dt>
            <dd className="font-mono text-xl font-bold text-maroon">{value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  if (summary.kind === "record") {
    return (
      <p className="font-mono text-lg font-bold text-navy">
        {summary.wins}-{summary.losses}
        {summary.setsWon !== undefined
          ? ` (sets: ${summary.setsWon}-${summary.setsLost})`
          : ""}
      </p>
    );
  }

  const hasEvents = summary.entries.some((e) => e.eventName !== undefined);
  return (
    <div className="table-scroll">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-gray-100">
            <th className={TH}>Date</th>
            <th className={TH}>Opponent</th>
            {hasEvents && <th className={TH}>Event</th>}
            <th className={`${TH} text-center`}>Result</th>
            <th className={`${TH} text-center`}>Place</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {summary.entries.map((entry, i) => (
            <tr key={i}>
              <td className={TD}>{entry.date}</td>
              <td className={TD}>{formatOpponentName(entry.opponent)}</td>
              {hasEvents && <td className={TD}>{entry.eventName}</td>}
              <td className="p-2 text-center font-mono text-sm font-bold text-maroon">
                {entry.resultValue === undefined
                  ? "—"
                  : entry.resultType === "time"
                    ? formatDuration(entry.resultValue)
                    : formatDistance(entry.resultValue)}
              </td>
              <td className={`${TD} text-center`}>{entry.place ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
