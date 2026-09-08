"use client";

import { useId } from "react";
import type { FieldDescriptor } from "./field-descriptors";

export interface FlatAthleteFieldsProps {
  fields: FieldDescriptor[];
  values: Record<string, string>;
  onChange: (fieldName: string, value: string) => void;
}

/** One athlete's row of inputs for a flat-field sport shape (invasion, volleyball, diamond, golf, crossCountry, tennis, wrestling). */
export function FlatAthleteFields({
  fields,
  values,
  onChange,
}: FlatAthleteFieldsProps) {
  return (
    <>
      {fields.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          value={values[field.name] ?? ""}
          onChange={(value) => onChange(field.name, value)}
        />
      ))}
    </>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldDescriptor;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();

  if (field.kind === "select") {
    return (
      <label htmlFor={id}>
        {field.label}
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select...</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (field.kind === "text") {
    return (
      <label htmlFor={id}>
        {field.label}
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  }

  return (
    <label htmlFor={id}>
      {field.label}
      <input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
