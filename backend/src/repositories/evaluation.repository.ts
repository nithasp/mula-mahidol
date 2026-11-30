import pool from '../database';
import { Queryable } from '../types/database.types';
import {
  EVALUATION_STATUSES,
  EvaluationFilter,
  EvaluationListItem,
  EvaluationRecord,
  EvaluationStatus,
  EvaluationSummary,
  GradedScoreRow,
  Grade,
  HistoryAction,
  HistoryEntry,
  StoredAttachment,
  Weights,
} from '../types/evaluation.types';
import { PageQuery } from '../types/pagination.types';
import { offsetOf } from '../utils/paging';
import { requireRow } from '../utils/rows';
import { SECTION_COLUMNS, SECTION_FROM } from './fragments';
import { WhereClause, sectionWhere, toSection, whereSql } from './section.repository';

export interface StudentScoreRow {
  enrollmentId: number;
  studentId: number;
  studentCode: string;
  titleTh: string;
  titleEn: string;
  nameTh: string;
  nameEn: string;
  gradeLevel: number;
  attendance: number | null;
  assignment: number | null;
  midterm: number | null;
  final: number | null;
  grade: Grade | null;
}

const RECORD_COLUMNS = `ev.id, ev.section_id, ev.status, ev.attendance_weight, ev.assignment_weight,
  ev.midterm_weight, ev.final_weight, ev.review_comment, ev.submitted_at, ev.reviewed_at, ev.updated_at,
  btrim(su.first_name || ' ' || su.last_name) AS submitted_by_name,
  btrim(ru.first_name || ' ' || ru.last_name) AS reviewed_by_name`;

const RECORD_FROM = `FROM evaluations ev
  LEFT JOIN users su ON su.id = ev.submitted_by
  LEFT JOIN users ru ON ru.id = ev.reviewed_by`;

function evaluationWhere(filter: EvaluationFilter, scopeTeacherId: number | null): WhereClause {
  const where = sectionWhere({
    termId: filter.termId,
    academicYear: filter.academicYear,
    semester: filter.semester,
    teacherId: filter.teacherId,
    search: filter.search,
  });
  where.clauses.push('ev.id IS NOT NULL');
  if (scopeTeacherId !== null) where.clauses.push(`s.teacher_id = $${where.values.push(scopeTeacherId)}`);
  return where;
}

function toRecord(row: Record<string, unknown>): EvaluationRecord {
  return {
    id: row.id as number,
    sectionId: row.section_id as number,
    status: row.status as EvaluationStatus,
    weights: {
      attendance: row.attendance_weight as number,
      assignment: row.assignment_weight as number,
      midterm: row.midterm_weight as number,
      final: row.final_weight as number,
    },
    reviewComment: (row.review_comment as string | null) ?? null,
    submittedAt: (row.submitted_at as Date | null) ?? null,
    reviewedAt: (row.reviewed_at as Date | null) ?? null,
    submittedByName: (row.submitted_by_name as string | null) || null,
    reviewedByName: (row.reviewed_by_name as string | null) || null,
    updatedAt: row.updated_at as Date,
  };
}

function toAttachment(row: Record<string, unknown>): StoredAttachment {
  return {
    id: row.id as number,
    evaluationId: row.evaluation_id as number,
    storageKey: row.storage_key as string,
    fileName: row.file_name as string,
    contentType: row.content_type as string,
    size: row.size_bytes as number,
    uploadedByName: row.uploaded_by_name as string,
    createdAt: row.created_at as Date,
  };
}

export class EvaluationRepository {
  async create(sectionId: number, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query('INSERT INTO evaluations (section_id) VALUES ($1) RETURNING id', [
      sectionId,
    ]);
    return requireRow(rows, 'INSERT INTO evaluations').id as number;
  }

