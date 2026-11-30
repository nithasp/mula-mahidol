import { config } from '../config';
import { withTransaction } from '../database';
import { EvaluationRepository, StudentScoreRow } from '../repositories/evaluation.repository';
import { SectionRepository } from '../repositories/section.repository';
import { Queryable } from '../types/database.types';
import {
  EvaluationAttachment,
  EvaluationDetail,
  EvaluationFilter,
  EvaluationListItem,
  EvaluationRecord,
  EvaluationStatus,
  EvaluationStudent,
  EvaluationSummary,
  GradedScoreRow,
  HistoryAction,
  ScoreSave,
  StoredAttachment,
  Weights,
} from '../types/evaluation.types';
import { PageQuery, Paged } from '../types/pagination.types';
import { Section } from '../types/section.types';
import { UploadedFile } from '../types/storage.types';
import { PublicUser } from '../types/user.types';
import { toCsv } from '../utils/csv';
import { AppError, forbidden, notFound } from '../utils/errors';
import { pageOf } from '../utils/paging';
import { gradeOf, isComplete, statsOf, totalOf, validateScores, validateWeights } from './grading';
import { canGrade, gradingScopeOf, isOfficer } from './permissions';
import { attachmentKey, safeFileName } from './storage/keys';
import { sniffDocument } from './storage/sniff';
import { StorageService } from './storage/storage.service';
import { displayName } from './token.service';
import { Lang } from './section.service';

export const EVALUATIONS_PATH = '/api/v1/evaluations';

const EDITABLE: EvaluationStatus[] = ['not_started', 'draft', 'returned'];

const isEditable = (status: EvaluationStatus): boolean => EDITABLE.includes(status);

const sameWeights = (a: Weights, b: Weights): boolean =>
  a.attendance === b.attendance &&
  a.assignment === b.assignment &&
  a.midterm === b.midterm &&
  a.final === b.final;

function toStudent(row: StudentScoreRow): EvaluationStudent {
  const total = totalOf(row);
  return { ...row, total, grade: total === null ? null : gradeOf(total) };
}

const toPublicAttachment = (attachment: StoredAttachment): EvaluationAttachment => ({
  id: attachment.id,
  fileName: attachment.fileName,
  contentType: attachment.contentType,
  size: attachment.size,
  uploadedByName: attachment.uploadedByName,
  createdAt: attachment.createdAt,
  downloadUrl: `${config.publicBaseUrl}${EVALUATIONS_PATH}/${attachment.evaluationId}/attachments/${attachment.id}`,
});

interface EvaluationServiceDeps {
  evaluations: EvaluationRepository;
  sections: SectionRepository;
  storage: StorageService;
}

