"use client";

/**
 * The 60-second onboarding form.
 *
 * Every answer is optional and `null` is a real answer ("not stated"), so an
 * empty field is submitted as unknown rather than as zero or `false`. The form
 * validates with the same contract the server action re-runs: a value this
 * component accepts cannot be one the server rejects.
 */
import { EDUCATION_LEVELS } from "@bursary/schema";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { LEVEL_LABELS } from "../search/labels";
import { Button } from "../ui/button";

import { saveProfileAction } from "./actions";
import { toProfileInput, type ProfileFormErrors, type ProfileFormValues } from "./form";
import { COUNTRY_OPTIONS, DISCIPLINE_OPTIONS, LANGUAGE_OPTIONS } from "./options";
import {
  CountryMultiSelect,
  DisciplinePicker,
  FIELD_IDS,
  NeedBasedPicker,
  SelectField,
  TextField,
  type ProfileField,
} from "./profile-fields";
import { InstitutionListField, LanguagePicker } from "./profile-study-fields";

const EDUCATION_CHOICES = EDUCATION_LEVELS.map((level) => ({
  value: level,
  label: LEVEL_LABELS[level],
}));

const COUNTRY_CHOICES = COUNTRY_OPTIONS.map(({ code, name }) => ({ value: code, label: name }));

interface ProfileFormProps {
  readonly initial: ProfileFormValues;
}

export function ProfileForm({ initial }: ProfileFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<ProfileFormValues>(initial);
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setField<K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const result = toProfileInput(values);
    if (!result.ok) {
      setErrors(result.errors);
      const first = (Object.keys(result.errors)[0] ?? null) as ProfileField | null;
      if (first) document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }

    setErrors({});
    setSaving(true);
    const saved = await saveProfileAction(result.input);
    if (!saved.ok) {
      setSaving(false);
      setFormError(saved.message);
      return;
    }

    router.push("/matches");
    router.refresh();
  }

  const errorFields = Object.keys(errors) as ProfileField[];

  return (
    <form className="mt-8 space-y-8" onSubmit={submit}>
      {errorFields.length > 0 ? (
        <div role="alert" className="rounded-md border border-danger bg-surface-sunken p-4">
          <p className="font-medium text-ink">
            {errorFields.length === 1
              ? "One answer needs attention."
              : `${errorFields.length} answers need attention.`}
          </p>
          <ul className="mt-2 list-inside list-disc text-sm text-danger">
            {errorFields.map((field) => (
              <li key={field}>{errors[field]}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {formError ? (
        <p
          role="alert"
          className="rounded-md border border-danger bg-surface-sunken p-4 text-danger"
        >
          {formError}
        </p>
      ) : null}

      <fieldset className="space-y-5">
        <legend className="font-display text-xl text-ink">About you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id={FIELD_IDS.educationLevel}
            label="Education level"
            value={values.educationLevel}
            onChange={(value) => setField("educationLevel", value)}
            options={EDUCATION_CHOICES}
            placeholder="Not stated"
            hint="Where you are now, or will be when you apply."
            error={errors.educationLevel}
          />
          <TextField
            id={FIELD_IDS.age}
            label="Age"
            type="number"
            min={0}
            max={120}
            step={1}
            value={values.age}
            onChange={(value) => setField("age", value)}
            hint="Optional. Some awards set age limits."
            error={errors.age}
          />
          <SelectField
            id={FIELD_IDS.citizenship}
            label="Citizenship"
            value={values.citizenship}
            onChange={(value) => setField("citizenship", value)}
            options={COUNTRY_CHOICES}
            placeholder="Not stated"
            hint="The country on your passport."
            error={errors.citizenship}
          />
          <SelectField
            id={FIELD_IDS.residency}
            label="Country of residence"
            value={values.residency}
            onChange={(value) => setField("residency", value)}
            options={COUNTRY_CHOICES}
            placeholder="Not stated"
            hint="Where you usually live."
            error={errors.residency}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-xl text-ink">What you want to study</legend>
        <DisciplinePicker
          value={values.disciplines}
          onChange={(value) => setField("disciplines", value)}
          options={DISCIPLINE_OPTIONS}
          error={errors.disciplines}
        />
        <InstitutionListField
          value={values.institutions}
          onChange={(value) => setField("institutions", value)}
          error={errors.institutions}
        />
        <LanguagePicker
          value={values.studyLanguages}
          onChange={(value) => setField("studyLanguages", value)}
          options={LANGUAGE_OPTIONS}
          error={errors.studyLanguages}
        />
        <CountryMultiSelect
          value={values.studyCountries}
          onChange={(value) => setField("studyCountries", value)}
          options={COUNTRY_OPTIONS}
          hint="Pick up to 50 countries. Leave it empty to search everywhere."
          error={errors.studyCountries}
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-xl text-ink">Funding situation</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id={FIELD_IDS.gpa}
            label="GPA"
            inputMode="decimal"
            value={values.gpa}
            onChange={(value) => setField("gpa", value)}
            hint="Your current or final grade."
            error={errors.gpa}
          />
          <TextField
            id={FIELD_IDS.gpaScale}
            label="GPA scale"
            inputMode="decimal"
            value={values.gpaScale}
            onChange={(value) => setField("gpaScale", value)}
            hint="What that GPA is out of, for example 4 or 100."
            error={errors.gpaScale}
          />
        </div>
        <NeedBasedPicker
          value={values.needBased}
          onChange={(value) => setField("needBased", value)}
          error={errors.needBased}
        />
      </fieldset>

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save and see matches"}
        </Button>
        <Link href="/" className="text-sm text-accent">
          Skip for now
        </Link>
      </div>
    </form>
  );
}
