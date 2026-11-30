export const ROOM_TYPES = ['lecture', 'computer', 'language_lab', 'meeting'] as const;

export type RoomType = (typeof ROOM_TYPES)[number];

export interface Term {
  id: number;
  academicYear: number;
  semester: number;
  nameTh: string;
  nameEn: string;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
}

export interface NamedItem {
  id: number;
  code: string;
  nameTh: string;
  nameEn: string;
}

export interface SubjectGroup extends NamedItem {
  color: string;
}

export interface Teacher {
  id: number;
  code: string;
  titleTh: string;
  titleEn: string;
  firstNameTh: string;
  lastNameTh: string;
  firstNameEn: string;
  lastNameEn: string;
  nameTh: string;
  nameEn: string;
  email: string | null;
  maxWeeklyHours: number;
}

export interface Classroom {
  id: number;
  code: string;
  nameTh: string;
  nameEn: string;
  buildingTh: string;
  buildingEn: string;
  capacity: number;
  roomType: RoomType;
}

export interface Subject {
  id: number;
  codeTh: string;
  codeEn: string;
  nameTh: string;
  nameEn: string;
  credits: number;
  creditPattern: string;
  curriculum: NamedItem;
  branch: NamedItem;
  subjectGroup: SubjectGroup;
}

export interface Choice {
  value: number;
  nameTh: string;
  nameEn: string;
}

export interface Lookups {
  terms: Term[];
  currentTerm: Term | null;
  academicYears: number[];
  semesters: Choice[];
  gradeLevels: Choice[];
  daysOfWeek: Choice[];
  curricula: NamedItem[];
  branches: NamedItem[];
  subjectGroups: SubjectGroup[];
  teachers: Teacher[];
  classrooms: Classroom[];
  subjects: Subject[];
}
