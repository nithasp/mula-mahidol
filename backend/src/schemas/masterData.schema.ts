import { z } from 'zod';
import { ROOM_TYPES } from '../types/lookup.types';
import { MASTER_DATA_KINDS, MasterDataKind, MasterInput } from '../types/masterData.types';
import { pageShape, positiveInt, requiredText, searchText, wholeNumber } from './common.schema';

const blankToNull = (value: unknown): unknown =>
  value === undefined || (typeof value === 'string' && value.trim() === '') ? null : value;

// Optional labels (a title, a building) are stored as '' rather than NULL, matching the columns
const optionalLabel = (max: number) =>
  z.preprocess(
    (value) => (value === undefined || value === null ? '' : value),
    z.string('must be text').trim().max(max, `must be at most ${max} characters`),
  );

const isoDate = z.preprocess(
  blankToNull,
  z.union([z.iso.date('must be a date in YYYY-MM-DD form'), z.null()]),
);

const namedShape = {
  code: requiredText(20),
  nameTh: requiredText(200),
  nameEn: requiredText(200),
};

export const masterDataKindSchema = z.enum(
  MASTER_DATA_KINDS,
  `must be one of ${MASTER_DATA_KINDS.join(', ')}`,
);

export const masterDataListSchema = z.object({ search: searchText, ...pageShape });

export const namedInputSchema = z.object(namedShape);

export const subjectGroupInputSchema = z.object({
  ...namedShape,
  color: z
    .string('is required')
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'must be a hex colour such as #1D4F91')
    .transform((value) => value.toUpperCase()),
});

export const subjectInputSchema = z.object({
  codeTh: requiredText(20),
  codeEn: requiredText(20),
  nameTh: requiredText(200),
  nameEn: requiredText(200),
  credits: wholeNumber(0, 12),
  creditPattern: z.preprocess(
    (value) => (value === undefined || value === null ? '' : value),
    z
      .string('must be text')
      .trim()
      .regex(/^(\d{1,2}-\d{1,2}-\d{1,2})?$/, 'must be lecture-lab-self study hours such as 3-0-6'),
  ),
  curriculumId: positiveInt,
  branchId: positiveInt,
  subjectGroupId: positiveInt,
});

export const classroomInputSchema = z.object({
  code: requiredText(20),
  nameTh: requiredText(150),
  nameEn: requiredText(150),
  buildingTh: optionalLabel(150),
  buildingEn: optionalLabel(150),
  capacity: wholeNumber(1, 999),
  roomType: z.enum(ROOM_TYPES, `must be one of ${ROOM_TYPES.join(', ')}`),
});

export const teacherInputSchema = z.object({
  code: requiredText(20),
  titleTh: optionalLabel(30),
  titleEn: optionalLabel(40),
  firstNameTh: requiredText(100),
  lastNameTh: requiredText(100),
  firstNameEn: requiredText(100),
  lastNameEn: requiredText(100),
  email: z.preprocess(
    blankToNull,
    z.union([z.email('must be an email address').max(150, 'must be at most 150 characters'), z.null()]),
  ),
  maxWeeklyHours: wholeNumber(1, 60),
});

export const termInputSchema = z
  .object({
    academicYear: wholeNumber(2500, 2700),
    semester: wholeNumber(1, 3),
    startDate: isoDate,
    endDate: isoDate,
    isCurrent: z.boolean('must be true or false').default(false),
  })
  .refine((term) => !term.startDate || !term.endDate || term.startDate <= term.endDate, {
    error: 'must not be before startDate',
    path: ['endDate'],
  });

export const MASTER_DATA_INPUT_SCHEMAS: Record<MasterDataKind, z.ZodType<MasterInput>> = {
  subjects: subjectInputSchema,
  'subject-groups': subjectGroupInputSchema,
  curricula: namedInputSchema,
  branches: namedInputSchema,
  classrooms: classroomInputSchema,
  teachers: teacherInputSchema,
  terms: termInputSchema,
};
