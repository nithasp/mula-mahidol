import { z } from 'zod';
import { TIMETABLE_VIEWS } from '../types/schedule.types';
import { SECTION_SORTS } from '../types/section.types';
import {
  asNumber,
  booleanParam,
  nullableText,
  pageShape,
  positiveInt,
  searchText,
  termShape,
  wholeNumber,
} from './common.schema';

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

const filterShape = {
  ...termShape,
  curriculumId: positiveInt.optional(),
  branchId: positiveInt.optional(),
  subjectGroupId: positiveInt.optional(),
  gradeLevel: wholeNumber(1, 6).optional(),
  teacherId: positiveInt.optional(),
  classroomId: positiveInt.optional(),
  search: searchText,
  scheduled: booleanParam,
  sort: z.enum(SECTION_SORTS).default('subject'),
};

export const sectionFilterSchema = z.object(filterShape);

export const sectionListSchema = z.object({ ...filterShape, ...pageShape });

export const sectionExportSchema = z.object({ ...filterShape, lang: z.enum(['th', 'en']).default('th') });

export const sectionInputSchema = z
  .object({
    termId: positiveInt,
    subjectId: positiveInt,
    subjectGroupId: positiveInt.nullish(),
    classGroup: wholeNumber(1, 99).nullish(),
    autoClassGroup: z.boolean('must be true or false').optional(),
    gradeLevels: z
      .array(wholeNumber(1, 6), 'must be a list')
      .min(1, 'must have at least one grade level')
      .max(6),
    studentsCount: wholeNumber(1, 999),
    classroomId: positiveInt,
    teacherId: positiveInt,
    weeklyHours: z.preprocess(
      asNumber,
      z
        .number('must be a number')
        .min(0.5, 'must be at least 0.5')
        .max(40, 'must be at most 40')
        .refine((value) => Number.isInteger(value * 2), { error: 'must be in steps of 0.5' }),
    ),
    note: nullableText(500).optional(),
  })
  .refine((input) => input.autoClassGroup || input.classGroup, {
    error: 'is required unless autoClassGroup is set',
    path: ['classGroup'],
  });

export const scheduleInputSchema = z.object({
  dayOfWeek: wholeNumber(1, 7),
  startTime: z.string('is required').regex(HH_MM, 'must be in HH:MM form'),
  endTime: z.string('is required').regex(HH_MM, 'must be in HH:MM form'),
  classroomId: positiveInt.nullish(),
});

export const timetableFilterSchema = z.object({
  ...termShape,
  view: z.enum(TIMETABLE_VIEWS).default('all'),
  teacherId: positiveInt.optional(),
  classroomId: positiveInt.optional(),
  gradeLevel: wholeNumber(1, 6).optional(),
  branchId: positiveInt.optional(),
});
