import { EvaluationStatus } from './evaluation.types';
import { Classroom, Subject, SubjectGroup, Teacher, Term } from './lookup.types';

export interface SectionSchedule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Section {
  id: number;
  term: Term;
  subject: Subject;
  subjectGroup: SubjectGroup;
  classGroup: number;
  gradeLevels: number[];
  studentsCount: number;
  enrolledCount: number;
  classroom: Classroom | null;
  teacher: Teacher;
  weeklyHours: number;
  note: string | null;
  schedule: SectionSchedule | null;
  evaluationId: number | null;
  evaluationStatus: EvaluationStatus;
  locked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const SECTION_SORTS = ['subject', 'schedule', 'updated'] as const;

export type SectionSort = (typeof SECTION_SORTS)[number];

export interface SectionFilter {
  termId?: number | undefined;
  academicYear?: number | undefined;
  semester?: number | undefined;
  curriculumId?: number | undefined;
  branchId?: number | undefined;
  subjectGroupId?: number | undefined;
  gradeLevel?: number | undefined;
  teacherId?: number | undefined;
  classroomId?: number | undefined;
  search?: string | undefined;
  scheduled?: boolean | undefined;
}

export interface SectionInput {
  termId: number;
  subjectId: number;
  subjectGroupId?: number | null | undefined;
  classGroup?: number | null | undefined;
  autoClassGroup?: boolean | undefined;
  gradeLevels: number[];
  studentsCount: number;
  classroomId: number;
  teacherId: number;
  weeklyHours: number;
  note?: string | null | undefined;
}

export interface SectionRow {
  termId: number;
  subjectId: number;
  subjectGroupId: number;
  classGroup: number;
  gradeLevels: number[];
  studentsCount: number;
  classroomId: number;
  teacherId: number;
  weeklyHours: number;
  note: string | null;
}

export interface ScheduleInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  classroomId?: number | null | undefined;
}

export type ConflictKind = 'teacher' | 'classroom';

export interface ScheduleConflict {
  sectionId: number;
  kinds: ConflictKind[];
  subjectCodeTh: string;
  subjectCodeEn: string;
  subjectNameTh: string;
  subjectNameEn: string;
  classGroup: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  teacherNameTh: string;
  teacherNameEn: string;
  classroomNameTh: string | null;
  classroomNameEn: string | null;
}

export interface SlotQuery {
  termId: number;
  excludeSectionId: number | null;
  teacherId: number;
  classroomId: number | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}