  async findRecord(id: number, db: Queryable = pool): Promise<EvaluationRecord | null> {
    const { rows } = await db.query(`SELECT ${RECORD_COLUMNS} ${RECORD_FROM} WHERE ev.id = $1`, [id]);
    return rows[0] ? toRecord(rows[0]) : null;
  }

  async lockRecord(id: number, db: Queryable): Promise<EvaluationRecord | null> {
    await db.query('SELECT 1 FROM evaluations WHERE id = $1 FOR UPDATE', [id]);
    return this.findRecord(id, db);
  }

  async list(
    filter: EvaluationFilter,
    scopeTeacherId: number | null,
    page: PageQuery,
    db: Queryable = pool,
  ): Promise<EvaluationListItem[]> {
    const where = evaluationWhere(filter, scopeTeacherId);
    if (filter.status) where.clauses.push(`ev.status = $${where.values.push(filter.status)}`);
    const limit = `$${where.values.push(page.limit)}`;
    const offset = `$${where.values.push(offsetOf(page))}`;
    const { rows } = await db.query(
      `SELECT ${SECTION_COLUMNS}, ev.updated_at AS evaluation_updated_at,
         (SELECT COUNT(*) FROM enrollments en WHERE en.section_id = s.id AND en.grade IS NOT NULL) AS graded_count
       ${SECTION_FROM} ${whereSql(where)}
       ORDER BY t.academic_year DESC, t.semester DESC, sub.code_en, s.class_group
       LIMIT ${limit} OFFSET ${offset}`,
      where.values,
    );
    return rows.map((row) => {
      const section = toSection(row);
      return {
        id: section.evaluationId as number,
        status: section.evaluationStatus,
        section,
        enrolled: section.enrolledCount,
        graded: Number(row.graded_count ?? 0),
        updatedAt: row.evaluation_updated_at as Date,
      };
    });
  }

  async count(
    filter: EvaluationFilter,
    scopeTeacherId: number | null,
    db: Queryable = pool,
  ): Promise<number> {
    const where = evaluationWhere(filter, scopeTeacherId);
    if (filter.status) where.clauses.push(`ev.status = $${where.values.push(filter.status)}`);
    const { rows } = await db.query(
      `SELECT COUNT(*) AS total ${SECTION_FROM} ${whereSql(where)}`,
      where.values,
    );
    return Number(rows[0]?.total ?? 0);
  }

  async summary(
    filter: EvaluationFilter,
    scopeTeacherId: number | null,
    db: Queryable = pool,
  ): Promise<EvaluationSummary> {
    const where = evaluationWhere(filter, scopeTeacherId);
    const { rows } = await db.query(
      `SELECT ev.status, COUNT(*) AS total ${SECTION_FROM} ${whereSql(where)} GROUP BY ev.status`,
      where.values,
    );
    const summary = Object.fromEntries(EVALUATION_STATUSES.map((status) => [status, 0])) as EvaluationSummary;
    summary.total = 0;
    for (const row of rows) {
      summary[row.status as EvaluationStatus] = Number(row.total);
      summary.total += Number(row.total);
    }
    return summary;
  }

  async students(sectionId: number, db: Queryable = pool): Promise<StudentScoreRow[]> {
    const { rows } = await db.query(
      `SELECT en.id AS enrollment_id, st.id AS student_id, st.student_code, st.title_th, st.title_en,
         st.first_name_th || ' ' || st.last_name_th AS name_th, st.first_name_en || ' ' || st.last_name_en AS name_en,
         st.grade_level, en.attendance_score, en.assignment_score, en.midterm_score, en.final_score, en.grade
       FROM enrollments en JOIN students st ON st.id = en.student_id
       WHERE en.section_id = $1
       ORDER BY st.student_code`,
      [sectionId],
    );
    return rows.map((row) => ({
      enrollmentId: row.enrollment_id as number,
      studentId: row.student_id as number,
      studentCode: row.student_code as string,
      titleTh: row.title_th as string,
      titleEn: row.title_en as string,
      nameTh: row.name_th as string,
      nameEn: row.name_en as string,
      gradeLevel: row.grade_level as number,
      attendance: (row.attendance_score as number | null) ?? null,
      assignment: (row.assignment_score as number | null) ?? null,
      midterm: (row.midterm_score as number | null) ?? null,
      final: (row.final_score as number | null) ?? null,
      grade: (row.grade as Grade | null) ?? null,
    }));
  }

