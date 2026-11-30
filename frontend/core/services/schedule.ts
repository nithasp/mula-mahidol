import type { IScheduleRequest, ISection, ITimetable, TimetableView } from "../interfaces/ISection";
import useGraphql from "./graphql";

const SECTION_FIELDS = `
   id
   classGroup
   gradeLevels
   studentsCount
   weeklyHours
   note
   locked
   evaluationStatus
   term { id academicYear semester nameTh nameEn isCurrent }
   subject { id codeTh codeEn nameTh nameEn credits creditPattern }
   subjectGroup { id nameTh nameEn color }
   teacher { id code nameTh nameEn maxWeeklyHours }
   classroom { id code nameTh nameEn capacity }
   schedule { dayOfWeek startTime endTime }
`;

export interface ITimetableFilter {
   academicYear?: number | "";
   semester?: number | "";
   view: TimetableView;
   teacherId?: number | "";
   classroomId?: number | "";
   gradeLevel?: number | "";
   branchId?: number | "";
}

const clean = (filter: ITimetableFilter) =>
   Object.fromEntries(Object.entries(filter).filter(([, value]) => value !== "" && value !== null && value !== undefined));

export default function useScheduleService() {
   const { request } = useGraphql();

   const getTimetable = (filter: ITimetableFilter) =>
      request<{ timetable: ITimetable }>(
         `query timetable($filter: TimetableFilter) {
            timetable(filter: $filter) {
               term { id academicYear semester nameTh nameEn isCurrent }
               view
               scheduled { ${SECTION_FIELDS} }
               unscheduled { ${SECTION_FIELDS} }
               summary {
                  totalSections scheduledSections unscheduledSections scheduledHours plannedHours loadPercent
                  teacher { id nameTh nameEn maxWeeklyHours }
                  classroom { id nameTh nameEn capacity }
               }
            }
         }`,
         { filter: clean(filter) },
      );

   const assignSchedule = (sectionId: number, input: IScheduleRequest) =>
      request<{ assignSchedule: ISection }>(
         `mutation assignSchedule($sectionId: Int!, $input: ScheduleInput!) {
            assignSchedule(sectionId: $sectionId, input: $input) { ${SECTION_FIELDS} }
         }`,
         { sectionId, input },
      );

   const clearSchedule = (sectionId: number) =>
      request<{ clearSchedule: ISection }>(
         `mutation clearSchedule($sectionId: Int!) {
            clearSchedule(sectionId: $sectionId) { ${SECTION_FIELDS} }
         }`,
         { sectionId },
      );

   return { getTimetable, assignSchedule, clearSchedule };
}
