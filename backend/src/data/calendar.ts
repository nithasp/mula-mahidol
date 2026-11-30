import { Choice } from '../types/lookup.types';

export const SEMESTERS: Choice[] = [
  { value: 1, nameTh: 'ภาคการศึกษาต้น', nameEn: 'First Semester' },
  { value: 2, nameTh: 'ภาคการศึกษาปลาย', nameEn: 'Second Semester' },
  { value: 3, nameTh: 'ภาคการศึกษาฤดูร้อน', nameEn: 'Summer Session' },
];

export const GRADE_LEVELS: Choice[] = [1, 2, 3, 4].map((value) => ({
  value,
  nameTh: `ชั้นปีที่ ${value}`,
  nameEn: `Year ${value}`,
}));

export const DAYS_OF_WEEK: Choice[] = [
  { value: 1, nameTh: 'จันทร์', nameEn: 'Monday' },
  { value: 2, nameTh: 'อังคาร', nameEn: 'Tuesday' },
  { value: 3, nameTh: 'พุธ', nameEn: 'Wednesday' },
  { value: 4, nameTh: 'พฤหัสบดี', nameEn: 'Thursday' },
  { value: 5, nameTh: 'ศุกร์', nameEn: 'Friday' },
  { value: 6, nameTh: 'เสาร์', nameEn: 'Saturday' },
  { value: 7, nameTh: 'อาทิตย์', nameEn: 'Sunday' },
];

const choiceOf = (choices: Choice[], value: number): Choice | undefined =>
  choices.find((choice) => choice.value === value);

export const semesterName = (semester: number) => choiceOf(SEMESTERS, semester);

export const dayName = (day: number) => choiceOf(DAYS_OF_WEEK, day);