export function createEvaluationService({ evaluations, sections, storage }: EvaluationServiceDeps) {
  // A sheet the caller may not see is reported as missing, so its existence is not disclosed
  async function load(
    actor: PublicUser,
    id: number,
    db?: Queryable,
  ): Promise<{ record: EvaluationRecord; section: Section }> {
    const record = db ? await evaluations.lockRecord(id, db) : await evaluations.findRecord(id);
    if (!record) throw notFound('Evaluation');
    const section = await sections.findById(record.sectionId, db);
    if (!section || !canGrade(actor, section)) throw notFound('Evaluation');
    return { record, section };
  }

  function assertEditable(record: EvaluationRecord): void {
    if (!isEditable(record.status)) {
      throw new AppError('These grades have been submitted and can no longer be edited', 409, 'locked');
    }
  }

  const addHistory = (
    actor: PublicUser,
    evaluationId: number,
    action: HistoryAction,
    db: Queryable,
    comment: string | null = null,
  ) =>
    evaluations.addHistory(
      { evaluationId, action, actorId: actor.id, actorName: displayName(actor), comment },
      db,
    );

  async function detail(actor: PublicUser, id: number): Promise<EvaluationDetail> {
    const { record, section } = await load(actor, id);
    const [rows, history, attachments] = await Promise.all([
      evaluations.students(section.id),
      evaluations.history(id),
      evaluations.attachments(id),
    ]);
    const students = rows.map(toStudent);
    const editable = isEditable(record.status);
    return {
      ...record,
      section,
      students,
      stats: statsOf(students),
      history,
      attachments: attachments.map(toPublicAttachment),
      permissions: {
        canEdit: editable,
        canSubmit: editable && students.length > 0 && students.every(isComplete),
        canReview: isOfficer(actor) && record.status === 'submitted',
      },
    };
  }

  return {
    detail,

    list(actor: PublicUser, filter: EvaluationFilter, page: PageQuery): Promise<Paged<EvaluationListItem>> {
      const scope = gradingScopeOf(actor);
      return pageOf(
        page,
        () => evaluations.list(filter, scope, page),
        () => evaluations.count(filter, scope),
      );
    },

    summary(actor: PublicUser, filter: EvaluationFilter): Promise<EvaluationSummary> {
      return evaluations.summary(filter, gradingScopeOf(actor));
    },

    async saveScores(actor: PublicUser, id: number, input: ScoreSave): Promise<EvaluationDetail> {
      await withTransaction(async (tx) => {
        const { record, section } = await load(actor, id, tx);
        assertEditable(record);

        const weights = input.weights ?? record.weights;
        validateWeights(weights);

        // The whole sheet is re-checked against the weights, since a changed weight can push a score
        // saved earlier over its new maximum
        const current = await evaluations.students(section.id, tx);
        const incoming = new Map(input.scores.map((row) => [row.enrollmentId, row]));
        const unknown = input.scores.find(
          (row) => !current.some((student) => student.enrollmentId === row.enrollmentId),
        );
        if (unknown) {
          throw new AppError(
            `Enrollment ${unknown.enrollmentId} is not part of this section`,
            400,
            'invalid_request',
          );
        }

        const sheet: GradedScoreRow[] = current.map((student) => {
          const scores = incoming.get(student.enrollmentId) ?? student;
          const row = {
            enrollmentId: student.enrollmentId,
            attendance: scores.attendance,
            assignment: scores.assignment,
            midterm: scores.midterm,
            final: scores.final,
          };
          validateScores(row, weights, student.studentCode);
          const total = totalOf(row);
          return { ...row, grade: total === null ? null : gradeOf(total) };
        });

        if (!sameWeights(weights, record.weights)) await evaluations.updateWeights(id, weights, tx);
        await evaluations.saveScores(section.id, sheet, tx);
        await evaluations.setStatus(id, 'draft', {}, tx);
        await addHistory(actor, id, 'saved', tx);
      });
      return detail(actor, id);
    },

    async submit(actor: PublicUser, id: number): Promise<EvaluationDetail> {
      await withTransaction(async (tx) => {
        const { record, section } = await load(actor, id, tx);
        assertEditable(record);
        const students = await evaluations.students(section.id, tx);
        if (!students.length) throw new AppError('There are no students to grade', 409, 'incomplete_scores');
        const missing = students.filter((student) => !isComplete(student)).length;
        if (missing) {
          throw new AppError(`${missing} students still have missing scores`, 409, 'incomplete_scores', {
            missing,
          });
        }
        await evaluations.setStatus(id, 'submitted', { actorId: actor.id, stage: 'submit' }, tx);
        await addHistory(actor, id, 'submitted', tx);
      });
      return detail(actor, id);
    },

    async review(
      actor: PublicUser,
      id: number,
      decision: 'approved' | 'returned',
      comment: string | null,
    ): Promise<EvaluationDetail> {
      if (!isOfficer(actor)) throw forbidden('Only academic officers can review grades');
      if (decision === 'returned' && !comment?.trim()) {
        throw new AppError('A comment is required when returning grades', 400, 'invalid_request');
      }
      await withTransaction(async (tx) => {
        const { record } = await load(actor, id, tx);
        if (record.status !== 'submitted') {
          throw new AppError('Only submitted grades can be reviewed', 409, 'conflict');
        }
        const note = comment?.trim() || null;
        await evaluations.setStatus(
          id,
          decision,
          { actorId: actor.id, reviewComment: note, stage: 'review' },
          tx,
        );
        await addHistory(actor, id, decision, tx, note);
      });
      return detail(actor, id);
    },

    async addAttachment(actor: PublicUser, id: number, file: UploadedFile): Promise<EvaluationAttachment> {
      const { record } = await load(actor, id);
      assertEditable(record);
      if (file.size > config.upload.maxFileSizeBytes) {
        throw new AppError('The file is too large', 413, 'payload_too_large', {
          maxBytes: config.upload.maxFileSizeBytes,
        });
      }
      const type = sniffDocument(file.buffer, file.originalName);
      if (!type) {
        throw new AppError('Attach a PDF, Word, Excel, PNG or JPEG file', 415, 'unsupported_file');
      }

      const stem = safeFileName(file.originalName).replace(/\.[^.]*$/, '') || 'attachment';
      const fileName = `${stem}.${type.extension}`;
      const key = attachmentKey(id, fileName);
      await storage.put(key, file.buffer, type.contentType);

      try {
        const saved = await withTransaction(async (tx) => {
          const locked = await evaluations.lockRecord(id, tx);
          if (!locked) throw notFound('Evaluation');
          assertEditable(locked);
          if ((await evaluations.countAttachments(id, tx)) >= config.upload.maxAttachmentsPerEvaluation) {
            throw new AppError(
              `An evaluation can hold at most ${config.upload.maxAttachmentsPerEvaluation} files`,
              409,
              'conflict',
            );
          }
          const attachment = await evaluations.addAttachment(
            {
              evaluationId: id,
              storageKey: key,
              fileName,
              contentType: type.contentType,
              size: file.buffer.length,
              uploadedBy: actor.id,
              uploadedByName: displayName(actor),
            },
            tx,
          );
          await addHistory(actor, id, 'file_added', tx, fileName);
          await evaluations.touch(id, tx);
          return attachment;
        });
        return toPublicAttachment(saved);
      } catch (err) {
        storage.discard([key]);
        throw err;
      }
    },

    async removeAttachment(actor: PublicUser, id: number, attachmentId: number): Promise<void> {
      const removed = await withTransaction(async (tx) => {
        const { record } = await load(actor, id, tx);
        assertEditable(record);
        const attachment = await evaluations.deleteAttachment(id, attachmentId, tx);
        if (!attachment) throw notFound('File');
        await addHistory(actor, id, 'file_removed', tx, attachment.fileName);
        await evaluations.touch(id, tx);
        return attachment;
      });
      storage.discard([removed.storageKey]);
    },

    async attachmentFile(
      actor: PublicUser,
      id: number,
      attachmentId: number,
    ): Promise<{ body: Buffer; contentType: string; fileName: string }> {
      await load(actor, id);
      const attachment = await evaluations.findAttachment(id, attachmentId);
      const object = attachment ? await storage.get(attachment.storageKey) : null;
      if (!attachment || !object) throw notFound('File');
      return { body: object.body, contentType: attachment.contentType, fileName: attachment.fileName };
    },

    async exportCsv(actor: PublicUser, id: number, lang: Lang): Promise<{ body: Buffer; fileName: string }> {
      const sheet = await detail(actor, id);
      const th = lang === 'th';
      const { weights } = sheet;
      const header = th
        ? [
            'ลำดับ',
            'รหัสนักศึกษา',
            'ชื่อ-นามสกุล',
            'ชั้นปี',
            `เข้าเรียน (${weights.attendance})`,
            `งาน (${weights.assignment})`,
            `กลางภาค (${weights.midterm})`,
            `ปลายภาค (${weights.final})`,
            'รวม (100)',
            'เกรด',
          ]
        : [
            'No.',
            'Student ID',
            'Name',
            'Year',
            `Attendance (${weights.attendance})`,
            `Assignments (${weights.assignment})`,
            `Midterm (${weights.midterm})`,
            `Final (${weights.final})`,
            'Total (100)',
            'Grade',
          ];
      const rows = sheet.students.map((student, index) => [
        index + 1,
        student.studentCode,
        th ? `${student.titleTh}${student.nameTh}` : `${student.titleEn} ${student.nameEn}`,
        student.gradeLevel,
        student.attendance,
        student.assignment,
        student.midterm,
        student.final,
        student.total,
        student.grade,
      ]);
      const { subject, classGroup, term } = sheet.section;
      return {
        body: toCsv(header, rows),
        fileName: `grades-${subject.codeEn}-g${classGroup}-${term.academicYear}-${term.semester}.csv`,
      };
    },
  };
}

export type EvaluationService = ReturnType<typeof createEvaluationService>;
