import type { StatShape } from "@/config/school.config";

export type FieldDescriptor =
  | { kind: "number"; name: string; label: string }
  | { kind: "select"; name: string; label: string; options: readonly string[] }
  | { kind: "text"; name: string; label: string };

/** Shapes with a fixed, flat set of per-athlete fields — trackAndField/swimming use a repeating events UI instead (event-fields.tsx). */
export const FLAT_SHAPE_FIELDS: Partial<Record<StatShape, FieldDescriptor[]>> =
  {
    invasion: [
      { kind: "number", name: "goals", label: "Goals" },
      { kind: "number", name: "assists", label: "Assists" },
      { kind: "number", name: "shots", label: "Shots" },
      { kind: "number", name: "saves", label: "Saves" },
    ],
    volleyball: [
      { kind: "number", name: "kills", label: "Kills" },
      { kind: "number", name: "assists", label: "Assists" },
      { kind: "number", name: "digs", label: "Digs" },
      { kind: "number", name: "aces", label: "Aces" },
      { kind: "number", name: "blocks", label: "Blocks" },
    ],
    diamond: [
      { kind: "number", name: "atBats", label: "At Bats" },
      { kind: "number", name: "hits", label: "Hits" },
      { kind: "number", name: "runs", label: "Runs" },
      { kind: "number", name: "rbis", label: "RBIs" },
      { kind: "number", name: "walks", label: "Walks" },
      { kind: "number", name: "strikeouts", label: "Strikeouts" },
    ],
    golf: [
      { kind: "number", name: "strokes", label: "Strokes" },
      { kind: "number", name: "parRelative", label: "Par (+/-)" },
    ],
    crossCountry: [
      { kind: "number", name: "timeSeconds", label: "Time (seconds)" },
      { kind: "number", name: "place", label: "Place" },
    ],
    tennis: [
      {
        kind: "select",
        name: "matchResult",
        label: "Result",
        options: ["win", "loss"],
      },
      { kind: "number", name: "setsWon", label: "Sets Won" },
      { kind: "number", name: "setsLost", label: "Sets Lost" },
    ],
    wrestling: [
      { kind: "number", name: "weightClass", label: "Weight Class" },
      {
        kind: "select",
        name: "result",
        label: "Result",
        options: ["win", "loss"],
      },
      { kind: "text", name: "method", label: "Method (optional)" },
    ],
  };
