/**
 * The presentational controls of the onboarding form.
 *
 * Each control owns its label, hint and error so the `aria-describedby` pair is
 * always the same two ids the form renders; a field cannot lose its hint when
 * an error appears. No control holds state: `profile-form.tsx` does, so one
 * submit can validate every field at once.
 */
import type { InputHTMLAttributes, ReactNode } from "react";

import { Checkbox } from "../ui/checkbox";
import { cx } from "../ui/cx";
import { Input, Select } from "../ui/field-controls";

import type { CountryOption } from "./options";

/** Stable ids, so a validation failure can focus the field it named. */
export const FIELD_IDS = {
  educationLevel: "education-level",
  age: "age",
  citizenship: "citizenship",
  residency: "residency",
  disciplines: "disciplines",
  studyCountries: "study-countries",
  gpa: "gpa",
  gpaScale: "gpa-scale",
  needBased: "need-based",
} as const;

export type ProfileField = keyof typeof FIELD_IDS;

export interface Choice {
  readonly value: string;
  readonly label: string;
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

interface FieldFrameProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly children: ReactNode;
}

function FieldFrame({ id, label, hint, error, children }: FieldFrameProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      <div className="mt-1">{children}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface TextFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly hint?: string;
  readonly error?: string;
  readonly type?: InputHTMLAttributes<HTMLInputElement>["type"];
  readonly inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  readonly autoComplete?: string;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  type = "text",
  inputMode,
  autoComplete,
  min,
  max,
  step,
}: TextFieldProps) {
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <Input
        id={id}
        type={type}
        value={value}
        inputMode={inputMode}
        autoComplete={autoComplete}
        min={min}
        max={max}
        step={step}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldFrame>
  );
}

interface SelectFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly Choice[];
  readonly placeholder?: string;
  readonly hint?: string;
  readonly error?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  hint,
  error,
}: SelectFieldProps) {
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <Select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FieldFrame>
  );
}

interface CountryMultiSelectProps {
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly options: readonly CountryOption[];
  readonly hint: string;
  readonly error?: string;
}

export function CountryMultiSelect({
  value,
  onChange,
  options,
  hint,
  error,
}: CountryMultiSelectProps) {
  const id = FIELD_IDS.studyCountries;
  return (
    <FieldFrame id={id} label="Study destinations" hint={hint} error={error}>
      <Select
        multiple
        size={8}
        id={id}
        value={[...value]}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) =>
          onChange(Array.from(event.target.selectedOptions, (option) => option.value))
        }
      >
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.name}
          </option>
        ))}
      </Select>
    </FieldFrame>
  );
}

interface DisciplinePickerProps {
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly options: readonly string[];
  readonly error?: string;
}

export function DisciplinePicker({ value, onChange, options, error }: DisciplinePickerProps) {
  const id = FIELD_IDS.disciplines;
  const toggle = (field: string) => {
    onChange(value.includes(field) ? value.filter((entry) => entry !== field) : [...value, field]);
  };

  return (
    <fieldset aria-describedby={describedBy(id, undefined, error)}>
      <legend className="block text-sm font-medium text-ink">Fields of study</legend>
      <p className="mt-1 text-sm text-ink-muted">Pick every broad field that fits.</p>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {options.map((field, index) => (
          <Checkbox
            key={field}
            id={`${id}-${index}`}
            checked={value.includes(field)}
            onChange={() => toggle(field)}
            label={field}
          />
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

interface NeedBasedPickerProps {
  readonly value: "" | "yes" | "no";
  readonly onChange: (value: "" | "yes" | "no") => void;
  readonly error?: string;
}

const NEED_CHOICES = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "", label: "Prefer not to say" },
] as const;

export function NeedBasedPicker({ value, onChange, error }: NeedBasedPickerProps) {
  const id = FIELD_IDS.needBased;
  return (
    <fieldset aria-describedby={describedBy(id, undefined, error)}>
      <legend className="block text-sm font-medium text-ink">
        Does your choice depend on financial need?
      </legend>
      <p className="mt-1 text-sm text-ink-muted">
        Used to rank need-based awards. It never excludes you.
      </p>
      <div className="mt-2 flex flex-wrap gap-4">
        {NEED_CHOICES.map((choice) => (
          <label
            key={choice.value || "unstated"}
            className={cx("inline-flex items-center gap-2 text-ink")}
          >
            <input
              type="radio"
              name={id}
              value={choice.value}
              checked={value === choice.value}
              className="size-4 accent-accent"
              aria-invalid={error ? true : undefined}
              onChange={() => onChange(choice.value)}
            />
            <span>{choice.label}</span>
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
