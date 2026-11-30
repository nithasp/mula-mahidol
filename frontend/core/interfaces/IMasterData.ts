import type { IClassroom, INamedItem, ISubject, ISubjectGroup, ITeacher, ITerm } from "./ILookups";

export const MASTER_DATA_KINDS = ["subjects", "subject-groups", "curricula", "branches", "classrooms", "teachers", "terms"] as const;

export type MasterDataKind = (typeof MASTER_DATA_KINDS)[number];

export type RoomType = IClassroom["roomType"];

export const ROOM_TYPES: RoomType[] = ["lecture", "computer", "language_lab", "meeting"];

export interface ITeacherRecord extends ITeacher {
   firstNameTh: string;
   lastNameTh: string;
   firstNameEn: string;
   lastNameEn: string;
}

// The API adds how many records refer to each one; only an unused record can be deleted
export type IMasterRecord = (ISubject | ISubjectGroup | INamedItem | IClassroom | ITeacherRecord | ITerm) & {
   usageCount: number;
   [key: string]: unknown;
};

export interface IMasterDataFilter {
   search: string;
   page: number;
   limit: number;
}

export type IMasterForm = Record<string, string | number | boolean | null>;
