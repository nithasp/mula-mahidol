import { semesterName } from '../data/calendar';
import { Term } from '../types/lookup.types';

// Nested objects are assembled by PostgreSQL, so a list of sections comes back in one query with
// its term, subject, teacher and room already attached

export const termJson = (a: string): string =>
  `json_build_object('id', ${a}.id, 'academicYear', ${a}.academic_year, 'semester', ${a}.semester,
    'startDate', ${a}.start_date, 'endDate', ${a}.end_date, 'isCurrent', ${a}.is_current)`;

export const namedJson = (a: string): string =>
  `json_build_object('id', ${a}.id, 'code', ${a}.code, 'nameTh', ${a}.name_th, 'nameEn', ${a}.name_en)`;

export const groupJson = (a: string): string =>
  `json_build_object('id', ${a}.id, 'code', ${a}.code, 'nameTh', ${a}.name_th, 'nameEn', ${a}.name_en,
    'color', ${a}.color)`;

export const teacherNameTh = (a: string): string =>
  `${a}.title_th || ${a}.first_name_th || ' ' || ${a}.last_name_th`;

export const teacherNameEn = (a: string): string =>
  `btrim(${a}.title_en || ' ' || ${a}.first_name_en || ' ' || ${a}.last_name_en)`;

export const teacherJson = (a: string): string =>
  `json_build_object('id', ${a}.id, 'code', ${a}.code, 'titleTh', ${a}.title_th, 'titleEn', ${a}.title_en,
    'firstNameTh', ${a}.first_name_th, 'lastNameTh', ${a}.last_name_th,
    'firstNameEn', ${a}.first_name_en, 'lastNameEn', ${a}.last_name_en,
    'nameTh', ${teacherNameTh(a)}, 'nameEn', ${teacherNameEn(a)},
    'email', ${a}.email, 'maxWeeklyHours', ${a}.max_weekly_hours)`;

export const classroomJson = (a: string): string =>
  `json_build_object('id', ${a}.id, 'code', ${a}.code, 'nameTh', ${a}.name_th, 'nameEn', ${a}.name_en,
    'buildingTh', ${a}.building_th, 'buildingEn', ${a}.building_en, 'capacity', ${a}.capacity,
    'roomType', ${a}.room_type)`;

// Expects subjects as sub, with curricula cur, branches br and the subject's own group ssg joined
export const SUBJECT_JSON = `json_build_object('id', sub.id, 'codeTh', sub.code_th, 'codeEn', sub.code_en,
    'nameTh', sub.name_th, 'nameEn', sub.name_en, 'credits', sub.credits, 'creditPattern', sub.credit_pattern,
    'curriculum', ${namedJson('cur')}, 'branch', ${namedJson('br')}, 'subjectGroup', ${groupJson('ssg')})`;

export const SUBJECT_JOINS = `JOIN curricula cur ON cur.id = sub.curriculum_id
  JOIN branches br ON br.id = sub.branch_id
  JOIN subject_groups ssg ON ssg.id = sub.subject_group_id`;

export const SECTION_FROM = `FROM sections s
  JOIN terms t ON t.id = s.term_id
  JOIN subjects sub ON sub.id = s.subject_id
  ${SUBJECT_JOINS}
  JOIN subject_groups sg ON sg.id = s.subject_group_id
  JOIN teachers tc ON tc.id = s.teacher_id
  LEFT JOIN classrooms cr ON cr.id = s.classroom_id
  LEFT JOIN evaluations ev ON ev.section_id = s.id`;

export const SECTION_COLUMNS = `s.id, s.class_group, s.grade_levels, s.students_count, s.weekly_hours, s.note,
  s.created_at, s.updated_at,
  ${termJson('t')} AS term,
  ${SUBJECT_JSON} AS subject,
  ${groupJson('sg')} AS subject_group,
  ${teacherJson('tc')} AS teacher,
  CASE WHEN cr.id IS NULL THEN NULL ELSE ${classroomJson('cr')} END AS classroom,
  CASE WHEN s.day_of_week IS NULL THEN NULL ELSE json_build_object('dayOfWeek', s.day_of_week,
    'startTime', to_char(s.start_time, 'HH24:MI'), 'endTime', to_char(s.end_time, 'HH24:MI')) END AS schedule,
  ev.id AS evaluation_id,
  COALESCE(ev.status, 'not_started') AS evaluation_status,
  (SELECT COUNT(*) FROM enrollments en WHERE en.section_id = s.id) AS enrolled_count`;

export function withTermNames(term: Omit<Term, 'nameTh' | 'nameEn'>): Term {
  const semester = semesterName(term.semester);
  return {
    ...term,
    nameTh: `${semester?.nameTh ?? `ภาคการศึกษาที่ ${term.semester}`} ${term.academicYear}`,
    nameEn: `${semester?.nameEn ?? `Semester ${term.semester}`} ${term.academicYear}`,
  };
}
