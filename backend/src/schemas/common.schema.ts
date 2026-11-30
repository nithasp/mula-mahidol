import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_QUERY_STRING_LENGTH = 100;

const WHOLE_NUMBER = 'must be a whole number greater than 0';

export const asNumber = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() !== '' ? Number(value) : value;

export const wholeNumber = (min: number, max: number) => {
  const message = `must be a whole number between ${min} and ${max}`;
  return z.preprocess(asNumber, z.number(message).int(message).min(min, message).max(max, message));
};

export const positiveInt = z.preprocess(
  asNumber,
  z.number(WHOLE_NUMBER).int(WHOLE_NUMBER).positive(WHOLE_NUMBER).max(2_147_483_647, WHOLE_NUMBER),
);

export const requiredText = (max: number) =>
  z.string('is required').trim().min(1, 'is required').max(max, `must be at most ${max} characters`);

export const optionalText = (max: number) => requiredText(max).optional();

export const nullableText = (max: number) =>
  z
    .union([z.string().trim().max(max, `must be at most ${max} characters`), z.null()])
    .transform((value) => (value === null || value === '' ? null : value));

export const password = z
  .string('is required')
  .min(MIN_PASSWORD_LENGTH, `must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(128, 'must be at most 128 characters');

export const searchText = z
  .string('must be a single value')
  .max(MAX_QUERY_STRING_LENGTH, `must be at most ${MAX_QUERY_STRING_LENGTH} characters`)
  .transform((value) => value.trim())
  .transform((value) => (value === '' ? undefined : value))
  .optional();

export const booleanParam = z
  .enum(['true', 'false'], 'must be true or false')
  .transform((value) => value === 'true')
  .optional();

export const langSchema = z.object({ lang: z.enum(['th', 'en']).default('th') });

export const pageShape = {
  page: wholeNumber(1, 100_000).default(1),
  limit: wholeNumber(1, MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
};

export const termShape = {
  termId: positiveInt.optional(),
  academicYear: wholeNumber(2500, 2700).optional(),
  semester: wholeNumber(1, 3).optional(),
};
