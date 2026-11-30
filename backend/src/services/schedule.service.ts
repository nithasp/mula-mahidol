import { dayName } from '../data/calendar';
import { withTransaction } from '../database';
import { SectionRepository } from '../repositories/section.repository';
import { Queryable } from '../types/database.types';
import { Timetable, TimetableFilter } from '../types/schedule.types';
import { ScheduleConflict, ScheduleInput, Section, SectionFilter, SlotQuery } from '../types/section.types';
import { PublicUser } from '../types/user.types';
import { AppError, notFound } from '../utils/errors';
import { round } from '../utils/text';
import {
  SLOT_MINUTES,
  TIMETABLE_END,
  TIMETABLE_START,
  durationHours,
  isClockTime,
  toMinutes,
} from '../utils/time';
import { LookupService } from './lookup.service';
import { requireOfficer } from './permissions';

const WEEK_TEACHING_HOURS = 60;

const invalid = (message: string) => new AppError(message, 400, 'invalid_request');

export function validateSlot(input: ScheduleInput): void {
  if (!Number.isInteger(input.dayOfWeek) || input.dayOfWeek < 1 || input.dayOfWeek > 7) {
    throw invalid('dayOfWeek must be a whole number from 1 (Monday) to 7 (Sunday)');
  }
  if (!isClockTime(input.startTime) || !isClockTime(input.endTime)) {
    throw invalid('startTime and endTime must be in HH:MM form');
  }
  const start = toMinutes(input.startTime);
  const end = toMinutes(input.endTime);
  if (start % SLOT_MINUTES !== 0 || end % SLOT_MINUTES !== 0) {
    throw invalid('Times must fall on the hour or the half hour');
  }
  if (start < toMinutes(TIMETABLE_START) || end > toMinutes(TIMETABLE_END)) {
    throw invalid(`Classes must take place between ${TIMETABLE_START} and ${TIMETABLE_END}`);
  }
  if (end <= start) throw invalid('endTime must be after startTime');
}

function conflictMessage(conflict: ScheduleConflict): string {
  const what = conflict.kinds.includes('teacher')
    ? `the instructor ${conflict.teacherNameEn}`
    : `room ${conflict.classroomNameEn}`;
  return `${conflict.subjectCodeEn} group ${conflict.classGroup} already uses ${what} on ${dayName(conflict.dayOfWeek)?.nameEn} ${conflict.startTime}-${conflict.endTime}`;
}

// Checked first so the caller learns which classes collide; the exclusion constraints on the table
// still refuse the write if two requests race past this check
export async function assertSlotFree(
  sections: SectionRepository,
  slot: SlotQuery,
  db?: Queryable,
): Promise<void> {
  const conflicts = await sections.findConflicts(slot, db);
  const first = conflicts[0];
  if (first) throw new AppError(conflictMessage(first), 409, 'schedule_conflict', { conflicts });
}

interface ScheduleServiceDeps {
  sections: SectionRepository;
  lookups: LookupService;
}

export function createScheduleService({ sections, lookups }: ScheduleServiceDeps) {
  async function lockedSection(id: number, db: Queryable): Promise<Section> {
    if (!(await sections.lockForUpdate(id, db))) throw notFound('Section');
    const section = await sections.findById(id, db);
    if (!section) throw notFound('Section');
    if (section.locked) {
      throw new AppError(
        'Grades for this section have been submitted, so its timetable is locked',
        409,
        'locked',
      );
    }
    return section;
  }

  return {
    async timetable(filter: TimetableFilter): Promise<Timetable> {
      const term = await lookups.resolveTerm(filter);
      const sectionFilter: SectionFilter = { termId: term.id, branchId: filter.branchId };
      if (filter.view === 'teacher') sectionFilter.teacherId = filter.teacherId;
      if (filter.view === 'classroom') sectionFilter.classroomId = filter.classroomId;
      if (filter.view === 'grade_level') sectionFilter.gradeLevel = filter.gradeLevel;

      const [list, teacher, classroom] = await Promise.all([
        sections.listAll(sectionFilter, 'schedule'),
        filter.view === 'teacher' && filter.teacherId ? lookups.findTeacher(filter.teacherId) : null,
        filter.view === 'classroom' && filter.classroomId ? lookups.findClassroom(filter.classroomId) : null,
      ]);

      const scheduled = list.filter((section) => section.schedule !== null);
      const unscheduled = list.filter((section) => section.schedule === null);
      const scheduledHours = round(
        scheduled.reduce(
          (sum, section) => sum + durationHours(section.schedule!.startTime, section.schedule!.endTime),
          0,
        ),
        1,
      );
      const capacityHours = teacher?.maxWeeklyHours ?? (classroom ? WEEK_TEACHING_HOURS : null);

      return {
        term,
        view: filter.view,
        scheduled,
        unscheduled,
        summary: {
          totalSections: list.length,
          scheduledSections: scheduled.length,
          unscheduledSections: unscheduled.length,
          scheduledHours,
          plannedHours: round(
            list.reduce((sum, section) => sum + section.weeklyHours, 0),
            1,
          ),
          teacher,
          classroom,
          loadPercent: capacityHours ? round((scheduledHours / capacityHours) * 100, 1) : null,
        },
      };
    },

    async assign(actor: PublicUser, sectionId: number, input: ScheduleInput): Promise<Section> {
      requireOfficer(actor);
      validateSlot(input);

      await withTransaction(async (tx) => {
        const section = await lockedSection(sectionId, tx);
        let classroomId = section.classroom?.id ?? null;

        if (input.classroomId && input.classroomId !== classroomId) {
          const classroom = await lookups.requireClassroom(input.classroomId);
          if (classroom.capacity < section.studentsCount) {
            throw invalid(
              `${classroom.nameEn} seats ${classroom.capacity}, fewer than the ${section.studentsCount} students`,
            );
          }
          classroomId = classroom.id;
        }

        await assertSlotFree(
          sections,
          {
            termId: section.term.id,
            excludeSectionId: section.id,
            teacherId: section.teacher.id,
            classroomId,
            dayOfWeek: input.dayOfWeek,
            startTime: input.startTime,
            endTime: input.endTime,
          },
          tx,
        );
        await sections.updateSchedule(
          section.id,
          { dayOfWeek: input.dayOfWeek, startTime: input.startTime, endTime: input.endTime },
          classroomId,
          actor.id,
          tx,
        );
      });
      return (await sections.findById(sectionId)) as Section;
    },

    async clear(actor: PublicUser, sectionId: number): Promise<Section> {
      requireOfficer(actor);
      await withTransaction(async (tx) => {
        await lockedSection(sectionId, tx);
        await sections.updateSchedule(sectionId, null, null, actor.id, tx);
      });
      return (await sections.findById(sectionId)) as Section;
    },
  };
}

export type ScheduleService = ReturnType<typeof createScheduleService>;
