import type { IClassroom, ISubject, ISubjectGroup, ITeacher, ITerm } from "./ILookups";
import type { EvaluationStatus } from "./IEvaluation";

export interface ISchedule {
   dayOfWeek: number;
   startTime: string;
   endTime: string;
}

export interface ISection {
   id: number;
   term: ITerm;
   subject: ISubject;
   subjectGroup: ISubjectGroup;
   classGroup: number;
   gradeLevels: number[];
   studentsCount: number;
   enrolledCount: number;
   classroom: IClassroom | null;
   teacher: ITeacher;
   weeklyHours: number;
   note: string | null;
   schedule: ISchedule | null;
   evaluationId: number | null;
   evaluationStatus: EvaluationStatus;
   locked: boolean;
   createdAt: string;
   updatedAt: string;
}

export interface IPage<T> {
   data: T[];
   totalItems: number;
   totalPages: number;
   page: number;
   limit: number;
}

export interface ISectionFilter {
   page: number;
   limit: number;
   academicYear: number | "";
   semester: number | "";
   curriculumId: number | "";
   branchId: number | "";
   gradeLevel: number | "";
   teacherId: number | "";
   subjectGroupId: number | "";
   search: string;
   sort?: "subject" | "schedule" | "updated";
   scheduled?: boolean | "";
}

export interface ISectionRequest {
   termId: number;
   subjectId: number;
   subjectGroupId: number | null;
   classGroup: number | null;
   autoClassGroup: boolean;
   gradeLevels: number[];
   studentsCount: number;
   classroomId: number;
   teacherId: number;
   weeklyHours: number;
   note: string | null;
}

export interface IScheduleRequest {
   dayOfWeek: number;
   startTime: string;
   endTime: string;
   classroomId?: number | null;
}

export interface IScheduleConflict {
   sectionId: number;
   kinds: Array<"teacher" | "classroom">;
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

export type TimetableView = "all" | "teacher" | "classroom" | "grade_level";

export interface ITimetable {
   term: ITerm;
   view: TimetableView;
   scheduled: ISection[];
   unscheduled: ISection[];
   summary: {
      totalSections: number;
      scheduledSections: number;
      unscheduledSections: number;
      scheduledHours: number;
      plannedHours: number;
      teacher: ITeacher | null;
      classroom: IClassroom | null;
      loadPercent: number | null;
   };
}
