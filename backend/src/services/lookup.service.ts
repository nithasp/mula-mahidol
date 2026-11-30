import { DAYS_OF_WEEK, GRADE_LEVELS, SEMESTERS } from '../data/calendar';
import { LookupRepository } from '../repositories/lookup.repository';
import { Classroom, Lookups, Subject, SubjectGroup, Teacher, Term } from '../types/lookup.types';
import { AppError } from '../utils/errors';

function required<T>(value: T | null, what: string): T {
  if (value === null) throw new AppError(`${what} does not exist`, 400, 'invalid_request');
  return value;
}

export interface TermSelector {
  termId?: number | undefined;
  academicYear?: number | undefined;
  semester?: number | undefined;
}

export function createLookupService({ lookups }: { lookups: LookupRepository }) {
  return {
    async all(): Promise<Lookups> {
      const [terms, curricula, branches, subjectGroups, teachers, classrooms, subjects] = await Promise.all([
        lookups.terms(),
        lookups.curricula(),
        lookups.branches(),
        lookups.subjectGroups(),
        lookups.teachers(),
        lookups.classrooms(),
        lookups.subjects(),
      ]);
      return {
        terms,
        currentTerm: terms.find((term) => term.isCurrent) ?? terms[0] ?? null,
        academicYears: [...new Set(terms.map((term) => term.academicYear))].sort((a, b) => b - a),
        semesters: SEMESTERS,
        gradeLevels: GRADE_LEVELS,
        daysOfWeek: DAYS_OF_WEEK,
        curricula,
        branches,
        subjectGroups,
        teachers,
        classrooms,
        subjects,
      };
    },

    // An explicit term wins, then a year and semester pair, then the current term
    async resolveTerm(selector: TermSelector): Promise<Term> {
      if (selector.termId) {
        const term = await lookups.findTerm(selector.termId);
        if (!term) throw new AppError('Term not found', 404, 'not_found');
        return term;
      }
      if (selector.academicYear && selector.semester) {
        const term = await lookups.findTermBy(selector.academicYear, selector.semester);
        if (!term) throw new AppError('Term not found', 404, 'not_found');
        return term;
      }
      const current = await lookups.currentTerm();
      if (!current) throw new AppError('No current term is set', 404, 'not_found');
      return current;
    },

    async requireTerm(id: number): Promise<Term> {
      return required(await lookups.findTerm(id), 'Term');
    },

    async requireSubject(id: number): Promise<Subject> {
      return required(await lookups.findSubject(id), 'Subject');
    },

    async requireSubjectGroup(id: number): Promise<SubjectGroup> {
      return required(await lookups.findSubjectGroup(id), 'Subject group');
    },

    async requireTeacher(id: number): Promise<Teacher> {
      return required(await lookups.findTeacher(id), 'Teacher');
    },

    async requireClassroom(id: number): Promise<Classroom> {
      return required(await lookups.findClassroom(id), 'Classroom');
    },

    findClassroom: (id: number): Promise<Classroom | null> => lookups.findClassroom(id),
    findTeacher: (id: number): Promise<Teacher | null> => lookups.findTeacher(id),
  };
}

export type LookupService = ReturnType<typeof createLookupService>;
