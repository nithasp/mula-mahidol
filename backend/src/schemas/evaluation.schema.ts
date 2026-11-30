import { z } from 'zod';
import { EVALUATION_STATUSES } from '../types/evaluation.types';
import { nullableText, pageShape, positiveInt, searchText, termShape, wholeNumber } from './common.schema';

const filterShape = {
  ...termShape,
  status: z.enum(EVALUATION_STATUSES).optional(),
  teacherId: positiveInt.optional(),
  search: searchText,
};

export const evaluationFilterSchema = z.object(filterShape);

export const evaluationListSchema = z.object({ ...filterShape, ...pageShape });

const score = z.union([z.number('must be a number or null').min(0, 'must be 0 or more').max(100), z.null()]);

export const weightsSchema = z.object({
  attendance: wholeNumber(0, 100),
  assignment: wholeNumber(0, 100),
  midterm: wholeNumber(0, 100),
  final: wholeNumber(0, 100),
});

export const scoreSaveSchema = z.object({
  weights: weightsSchema.optional(),
  scores: z
    .array(
      z.object({
        enrollmentId: positiveInt,
        attendance: score,
        assignment: score,
        midterm: score,
        final: score,
      }),
      'must be a list',
    )
    .max(1000),
});

export const reviewSchema = z.object({
  comment: nullableText(1000).optional(),
});
