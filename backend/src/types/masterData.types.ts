import { Classroom, NamedItem, RoomType, Subject, SubjectGroup, Teacher, Term } from './lookup.types';

export const MASTER_DATA_KINDS = [
  'subjects',
  'subject-groups',
  'curricula',
  'branches',
  'classrooms',
  'teachers',
  'terms',
] as const;

export type MasterDataKind = (typeof MASTER_DATA_KINDS)[number];

// usageCount is how many other records point at this one; only an unused record can be deleted
export type MasterRecord<T> = T & { usageCount: number };

export interface MasterDataQuery {
  search?: string | undefined;
  page: number;
  limit: number;
}

export interface NamedInput {
  code: string;
  nameTh: string;
  nameEn: string;
}

export interface SubjectGroupInput extends NamedInput {
  color: string;
}

export interface SubjectInput {
  codeTh: string;
  codeEn: string;
  nameTh: string;
  nameEn: string;
  credits: number;
  creditPattern: string;
  curriculumId: number;
  branchId: number;
  subjectGroupId: number;
}

export interface ClassroomInput extends NamedInput {
  buildingTh: string;
  buildingEn: string;
  capacity: number;
  roomType: RoomType;
}

export interface TeacherInput {
  code: string;
  titleTh: string;
  titleEn: string;
  firstNameTh: string;
  lastNameTh: string;
  firstNameEn: string;
  lastNameEn: string;
  email: string | null;
  maxWeeklyHours: number;
}

export interface TermInput {
  academicYear: number;
  semester: number;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
}

export interface MasterDataTypes {
  subjects: { record: Subject; input: SubjectInput };
  'subject-groups': { record: SubjectGroup; input: SubjectGroupInput };
  curricula: { record: NamedItem; input: NamedInput };
  branches: { record: NamedItem; input: NamedInput };
  classrooms: { record: Classroom; input: ClassroomInput };
  teachers: { record: Teacher; input: TeacherInput };
  terms: { record: Term; input: TermInput };
}

export type MasterInput = MasterDataTypes[MasterDataKind]['input'];
export type AnyMasterRecord = MasterRecord<MasterDataTypes[MasterDataKind]['record']>;
