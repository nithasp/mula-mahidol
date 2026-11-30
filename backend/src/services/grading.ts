import {
  EvaluationStats,
  EvaluationStudent,
  GRADES,
  Grade,
  SCORE_COMPONENTS,
  Scores,
  Weights,
} from '../types/evaluation.types';
import { AppError } from '../utils/errors';
import { round } from '../utils/text';

export const GRADE_SCALE: ReadonlyArray<{ grade: Grade; min: number; points: number }> = [
  { grade: 'A', min: 80, points: 4 },
  { grade: 'B+', min: 75, points: 3.5 },
  { grade: 'B', min: 70, points: 3 },
  { grade: 'C+', min: 65, points: 2.5 },
  { grade: 'C', min: 60, points: 2 },
  { grade: 'D+', min: 55, points: 1.5 },
  { grade: 'D', min: 50, points: 1 },
  { grade: 'F', min: 0, points: 0 },
];

export const DEFAULT_WEIGHTS: Weights = { attendance: 10, assignment: 20, midterm: 30, final: 40 };

export const isComplete = (scores: Scores): boolean =>
  SCORE_COMPONENTS.every((component) => scores[component] !== null);

// Each component is entered out of its own weight, so the total is a plain sum out of 100
export function totalOf(scores: Scores): number | null {
  if (!isComplete(scores)) return null;
  return round(SCORE_COMPONENTS.reduce((sum, component) => sum + (scores[component] ?? 0), 0));
}

export function gradeOf(total: number): Grade {
  return (GRADE_SCALE.find((step) => total >= step.min) ?? GRADE_SCALE[GRADE_SCALE.length - 1]!).grade;
}

export const gradePoints = (grade: Grade): number =>
  GRADE_SCALE.find((step) => step.grade === grade)?.points ?? 0;

export function validateWeights(weights: Weights): void {
  const values = SCORE_COMPONENTS.map((component) => weights[component]);
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 100)) {
    throw new AppError('Each weight must be a whole number from 0 to 100', 400, 'invalid_request');
  }
  if (values.reduce((sum, value) => sum + value, 0) !== 100) {
    throw new AppError('The weights must add up to 100', 400, 'invalid_request');
  }
}

export function validateScores(scores: Scores, weights: Weights, studentCode: string): void {
  for (const component of SCORE_COMPONENTS) {
    const value = scores[component];
    if (value === null) continue;
    if (!Number.isFinite(value) || value < 0 || value > weights[component] || round(value) !== value) {
      throw new AppError(
        `${component} score of student ${studentCode} must be between 0 and ${weights[component]} with at most 2 decimals`,
        400,
        'invalid_request',
        { studentCode, component, max: weights[component] },
      );
    }
  }
}

export function statsOf(students: Pick<EvaluationStudent, 'total' | 'grade'>[]): EvaluationStats {
  const totals = students.flatMap((student) => (student.total === null ? [] : [student.total]));
  const grades = students.flatMap((student) => (student.grade === null ? [] : [student.grade]));
  const count = totals.length;
  const average = count ? totals.reduce((sum, value) => sum + value, 0) / count : null;
  const variance =
    average === null ? null : totals.reduce((sum, value) => sum + (value - average) ** 2, 0) / count;

  return {
    enrolled: students.length,
    graded: count,
    average: average === null ? null : round(average),
    max: count ? Math.max(...totals) : null,
    min: count ? Math.min(...totals) : null,
    sd: variance === null ? null : round(Math.sqrt(variance)),
    gpa: grades.length
      ? round(grades.reduce((sum, grade) => sum + gradePoints(grade), 0) / grades.length)
      : null,
    passRate: grades.length
      ? round((grades.filter((grade) => grade !== 'F').length / grades.length) * 100, 1)
      : null,
    distribution: GRADES.map((grade) => ({ grade, count: grades.filter((value) => value === grade).length })),
  };
}
