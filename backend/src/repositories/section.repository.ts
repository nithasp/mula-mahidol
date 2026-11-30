import pool from '../database';
import { Queryable } from '../types/database.types';
import { EvaluationStatus } from '../types/evaluation.types';
import { Classroom, Subject, SubjectGroup, Teacher, Term } from '../types/lookup.types';
import { PageQuery } from '../types/pagination.types';
import {
  ConflictKind,
  ScheduleConflict,
  Section,
  SectionFilter,
  SectionRow,
  SectionSchedule,
  SectionSort,
  SlotQuery,
} from '../types/section.types';
import { offsetOf } from '../utils/paging';
import { requireRow } from '../utils/rows';
import { likePattern } from '../utils/text';
import { SECTION_COLUMNS, SECTION_FROM, teacherNameEn, teacherNameTh, withTermNames } from './fragments';

const ORDER: Record<SectionSort, string> = {
  subject: 'sub.code_en ASC, s.class_group ASC, s.id ASC',
  schedule: 's.day_of_week ASC NULLS LAST, s.start_time ASC NULLS LAST, sub.code_en ASC, s.class_group ASC',
  updated: 's.updated_at DESC, s.id DESC',
};

export interface WhereClause {
  clauses: string[];
  values: unknown[];
}

export function sectionWhere(
  filter: SectionFilter,
  start: WhereClause = { clauses: [], values: [] },
): WhereClause {
  const { clauses, values } = start;
  const param = (value: unknown): string => `$${values.push(value)}`;

  if (filter.termId) clauses.push(`s.term_id = ${param(filter.termId)}`);
  if (filter.academicYear) clauses.push(`t.academic_year = ${param(filter.academicYear)}`);
  if (filter.semester) clauses.push(`t.semester = ${param(filter.semester)}`);
  if (filter.curriculumId) clauses.push(`sub.curriculum_id = ${param(filter.curriculumId)}`);
  if (filter.branchId) clauses.push(`sub.branch_id = ${param(filter.branchId)}`);
  if (filter.subjectGroupId) clauses.push(`s.subject_group_id = ${param(filter.subjectGroupId)}`);
  if (filter.gradeLevel) clauses.push(`s.grade_levels @> ARRAY[${param(filter.gradeLevel)}::smallint]`);
  if (filter.teacherId) clauses.push(`s.teacher_id = ${param(filter.teacherId)}`);
  if (filter.classroomId) clauses.push(`s.classroom_id = ${param(filter.classroomId)}`);
  if (filter.scheduled === true) clauses.push('s.day_of_week IS NOT NULL');
  if (filter.scheduled === false) clauses.push('s.day_of_week IS NULL');
  if (filter.search) {
    const p = param(likePattern(filter.search));
    clauses.push(
      `(sub.code_th ILIKE ${p} OR sub.code_en ILIKE ${p} OR sub.name_th ILIKE ${p} OR sub.name_en ILIKE ${p}
        OR ${teacherNameTh('tc')} ILIKE ${p} OR ${teacherNameEn('tc')} ILIKE ${p})`,
    );
  }
  return { clauses, values };
}

export const whereSql = ({ clauses }: WhereClause): string =>
  clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

