"use client";

import { useId } from "react";
import type { StatShape } from "@/config/school.config";

export interface EventEntry {
  eventName: string;
  resultType: "time" | "distance";
  resultValue: string;
  place: string;
}

export function emptyEvent(): EventEntry {
  return { eventName: "", resultType: "time", resultValue: "", place: "" };
}

export interface EventFieldsProps {
  shape: "trackAndField" | "swimming";
  events: EventEntry[];
  onChange: (events: EventEntry[]) => void;
}

/** Repeating per-athlete event rows for trackAndField/swimming — an athlete can compete in multiple events in one meet. */
export function EventFields({ shape, events, onChange }: EventFieldsProps) {
  const updateEvent = (index: number, patch: Partial<EventEntry>) => {
    onChange(
      events.map((event, i) => (i === index ? { ...event, ...patch } : event)),
    );
  };
  const removeEvent = (index: number) => {
    onChange(events.filter((_, i) => i !== index));
  };

  return (
    <div>
      {events.map((event, index) => (
        <EventRow
          key={index}
          shape={shape}
          event={event}
          onChange={(patch) => updateEvent(index, patch)}
          onRemove={() => removeEvent(index)}
        />
      ))}
      <button type="button" onClick={() => onChange([...events, emptyEvent()])}>
        + Add event
      </button>
    </div>
  );
}

function EventRow({
  shape,
  event,
  onChange,
  onRemove,
}: {
  shape: StatShape;
  event: EventEntry;
  onChange: (patch: Partial<EventEntry>) => void;
  onRemove: () => void;
}) {
  const nameId = useId();
  const valueId = useId();
  const placeId = useId();

  return (
    <div>
      <label htmlFor={nameId}>
        Event
        <input
          id={nameId}
          type="text"
          placeholder="e.g. 100m, Long Jump"
          value={event.eventName}
          onChange={(e) => onChange({ eventName: e.target.value })}
        />
      </label>
      {shape === "trackAndField" && (
        <label>
          Type
          <select
            value={event.resultType}
            onChange={(e) =>
              onChange({ resultType: e.target.value as "time" | "distance" })
            }
          >
            <option value="time">Time</option>
            <option value="distance">Distance</option>
          </select>
        </label>
      )}
      <label htmlFor={valueId}>
        {shape === "swimming"
          ? "Time (seconds)"
          : event.resultType === "time"
            ? "Time (seconds)"
            : "Distance"}
        <input
          id={valueId}
          type="number"
          value={event.resultValue}
          onChange={(e) => onChange({ resultValue: e.target.value })}
        />
      </label>
      <label htmlFor={placeId}>
        Place
        <input
          id={placeId}
          type="number"
          value={event.place}
          onChange={(e) => onChange({ place: e.target.value })}
        />
      </label>
      <button type="button" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}
