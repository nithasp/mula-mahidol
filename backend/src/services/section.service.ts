import { dayName } from '../data/calendar';
import { withTransaction } from '../database';
import { EvaluationRepository } from '../repositories/evaluation.repository';
import { SectionRepository } from '../repositories/section.repository';
import { PageQuery, Paged } from '../types/pagination.types';
import { Section, SectionFilter, SectionInput, SectionRow, SectionSort } from '../types/section.types';
import { PublicUser } from '../types/user.types';
import { toCsv } from '../utils/csv';
import { AppError, notFound } from '../utils/errors';
import { pageOf } from '../utils/paging';
import { LookupService } from './lookup.service';
import { requireOfficer } from './permissions';
import { assertSlotFree } from './schedule.service';
import { StorageService } from './storage/storage.service';

export type Lang = 'th' | 'en';

const lockedError = () =>
  new AppError('Grades for this section have been submitted, so it can no longer be changed', 409, 'locked');

interface SectionServiceDeps {
  sections: SectionRepository;
  evaluations: EvaluationRepository;
  lookups: LookupService;
  storage: StorageService;
}

export function createSectionService({ sections, evaluations, lookups, storage }: SectionServiceDeps) {
  async function get(id: number): Promise<Section> {
    const section = await sections.findById(id);
    if (!section) throw notFound('Section');
    return section;
  }

  // References are checked up front so the caller gets a named field instead of a foreign-key error
  async function resolveRow(input: SectionInput): Promise<Omit<SectionRow, 'classGroup'>> {
    const [term, subject, teacher, classroom] = await Promise.all([
      lookups.requireTerm(input.termId),
      lookups.requireSubject(input.subjectId),
      lookups.requireTeacher(input.teacherId),
      lookups.requireClassroom(input.classroomId),
    ]);
    const group = input.subjectGroupId
      ? await lookups.requireSubjectGroup(input.subjectGroupId)
      : subject.subjectGroup;

    if (input.studentsCount > classroom.capacity) {
      throw new AppError(
        `${classroom.nameEn} seats ${classroom.capacity}, fewer than the ${input.studentsCount} students`,
        400,
        'invalid_request',
      );
    }
    return {
      termId: term.id,
      subjectId: subject.id,
      subjectGroupId: group.id,
      gradeLevels: [...new Set(input.gradeLevels)].sort((a, b) => a - b),
      studentsCount: input.studentsCount,
      classroomId: classroom.id,
      teacherId: teacher.id,
      weeklyHours: input.weeklyHours,
      note: input.note?.trim() || null,
    };
  }

  const explicitClassGroup = (input: SectionInput): number => {
    if (!input.classGroup) throw new AppError('classGroup is required', 400, 'invalid_request');
    return input.classGroup;
  };

  return {
    get,

    list(filter: SectionFilter, sort: SectionSort, page: PageQuery): Promise<Paged<Section>> {
      return pageOf(
        page,
        () => sections.list(filter, sort, page),
        () => sections.count(filter),
      );
    },

    listAll: (filter: SectionFilter, sort: SectionSort): Promise<Section[]> => sections.listAll(filter, sort),

    async create(actor: PublicUser, input: SectionInput): Promise<Section> {
      requireOfficer(actor);
      const row = await resolveRow(input);

      const id = await withTransaction(async (tx) => {
        const classGroup = input.autoClassGroup
          ? await sections.nextClassGroup(row.termId, row.subjectId, tx)
          : explicitClassGroup(input);
        const sectionId = await sections.create({ ...row, classGroup }, actor.id, tx);
        await evaluations.create(sectionId, tx);
        await evaluations.enrollStudents(sectionId, row.gradeLevels, row.studentsCount, tx);
        return sectionId;
      });
      return get(id);
    },

    async update(actor: PublicUser, id: number, input: SectionInput): Promise<Section> {
      requireOfficer(actor);
      const row = await resolveRow(input);

      await withTransaction(async (tx) => {
        if (!(await sections.lockForUpdate(id, tx))) throw notFound('Section');
        const existing = (await sections.findById(id, tx)) as Section;
        if (existing.locked) throw lockedError();

        const classGroup = input.autoClassGroup
          ? existing.term.id === row.termId && existing.subject.id === row.subjectId
            ? existing.classGroup
            : await sections.nextClassGroup(row.termId, row.subjectId, tx)
          : explicitClassGroup(input);

        // A planned meeting moves with the section, so the new instructor and room must be free then
        if (existing.schedule) {
          await assertSlotFree(
            sections,
            {
              termId: row.termId,
              excludeSectionId: id,
              teacherId: row.teacherId,
              classroomId: row.classroomId,
              ...existing.schedule,
            },
            tx,
          );
        }
        await sections.update(id, { ...row, classGroup }, actor.id, tx);
      });
      return get(id);
    },

    async remove(actor: PublicUser, id: number): Promise<void> {
      requireOfficer(actor);
      const keys = await withTransaction(async (tx) => {
        if (!(await sections.lockForUpdate(id, tx))) throw notFound('Section');
        const existing = (await sections.findById(id, tx)) as Section;
        if (existing.locked) throw lockedError();
        const attachmentKeys = await evaluations.attachmentKeysOfSection(id, tx);
        await sections.delete(id, tx);
        return attachmentKeys;
      });
      storage.discard(keys);
    },

    async exportCsv(filter: SectionFilter, sort: SectionSort, lang: Lang): Promise<Buffer> {
      const list = await sections.listAll(filter, sort);
      const th = lang === 'th';
      const header = th
        ? [
            'ลำดับ',
            'รหัสวิชา',
            'รายวิชา',
            'หน่วยกิต',
            'กลุ่มเรียน',
            'ชั้นปี',
            'วัน',
            'เวลา',
            'จำนวน(คน)',
            'ห้องเรียน',
            'อาจารย์ผู้สอน',
            'กลุ่มวิชา',
            'ภาคการศึกษา',
            'หมายเหตุ',
          ]
        : [
            'No.',
            'Code',
            'Subject',
            'Credits',
            'Class group',
            'Grade levels',
            'Day',
            'Time',
            'Students',
            'Classroom',
            'Instructor',
            'Subject group',
            'Term',
            'Note',
          ];

      const rows = list.map((section, index) => [
        index + 1,
        th ? section.subject.codeTh : section.subject.codeEn,
        th ? section.subject.nameTh : section.subject.nameEn,
        `${section.subject.credits} (${section.subject.creditPattern})`,
        section.classGroup,
        section.gradeLevels.map((level) => (th ? `ชั้นปีที่ ${level}` : `Year ${level}`)).join(', '),
        section.schedule
          ? th
            ? dayName(section.schedule.dayOfWeek)?.nameTh
            : dayName(section.schedule.dayOfWeek)?.nameEn
          : '',
        section.schedule ? `${section.schedule.startTime}-${section.schedule.endTime}` : '',
        section.studentsCount,
        section.classroom ? (th ? section.classroom.nameTh : section.classroom.nameEn) : '',
        th ? section.teacher.nameTh : section.teacher.nameEn,
        th ? section.subjectGroup.nameTh : section.subjectGroup.nameEn,
        th ? section.term.nameTh : section.term.nameEn,
        section.note ?? '',
      ]);
      return toCsv(header, rows);
    },
  };
}

export type SectionService = ReturnType<typeof createSectionService>;
