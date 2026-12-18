/**
 * Optional study-context controls that sit beside the field and destination
 * pickers: named institutions and the languages the applicant studies in.
 *
 * Both are optional and unknown when left empty, so an applicant who does not
 * answer is not penalised by the matcher.
 */
import { Checkbox } from "../ui/checkbox";
import { Textarea } from "../ui/field-controls";

import { describedBy, FieldFrame } from "./field-frame";
import type { LanguageOption } from "./options";
import { FIELD_IDS } from "./profile-fields";

const INSTITUTIONS_HINT =
  "One per line. Optional — helps rank awards that name an institution.";

interface InstitutionListFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: string;
}

export function InstitutionListField({ value, onChange, error }: InstitutionListFieldProps) {
  const id = FIELD_IDS.institutions;
  return (
    <FieldFrame id={id} label="Institutions" hint={INSTITUTIONS_HINT} error={error}>
      <Textarea
        id={id}
        rows={3}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, INSTITUTIONS_HINT, error)}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldFrame>
  );
}

interface LanguagePickerProps {
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly options: readonly LanguageOption[];
  readonly error?: string;
}

export function LanguagePicker({ value, onChange, options, error }: LanguagePickerProps) {
  const id = FIELD_IDS.studyLanguages;
  const toggle = (code: string) => {
    onChange(value.includes(code) ? value.filter((entry) => entry !== code) : [...value, code]);
  };

  return (
    <fieldset aria-describedby={describedBy(id, undefined, error)}>
      <legend className="block text-sm font-medium text-ink">Languages you study in</legend>
      <p className="mt-1 text-sm text-ink-muted">
        Optional. Used to rank awards that state a language of study; language test scores are
        separate.
      </p>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
        {options.map((option, index) => (
          <Checkbox
            key={option.code}
            id={`${id}-${index}`}
            checked={value.includes(option.code)}
            onChange={() => toggle(option.code)}
            label={option.label}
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
