/**
 * Shared primitive contracts: identifiers, ISO codes, URLs and dates.
 *
 * Codes are validated by shape only. Membership in the taxonomy tables is a
 * database concern and is checked by the seed loader against `countries`.
 */
import { z } from "./zod.js";

export const iso2Code = z
  .string()
  .regex(/^[A-Z]{2}$/, "Expected an uppercase ISO 3166-1 alpha-2 code");

export const iso3Code = z
  .string()
  .regex(/^[A-Z]{3}$/, "Expected an uppercase ISO 3166-1 alpha-3 code");

export const currencyCode = z
  .string()
  .regex(/^[A-Z]{3}$/, "Expected an uppercase ISO 4217 currency code");

export const slug = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Expected a kebab-case slug");

export const httpUrl = z.url({ protocol: /^https?$/ }).max(2048);

export const dateOnly = z.iso.date();
export const timestamp = z.iso.datetime({ offset: true });

export const nonEmptyText = z.string().trim().min(1).max(4000);
export const shortText = z.string().trim().min(1).max(300);

/** A percentage or scale value. `null` means unknown, never zero. */
export const gpaValue = z.number().min(0).max(100).nullable();

export const yearValue = z.number().int().min(1900).max(2200).nullable();

export const moneyAmount = z.number().finite().min(0).max(10_000_000).nullable();
