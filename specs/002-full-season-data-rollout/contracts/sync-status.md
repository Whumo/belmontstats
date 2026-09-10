# Contract: Manual Sync Trigger & Sync-Health

**Routes**: `POST /api/admin/sync/[source]` (`source` = `swimcloud` |
`milesplit`), `GET /api/admin/sync/status`

**Maps to**: FR-029, FR-030, FR-038, FR-046

**Auth**: Existing admin-session check — same as `roster-admin.md`.

## Manual trigger — `POST /api/admin/sync/[source]`

No request body. `source` is a path param, one of `"swimcloud"` |
`"milesplit"` — always two separate controls client-side, never a
combined "sync all" action (FR-030).

**Flow**:

1. Attempt to acquire the lock: `UPDATE sync_status SET locked_at = now(),
   last_attempt_at = now() WHERE source = ? AND locked_at IS NULL
   RETURNING *`. Zero rows returned → **409 SyncInProgressError**
   immediately (FR-046) — the client shows the inline failure message,
   does not retry automatically.
2. Lock acquired → run `stat-sync.ts`'s attach-only sync for that source
   (see `contracts/stat-sync.md`), spaced by FR-048's fixed request delay.
3. On completion (success or failure), release the lock
   (`locked_at = NULL`); on success only, also set `last_success_at =
   now()`.

**Success**: `200 { "resultsUpdated": 12, "syncedAt": "2026-09-10T14:32:00Z" }`
— client shows the transient "Synced — 12 results updated" message
(FR-030 AMENDED, design review).

**Failure**:

| Status | Error | User-visible message |
| --- | --- | --- |
| 409 | SyncInProgressError | "A sync for this source is already running — try again in a moment" |
| 502 | SourceUnreachableError | "Couldn't reach SwimCloud/MileSplit — try again later" |
| 502 | SourceParseError | "SwimCloud/MileSplit's page format has changed and couldn't be read" |

Both 502 cases still release the lock and update `last_attempt_at` (not
`last_success_at`) — a failed attempt counts toward FR-038's 2-week
staleness window, it just doesn't reset it.

## Sync-health read — `GET /api/admin/sync/status`

```json
{
  "swimcloud": { "lastSuccessAt": "2026-09-03T06:00:00Z", "stale": false },
  "milesplit": { "lastSuccessAt": null, "stale": true }
}
```

`stale` is `true` when `lastSuccessAt` is `null` or more than 14 days ago
(FR-038). The `/admin/sync` page reads this on load to render (or omit)
the amber-accented warning banner (`docs/v2/v2-design.md`) — the banner
names the affected source and last-success date, e.g. "SwimCloud sync
hasn't succeeded since Aug 12," or "never" if `lastSuccessAt` is `null`.

## Weekly cron — `GET /api/cron/sync-swimcloud`, `GET /api/cron/sync-milesplit`

Same `CRON_SECRET` bearer-token auth as the existing `/api/cron/sync-
schedule` (FR-029, weekly `vercel.json` schedule). Internally calls the
exact same lock-acquire → sync → lock-release flow as the manual trigger
above — a manual trigger racing the cron (or vice versa) is exactly the
case FR-046's lock exists to serialize, so both entry points MUST share
one lock-acquisition code path, not two independent implementations.
