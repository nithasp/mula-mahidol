import pool from '../database';
import { Queryable } from '../types/database.types';
import { Classroom, NamedItem, Subject, SubjectGroup, Teacher, Term } from '../types/lookup.types';
import {
  SUBJECT_JOINS,
  SUBJECT_JSON,
  classroomJson,
  groupJson,
  namedJson,
  teacherJson,
  termJson,
  withTermNames,
} from './fragments';

type TermRow = Omit<Term, 'nameTh' | 'nameEn'>;

export class LookupRepository {
  async terms(db: Queryable = pool): Promise<Term[]> {
    const { rows } = await db.query(
      `SELECT ${termJson('t')} AS term FROM terms t ORDER BY t.academic_year DESC, t.semester DESC`,
    );
    return rows.map((row) => withTermNames(row.term as TermRow));
  }

  async findTerm(id: number, db: Queryable = pool): Promise<Term | null> {
    const { rows } = await db.query(`SELECT ${termJson('t')} AS term FROM terms t WHERE t.id = $1`, [id]);
    return rows[0] ? withTermNames(rows[0].term as TermRow) : null;
  }

  async findTermBy(academicYear: number, semester: number, db: Queryable = pool): Promise<Term | null> {
    const { rows } = await db.query(
      `SELECT ${termJson('t')} AS term FROM terms t WHERE t.academic_year = $1 AND t.semester = $2`,
      [academicYear, semester],
    );
    return rows[0] ? withTermNames(rows[0].term as TermRow) : null;
  }

  async currentTerm(db: Queryable = pool): Promise<Term | null> {
    const { rows } = await db.query(`SELECT ${termJson('t')} AS term FROM terms t WHERE t.is_current`);
    return rows[0] ? withTermNames(rows[0].term as TermRow) : null;
  }

  async curricula(db: Queryable = pool): Promise<NamedItem[]> {
    const { rows } = await db.query(`SELECT ${namedJson('c')} AS item FROM curricula c ORDER BY c.id`);
    return rows.map((row) => row.item as NamedItem);
  }

  async branches(db: Queryable = pool): Promise<NamedItem[]> {
    const { rows } = await db.query(`SELECT ${namedJson('b')} AS item FROM branches b ORDER BY b.id`);
    return rows.map((row) => row.item as NamedItem);
  }

  async subjectGroups(db: Queryable = pool): Promise<SubjectGroup[]> {
    const { rows } = await db.query(`SELECT ${groupJson('g')} AS item FROM subject_groups g ORDER BY g.id`);
    return rows.map((row) => row.item as SubjectGroup);
  }

  async findSubjectGroup(id: number, db: Queryable = pool): Promise<SubjectGroup | null> {
    const { rows } = await db.query(
      `SELECT ${groupJson('g')} AS item FROM subject_groups g WHERE g.id = $1`,
      [id],
    );
    return (rows[0]?.item as SubjectGroup | undefined) ?? null;
  }

  async teachers(db: Queryable = pool): Promise<Teacher[]> {
    const { rows } = await db.query(
      `SELECT ${teacherJson('tc')} AS item FROM teachers tc ORDER BY tc.first_name_en, tc.last_name_en`,
    );
    return rows.map((row) => row.item as Teacher);
  }

  async findTeacher(id: number, db: Queryable = pool): Promise<Teacher | null> {
    const { rows } = await db.query(`SELECT ${teacherJson('tc')} AS item FROM teachers tc WHERE tc.id = $1`, [
      id,
    ]);
    return (rows[0]?.item as Teacher | undefined) ?? null;
  }

  async createTeacher(
    teacher: { code: string; firstName: string; lastName: string },
    db: Queryable = pool,
  ): Promise<Teacher> {
    const { rows } = await db.query(
      `WITH created AS (
         INSERT INTO teachers (code, title_th, title_en, first_name_th, last_name_th, first_name_en, last_name_en)
         VALUES ($1, 'อ.', 'Aj.', $2, $3, $2, $3) RETURNING *
       )
       SELECT ${teacherJson('tc')} AS item FROM created tc`,
      [teacher.code, teacher.firstName, teacher.lastName],
    );
    return rows[0]?.item as Teacher;
  }

  async classrooms(db: Queryable = pool): Promise<Classroom[]> {
    const { rows } = await db.query(
      `SELECT ${classroomJson('cr')} AS item FROM classrooms cr ORDER BY cr.code`,
    );
    return rows.map((row) => row.item as Classroom);
  }

  async findClassroom(id: number, db: Queryable = pool): Promise<Classroom | null> {
    const { rows } = await db.query(
      `SELECT ${classroomJson('cr')} AS item FROM classrooms cr WHERE cr.id = $1`,
      [id],
    );
    return (rows[0]?.item as Classroom | undefined) ?? null;
  }

  async subjects(db: Queryable = pool): Promise<Subject[]> {
    const { rows } = await db.query(
      `SELECT ${SUBJECT_JSON} AS item FROM subjects sub ${SUBJECT_JOINS} ORDER BY sub.code_en`,
    );
    return rows.map((row) => row.item as Subject);
  }

  async findSubject(id: number, db: Queryable = pool): Promise<Subject | null> {
    const { rows } = await db.query(
      `SELECT ${SUBJECT_JSON} AS item FROM subjects sub ${SUBJECT_JOINS} WHERE sub.id = $1`,
      [id],
    );
    return (rows[0]?.item as Subject | undefined) ?? null;
  }
}