  async updateWeights(id: number, weights: Weights, db: Queryable = pool): Promise<void> {
    await db.query(
      `UPDATE evaluations SET attendance_weight = $1, assignment_weight = $2, midterm_weight = $3,
         final_weight = $4, updated_at = NOW() WHERE id = $5`,
      [weights.attendance, weights.assignment, weights.midterm, weights.final, id],
    );
  }

  // One statement for the whole sheet; the section id in the WHERE keeps a row id from another
  // section from being written through this one
  async saveScores(sectionId: number, scores: GradedScoreRow[], db: Queryable = pool): Promise<number> {
    if (!scores.length) return 0;
    const { rowCount } = await db.query(
      `UPDATE enrollments AS en
       SET attendance_score = u.attendance, assignment_score = u.assignment, midterm_score = u.midterm,
           final_score = u.final, grade = u.grade, updated_at = NOW()
       FROM unnest($1::int[], $2::numeric[], $3::numeric[], $4::numeric[], $5::numeric[], $6::varchar[])
         AS u(id, attendance, assignment, midterm, final, grade)
       WHERE en.id = u.id AND en.section_id = $7`,
      [
        scores.map((row) => row.enrollmentId),
        scores.map((row) => row.attendance),
        scores.map((row) => row.assignment),
        scores.map((row) => row.midterm),
        scores.map((row) => row.final),
        scores.map((row) => row.grade),
        sectionId,
      ],
    );
    return rowCount ?? 0;
  }

  async regrade(
    sectionId: number,
    grades: Array<{ enrollmentId: number; grade: Grade | null }>,
    db: Queryable,
  ): Promise<void> {
    if (!grades.length) return;
    await db.query(
      `UPDATE enrollments AS en SET grade = u.grade
       FROM unnest($1::int[], $2::varchar[]) AS u(id, grade)
       WHERE en.id = u.id AND en.section_id = $3`,
      [grades.map((row) => row.enrollmentId), grades.map((row) => row.grade), sectionId],
    );
  }

  async setStatus(
    id: number,
    status: EvaluationStatus,
    changes: { actorId?: number | null; reviewComment?: string | null; stage?: 'submit' | 'review' },
    db: Queryable = pool,
  ): Promise<void> {
    const submitting = changes.stage === 'submit';
    const reviewing = changes.stage === 'review';
    await db.query(
      `UPDATE evaluations SET status = $1, updated_at = NOW(),
         submitted_at = CASE WHEN $2 THEN NOW() ELSE submitted_at END,
         submitted_by = CASE WHEN $2 THEN $4 ELSE submitted_by END,
         reviewed_at = CASE WHEN $3 THEN NOW() ELSE reviewed_at END,
         reviewed_by = CASE WHEN $3 THEN $4 ELSE reviewed_by END,
         review_comment = CASE WHEN $3 THEN $5 ELSE review_comment END
       WHERE id = $6`,
      [status, submitting, reviewing, changes.actorId ?? null, changes.reviewComment ?? null, id],
    );
  }

  async touch(id: number, db: Queryable = pool): Promise<void> {
    await db.query('UPDATE evaluations SET updated_at = NOW() WHERE id = $1', [id]);
  }

  async history(id: number, db: Queryable = pool): Promise<HistoryEntry[]> {
    const { rows } = await db.query(
      `SELECT id, action, actor_name, comment, created_at FROM evaluation_history
       WHERE evaluation_id = $1 ORDER BY created_at DESC, id DESC LIMIT 50`,
      [id],
    );
    return rows.map((row) => ({
      id: Number(row.id),
      action: row.action as HistoryAction,
      actorName: row.actor_name as string,
      comment: (row.comment as string | null) ?? null,
      createdAt: row.created_at as Date,
    }));
  }

