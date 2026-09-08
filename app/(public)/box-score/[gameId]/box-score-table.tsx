import type { BoxScoreStats } from "@/lib/db/box-score-read";

/** Renders the recorded stat rows in whatever shape this game's sport uses. */
export function BoxScoreTable({ stats }: { stats: BoxScoreStats }) {
  if (stats.rows.length === 0) {
    return <p>No statistics were recorded for this game.</p>;
  }

  if (stats.kind === "flat") {
    const columns = Object.keys(stats.rows[0]!).filter(
      (key) => key !== "athleteId" && key !== "firstName" && key !== "lastName",
    );
    return (
      <table>
        <thead>
          <tr>
            <th>Athlete</th>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stats.rows.map((row) => (
            <tr key={row.athleteId}>
              <td>
                {row.firstName} {row.lastName}
              </td>
              {columns.map((c) => (
                <td key={c}>{row[c]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (stats.kind === "tennis") {
    return (
      <table>
        <thead>
          <tr>
            <th>Athlete</th>
            <th>Result</th>
            <th>Sets Won</th>
            <th>Sets Lost</th>
          </tr>
        </thead>
        <tbody>
          {stats.rows.map((row) => (
            <tr key={row.athleteId}>
              <td>
                {row.firstName} {row.lastName}
              </td>
              <td>{row.matchResult}</td>
              <td>{row.setsWon}</td>
              <td>{row.setsLost}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (stats.kind === "wrestling") {
    return (
      <table>
        <thead>
          <tr>
            <th>Athlete</th>
            <th>Weight Class</th>
            <th>Result</th>
            <th>Method</th>
          </tr>
        </thead>
        <tbody>
          {stats.rows.map((row) => (
            <tr key={row.athleteId}>
              <td>
                {row.firstName} {row.lastName}
              </td>
              <td>{row.weightClass}</td>
              <td>{row.result}</td>
              <td>{row.method ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <>
      {stats.rows.map((row) => (
        <div key={row.athleteId}>
          <h3>
            {row.firstName} {row.lastName}
          </h3>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Result</th>
                <th>Place</th>
              </tr>
            </thead>
            <tbody>
              {row.events.map((event, i) => (
                <tr key={i}>
                  <td>{event.eventName}</td>
                  <td>{event.resultValue}</td>
                  <td>{event.place ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
