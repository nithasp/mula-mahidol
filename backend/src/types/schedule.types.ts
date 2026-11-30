import { Classroom, Teacher, Term } from './lookup.types';
import { Section } from './section.types';

export const TIMETABLE_VIEWS = ['all', 'teacher', 'classroom', 'grade_level'] as const;

export type TimetableView = (typeof TIMETABLE_VIEWS)[number];

export interface TimetableFilter {
  termId?: number | undefined;
  academicYear?: number | undefined;
  semester?: number | undefined;
  view: TimetableView;
  teacherId?: number | undefined;
  classroomId?: number | undefined;
  gradeLevel?: number | undefined;
  branchId?: number | undefined;
}

export interface TimetableSummary {
  totalSections: number;
  scheduledSections: number;
  unscheduledSections: number;
  scheduledHours: number;
  plannedHours: number;
  teacher: Teacher | null;
  classroom: Classroom | null;
  loadPercent: number | null;
}

export interface Timetable {
  term: Term;
  view: TimetableView;
  scheduled: Section[];
  unscheduled: Section[];
  summary: TimetableSummary;
}
