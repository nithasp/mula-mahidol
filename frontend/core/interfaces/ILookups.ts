export interface ITerm {
   id: number;
   academicYear: number;
   semester: number;
   nameTh: string;
   nameEn: string;
   startDate: string | null;
   endDate: string | null;
   isCurrent: boolean;
}

export interface INamedItem {
   id: number;
   code: string;
   nameTh: string;
   nameEn: string;
}

export interface ISubjectGroup extends INamedItem {
   color: string;
}

export interface ITeacher {
   id: number;
   code: string;
   titleTh: string;
   titleEn: string;
   nameTh: string;
   nameEn: string;
   email: string | null;
   maxWeeklyHours: number;
}

export interface IClassroom {
   id: number;
   code: string;
   nameTh: string;
   nameEn: string;
   buildingTh: string;
   buildingEn: string;
   capacity: number;
   roomType: "lecture" | "computer" | "language_lab" | "meeting";
}

export interface ISubject {
   id: number;
   codeTh: string;
   codeEn: string;
   nameTh: string;
   nameEn: string;
   credits: number;
   creditPattern: string;
   curriculum: INamedItem;
   branch: INamedItem;
   subjectGroup: ISubjectGroup;
}

export interface IChoice {
   value: number;
   nameTh: string;
   nameEn: string;
}

export interface ILookups {
   terms: ITerm[];
   currentTerm: ITerm | null;
   academicYears: number[];
   semesters: IChoice[];
   gradeLevels: IChoice[];
   daysOfWeek: IChoice[];
   curricula: INamedItem[];
   branches: INamedItem[];
   subjectGroups: ISubjectGroup[];
   teachers: ITeacher[];
   classrooms: IClassroom[];
   subjects: ISubject[];
}

export interface IOption {
   id: number | string;
   name: string;
}
