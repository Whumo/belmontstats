"use client";

import { useState } from "react";
import type { EntryPageAthlete } from "@/lib/db/entry-page-data";
import type { StatShape } from "@/config/school.config";
import { FLAT_SHAPE_FIELDS } from "./field-descriptors";
import { FlatAthleteFields } from "./flat-athlete-fields";
import { EventFields, emptyEvent, type EventEntry } from "./event-fields";

export interface EntryFormProps {
  gameId: string;
  shape: StatShape;
  roster: EntryPageAthlete[];
}

type FlatState = Record<string, Record<string, string>>; // athleteId -> fieldName -> raw value
type EventsState = Record<string, EventEntry[]>; // athleteId -> events

const EVENT_SHAPES = new Set<StatShape>(["trackAndField", "swimming"]);

export function EntryForm({ gameId, shape, roster }: EntryFormProps) {
  const [pin, setPin] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [flatState, setFlatState] = useState<FlatState>({});
  const [eventsState, setEventsState] = useState<EventsState>(
    Object.fromEntries(roster.map((a) => [a.id, [emptyEvent()]])),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ gameStatus: string } | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [checkingPin, setCheckingPin] = useState(false);

  const isEventShape = EVENT_SHAPES.has(shape);
  const fields = FLAT_SHAPE_FIELDS[shape];

  async function handleCheckPin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCheckingPin(true);
    try {
      const response = await fetch(`/api/entry/${gameId}/verify-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Something went wrong");
      }
      setUnlocked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setCheckingPin(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const stats = buildStats(isEventShape, roster, flatState, eventsState);
    if (stats.length === 0) {
      setError("Enter at least one statistic before submitting");
      return;
    }
    if (contributorName.trim().length === 0) {
      setError("Enter your name or initials");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitWithRetry(gameId, {
        pin,
        contributorName,
        stats,
      });
      setSuccess({ gameStatus: result.gameStatus });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <p role="status">
        {success.gameStatus === "corrected"
          ? "Correction saved."
          : "Box score saved."}{" "}
        Thank you!
      </p>
    );
  }

  if (!unlocked) {
    return (
      <form onSubmit={handleCheckPin}>
        <label htmlFor="pin">Access code</label>
        <input
          id="pin"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          required
        />
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={checkingPin}>
          {checkingPin ? "Checking..." : "Continue"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="contributorName">Your name or initials</label>
      <input
        id="contributorName"
        value={contributorName}
        onChange={(e) => setContributorName(e.target.value)}
        required
      />

      {roster.map((a) => (
        <fieldset key={a.id}>
          <legend>
            {a.firstName} {a.lastName}
          </legend>
          {isEventShape ? (
            <EventFields
              shape={shape as "trackAndField" | "swimming"}
              events={eventsState[a.id] ?? []}
              onChange={(events) =>
                setEventsState((s) => ({ ...s, [a.id]: events }))
              }
            />
          ) : (
            fields && (
              <FlatAthleteFields
                fields={fields}
                values={flatState[a.id] ?? {}}
                onChange={(field, value) =>
                  setFlatState((s) => ({
                    ...s,
                    [a.id]: { ...s[a.id], [field]: value },
                  }))
                }
              />
            )
          )}
        </fieldset>
      ))}

      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : "Submit"}
      </button>
    </form>
  );
}

function buildStats(
  isEventShape: boolean,
  roster: EntryPageAthlete[],
  flatState: FlatState,
  eventsState: EventsState,
): { athleteId: string; statFields: unknown }[] {
  if (isEventShape) {
    return roster.flatMap((a) => {
      const events = (eventsState[a.id] ?? []).filter(
        (ev) => ev.eventName.trim().length > 0,
      );
      if (events.length === 0) {
        return [];
      }
      return [
        {
          athleteId: a.id,
          statFields: {
            events: events.map((ev) => ({
              eventName: ev.eventName,
              resultType: ev.resultType,
              resultValue: Number(ev.resultValue),
              ...(ev.place ? { place: Number(ev.place) } : {}),
            })),
          },
        },
      ];
    });
  }

  return roster.flatMap((a) => {
    const values = flatState[a.id];
    if (!values) {
      return [];
    }
    const statFields: Record<string, unknown> = {};
    for (const [key, raw] of Object.entries(values)) {
      if (raw.trim().length === 0) {
        continue;
      }
      statFields[key] = Number.isNaN(Number(raw)) ? raw : Number(raw);
    }
    if (Object.keys(statFields).length === 0) {
      return [];
    }
    return [{ athleteId: a.id, statFields }];
  });
}

interface SubmitInput {
  pin: string;
  contributorName: string;
  stats: { athleteId: string; statFields: unknown }[];
}

interface SubmitResult {
  gameId: string;
  gameStatus: "stats_submitted" | "corrected";
  contributionId: string;
}

/** T038: on a transient TransactionAbortedError (409), retry the whole request once before surfacing an error. */
async function submitWithRetry(
  gameId: string,
  input: SubmitInput,
): Promise<SubmitResult> {
  const first = await postEntry(gameId, input);
  if (first.ok) {
    return first.body as SubmitResult;
  }
  if (first.status === 409) {
    const retry = await postEntry(gameId, input);
    if (retry.ok) {
      return retry.body as SubmitResult;
    }
    throw new Error(
      (retry.body as { message?: string }).message ?? "Something went wrong",
    );
  }
  throw new Error(
    (first.body as { message?: string }).message ?? "Something went wrong",
  );
}

async function postEntry(
  gameId: string,
  input: SubmitInput,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const response = await fetch(`/api/entry/${gameId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return {
    ok: response.ok,
    status: response.status,
    body: await response.json(),
  };
}
