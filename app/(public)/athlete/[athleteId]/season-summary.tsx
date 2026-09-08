import type { SportSummary } from "@/lib/rollup";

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

/** Renders one team's season summary in whatever shape its sport uses. */
export function SeasonSummary({ summary }: { summary: SportSummary }) {
  if (summary.kind === "totals") {
    return (
      <ul>
        {Object.entries(summary.totals).map(([field, value]) => (
          <li key={field}>
            {FIELD_LABELS[field] ?? field}: {value}
          </li>
        ))}
      </ul>
    );
  }

  if (summary.kind === "record") {
    return (
      <p>
        {summary.wins}-{summary.losses}
        {summary.setsWon !== undefined
          ? ` (sets: ${summary.setsWon}-${summary.setsLost})`
          : ""}
      </p>
    );
  }

  const hasEvents = summary.entries.some((e) => e.eventName !== undefined);
  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Opponent</th>
          {hasEvents && <th>Event</th>}
          <th>Result</th>
          <th>Place</th>
        </tr>
      </thead>
      <tbody>
        {summary.entries.map((entry, i) => (
          <tr key={i}>
            <td>{entry.date}</td>
            <td>{entry.opponent}</td>
            {hasEvents && <td>{entry.eventName}</td>}
            <td>{entry.resultValue}</td>
            <td>{entry.place ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
