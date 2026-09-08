import type { BoxScoreStats } from "@/lib/db/box-score-read";

const TH =
  "p-3 text-left font-display text-xs font-semibold uppercase tracking-wider text-navy";
const TD = "p-3 text-sm text-ink";
const TD_NUM = "p-3 text-center font-mono text-sm font-bold text-maroon";

/** Renders the recorded stat rows in whatever shape this game's sport uses. */
export function BoxScoreTable({ stats }: { stats: BoxScoreStats }) {
  if (stats.rows.length === 0) {
    return (
      <p className="text-gray-500">
        No statistics were recorded for this game.
      </p>
    );
  }

  if (stats.kind === "flat") {
    const columns = Object.keys(stats.rows[0]!).filter(
      (key) => key !== "athleteId" && key !== "firstName" && key !== "lastName",
    );
    return (
      <div className="table-scroll">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-100">
              <th className={TH}>Athlete</th>
              {columns.map((c) => (
                <th key={c} className={`${TH} text-center`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {stats.rows.map((row) => (
              <tr key={row.athleteId}>
                <td className={`${TD} font-semibold text-navy`}>
                  {row.firstName} {row.lastName}
                </td>
                {columns.map((c) => (
                  <td key={c} className={TD_NUM}>
                    {row[c]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (stats.kind === "tennis") {
    return (
      <div className="table-scroll">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-100">
              <th className={TH}>Athlete</th>
              <th className={`${TH} text-center`}>Result</th>
              <th className={`${TH} text-center`}>Sets Won</th>
              <th className={`${TH} text-center`}>Sets Lost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {stats.rows.map((row) => (
              <tr key={row.athleteId}>
                <td className={`${TD} font-semibold text-navy`}>
                  {row.firstName} {row.lastName}
                </td>
                <td className="p-3 text-center font-mono text-xs font-bold tracking-wide text-maroon uppercase">
                  {row.matchResult}
                </td>
                <td className={TD_NUM}>{row.setsWon}</td>
                <td className={TD_NUM}>{row.setsLost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (stats.kind === "wrestling") {
    return (
      <div className="table-scroll">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-100">
              <th className={TH}>Athlete</th>
              <th className={`${TH} text-center`}>Weight Class</th>
              <th className={`${TH} text-center`}>Result</th>
              <th className={`${TH} text-center`}>Method</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {stats.rows.map((row) => (
              <tr key={row.athleteId}>
                <td className={`${TD} font-semibold text-navy`}>
                  {row.firstName} {row.lastName}
                </td>
                <td className={TD_NUM}>{row.weightClass}</td>
                <td className="p-3 text-center font-mono text-xs font-bold tracking-wide text-maroon uppercase">
                  {row.result}
                </td>
                <td className={`${TD} text-center`}>{row.method ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {stats.rows.map((row) => (
        <div key={row.athleteId}>
          <h3 className="font-display mb-2 text-sm font-semibold tracking-wide text-navy uppercase">
            {row.firstName} {row.lastName}
          </h3>
          <div className="table-scroll">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className={TH}>Event</th>
                  <th className={`${TH} text-center`}>Result</th>
                  <th className={`${TH} text-center`}>Place</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {row.events.map((event, i) => (
                  <tr key={i}>
                    <td className={TD}>{event.eventName}</td>
                    <td className={TD_NUM}>{event.resultValue}</td>
                    <td className={`${TD} text-center`}>
                      {event.place ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