export function toSection(row: Record<string, unknown>): Section {
  const status = row.evaluation_status as EvaluationStatus;
  return {
    id: row.id as number,
    term: withTermNames(row.term as Omit<Term, 'nameTh' | 'nameEn'>),
    subject: row.subject as Subject,
    subjectGroup: row.subject_group as SubjectGroup,
    classGroup: row.class_group as number,
    gradeLevels: row.grade_levels as number[],
    studentsCount: row.students_count as number,
    enrolledCount: Number(row.enrolled_count ?? 0),
    classroom: (row.classroom as Classroom | null) ?? null,
    teacher: row.teacher as Teacher,
    weeklyHours: Number(row.weekly_hours),
    note: (row.note as string | null) ?? null,
    schedule: (row.schedule as SectionSchedule | null) ?? null,
    evaluationId: (row.evaluation_id as number | null) ?? null,
    evaluationStatus: status,
    locked: status === 'submitted' || status === 'approved',
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

export class SectionRepository {
  async list(
    filter: SectionFilter,
    sort: SectionSort,
    page: PageQuery,
    db: Queryable = pool,
  ): Promise<Section[]> {
    const where = sectionWhere(filter);
    const limit = `$${where.values.push(page.limit)}`;
    const offset = `$${where.values.push(offsetOf(page))}`;
    const { rows } = await db.query(
      `SELECT ${SECTION_COLUMNS} ${SECTION_FROM} ${whereSql(where)} ORDER BY ${ORDER[sort]} LIMIT ${limit} OFFSET ${offset}`,
      where.values,
    );
    return rows.map(toSection);
  }

  async listAll(filter: SectionFilter, sort: SectionSort, db: Queryable = pool): Promise<Section[]> {
    const where = sectionWhere(filter);
    const { rows } = await db.query(
      `SELECT ${SECTION_COLUMNS} ${SECTION_FROM} ${whereSql(where)} ORDER BY ${ORDER[sort]}`,
      where.values,
    );
    return rows.map(toSection);
  }

  async count(filter: SectionFilter, db: Queryable = pool): Promise<number> {
    const where = sectionWhere(filter);
    const { rows } = await db.query(
      `SELECT COUNT(*) AS total ${SECTION_FROM} ${whereSql(where)}`,
      where.values,
    );
    return Number(rows[0]?.total ?? 0);
  }

  async findById(id: number, db: Queryable = pool): Promise<Section | null> {
    const { rows } = await db.query(`SELECT ${SECTION_COLUMNS} ${SECTION_FROM} WHERE s.id = $1`, [id]);
    return rows[0] ? toSection(rows[0]) : null;
  }

  async lockForUpdate(id: number, db: Queryable): Promise<boolean> {
    const { rowCount } = await db.query('SELECT 1 FROM sections WHERE id = $1 FOR UPDATE', [id]);
    return (rowCount ?? 0) > 0;
  }

  async nextClassGroup(termId: number, subjectId: number, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query(
      'SELECT COALESCE(MAX(class_group), 0) + 1 AS next FROM sections WHERE term_id = $1 AND subject_id = $2',
      [termId, subjectId],
    );
    return Number(rows[0]?.next ?? 1);
  }

  async create(row: SectionRow, actorId: number | null, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query(
      `INSERT INTO sections (term_id, subject_id, subject_group_id, class_group, grade_levels, students_count,
         classroom_id, teacher_id, weekly_hours, note, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5::smallint[], $6, $7, $8, $9, $10, $11, $11) RETURNING id`,
      [
        row.termId,
        row.subjectId,
        row.subjectGroupId,
        row.classGroup,
        row.gradeLevels,
        row.studentsCount,
        row.classroomId,
        row.teacherId,
        row.weeklyHours,
        row.note,
        actorId,
      ],
    );
    return requireRow(rows, 'INSERT INTO sections').id as number;
  }

  async update(id: number, row: SectionRow, actorId: number | null, db: Queryable = pool): Promise<void> {
    await db.query(
      `UPDATE sections SET term_id = $1, subject_id = $2, subject_group_id = $3, class_group = $4,
         grade_levels = $5::smallint[], students_count = $6, classroom_id = $7, teacher_id = $8, weekly_hours = $9,
         note = $10, updated_by = $11, updated_at = NOW()
       WHERE id = $12`,
      [
        row.termId,
        row.subjectId,
        row.subjectGroupId,
        row.classGroup,
        row.gradeLevels,
        row.studentsCount,
        row.classroomId,
        row.teacherId,
        row.weeklyHours,
        row.note,
        actorId,
        id,
      ],
    );
  }

  async updateSchedule(
    id: number,
    schedule: SectionSchedule | null,
    classroomId: number | null,
    actorId: number | null,
    db: Queryable = pool,
  ): Promise<void> {
    await db.query(
      `UPDATE sections SET day_of_week = $1, start_time = $2::time, end_time = $3::time,
         classroom_id = COALESCE($4, classroom_id), updated_by = $5, updated_at = NOW()
       WHERE id = $6`,
      [
        schedule?.dayOfWeek ?? null,
        schedule?.startTime ?? null,
        schedule?.endTime ?? null,
        classroomId,
        actorId,
        id,
      ],
    );
  }

  async delete(id: number, db: Queryable = pool): Promise<boolean> {
    const { rowCount } = await db.query('DELETE FROM sections WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  async findConflicts(slot: SlotQuery, db: Queryable = pool): Promise<ScheduleConflict[]> {
    const { rows } = await db.query(
      `SELECT s.id, s.class_group, s.day_of_week, to_char(s.start_time, 'HH24:MI') AS start_time,
         to_char(s.end_time, 'HH24:MI') AS end_time, s.teacher_id, s.classroom_id,
         sub.code_th, sub.code_en, sub.name_th, sub.name_en,
         ${teacherNameTh('tc')} AS teacher_name_th, ${teacherNameEn('tc')} AS teacher_name_en,
         cr.name_th AS classroom_name_th, cr.name_en AS classroom_name_en
       FROM sections s
       JOIN subjects sub ON sub.id = s.subject_id
       JOIN teachers tc ON tc.id = s.teacher_id
       LEFT JOIN classrooms cr ON cr.id = s.classroom_id
       WHERE s.term_id = $1
         AND ($2::int IS NULL OR s.id <> $2)
         AND s.day_of_week = $3
         AND s.start_time < $5::time AND s.end_time > $4::time
         AND (s.teacher_id = $6 OR ($7::int IS NOT NULL AND s.classroom_id = $7))
       ORDER BY s.start_time`,
      [
        slot.termId,
        slot.excludeSectionId,
        slot.dayOfWeek,
        slot.startTime,
        slot.endTime,
        slot.teacherId,
        slot.classroomId,
      ],
    );
    return rows.map((row) => {
      const kinds: ConflictKind[] = [];
      if (row.teacher_id === slot.teacherId) kinds.push('teacher');
      if (slot.classroomId !== null && row.classroom_id === slot.classroomId) kinds.push('classroom');
      return {
        sectionId: row.id as number,
        kinds,
        subjectCodeTh: row.code_th as string,
        subjectCodeEn: row.code_en as string,
        subjectNameTh: row.name_th as string,
        subjectNameEn: row.name_en as string,
        classGroup: row.class_group as number,
        dayOfWeek: row.day_of_week as number,
        startTime: row.start_time as string,
        endTime: row.end_time as string,
        teacherNameTh: row.teacher_name_th as string,
        teacherNameEn: row.teacher_name_en as string,
        classroomNameTh: (row.classroom_name_th as string | null) ?? null,
        classroomNameEn: (row.classroom_name_en as string | null) ?? null,
      };
    });
  }
}