  async addHistory(
    entry: {
      evaluationId: number;
      action: HistoryAction;
      actorId: number | null;
      actorName: string;
      comment?: string | null;
    },
    db: Queryable = pool,
  ): Promise<void> {
    await db.query(
      `INSERT INTO evaluation_history (evaluation_id, action, actor_id, actor_name, comment)
       VALUES ($1, $2, $3, $4, $5)`,
      [entry.evaluationId, entry.action, entry.actorId, entry.actorName.slice(0, 200), entry.comment ?? null],
    );
  }

  async attachments(evaluationId: number, db: Queryable = pool): Promise<StoredAttachment[]> {
    const { rows } = await db.query(
      'SELECT * FROM evaluation_attachments WHERE evaluation_id = $1 ORDER BY created_at, id',
      [evaluationId],
    );
    return rows.map(toAttachment);
  }

  async findAttachment(
    evaluationId: number,
    id: number,
    db: Queryable = pool,
  ): Promise<StoredAttachment | null> {
    const { rows } = await db.query(
      'SELECT * FROM evaluation_attachments WHERE evaluation_id = $1 AND id = $2',
      [evaluationId, id],
    );
    return rows[0] ? toAttachment(rows[0]) : null;
  }

  async countAttachments(evaluationId: number, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query(
      'SELECT COUNT(*) AS total FROM evaluation_attachments WHERE evaluation_id = $1',
      [evaluationId],
    );
    return Number(rows[0]?.total ?? 0);
  }

  async addAttachment(
    attachment: Omit<StoredAttachment, 'id' | 'createdAt'> & { uploadedBy: number | null },
    db: Queryable = pool,
  ): Promise<StoredAttachment> {
    const { rows } = await db.query(
      `INSERT INTO evaluation_attachments
         (evaluation_id, storage_key, file_name, content_type, size_bytes, uploaded_by, uploaded_by_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        attachment.evaluationId,
        attachment.storageKey,
        attachment.fileName,
        attachment.contentType,
        attachment.size,
        attachment.uploadedBy,
        attachment.uploadedByName.slice(0, 200),
      ],
    );
    return toAttachment(requireRow(rows, 'INSERT INTO evaluation_attachments'));
  }

  async deleteAttachment(
    evaluationId: number,
    id: number,
    db: Queryable = pool,
  ): Promise<StoredAttachment | null> {
    const { rows } = await db.query(
      'DELETE FROM evaluation_attachments WHERE evaluation_id = $1 AND id = $2 RETURNING *',
      [evaluationId, id],
    );
    return rows[0] ? toAttachment(rows[0]) : null;
  }

  async attachmentKeysOfSection(sectionId: number, db: Queryable = pool): Promise<string[]> {
    const { rows } = await db.query(
      `SELECT a.storage_key FROM evaluation_attachments a JOIN evaluations ev ON ev.id = a.evaluation_id
       WHERE ev.section_id = $1`,
      [sectionId],
    );
    return rows.map((row) => row.storage_key as string);
  }

  // Stands in for the university's registration system: a new section is filled with students of
  // its grade levels, up to its seat count, in a stable pseudo-random order
  async enrollStudents(
    sectionId: number,
    gradeLevels: number[],
    seats: number,
    db: Queryable = pool,
  ): Promise<number> {
    const { rowCount } = await db.query(
      `INSERT INTO enrollments (section_id, student_id)
       SELECT $1::int, st.id FROM students st
       WHERE st.grade_level = ANY($2::smallint[])
       ORDER BY md5(st.id::text || ':' || $1::int::text)
       LIMIT $3
       ON CONFLICT DO NOTHING`,
      [sectionId, gradeLevels, seats],
    );
    return rowCount ?? 0;
  }
}
