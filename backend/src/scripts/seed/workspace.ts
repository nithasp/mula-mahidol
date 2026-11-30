import { randomBytes } from 'crypto';
import { config } from '../../config';
import pool, { withTransaction } from '../../database';
import { repositories, storageService, userService } from '../../services';
import { DEFAULT_WEIGHTS, gradeOf, statsOf, totalOf } from '../../services/grading';
import { attachmentKey } from '../../services/storage/keys';
import { Tx } from '../../types/database.types';
import { EvaluationStatus, GradedScoreRow, Scores } from '../../types/evaluation.types';
import { UserRole } from '../../types/user.types';
import { fromMinutes, toMinutes } from '../../utils/time';
import {
  BRANCHES,
  CLASSROOMS,
  CURRICULA,
  FEMALE_NAMES,
  LAST_NAMES,
  MALE_NAMES,
  OFFERINGS,
  RETURN_COMMENTS,
  SUBJECTS,
  SUBJECT_GROUPS,
  TEACHERS,
  TEACHER_ACCOUNTS,
  TERMS,
} from './data';
import { simplePdf } from './pdf';
import { clamp, normal, randomFrom } from './random';

const STUDENTS_PER_YEAR = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

const SLOT_STARTS: Record<number, string[]> = {
  2: ['08:30', '10:30', '13:00', '15:00', '17:00'],
  3: ['08:30', '09:00', '13:00', '13:30', '16:00'],
};

interface TeacherRef {
  id: number;
  code: string;
  group: string;
  maxWeeklyHours: number;
  nameTh: string;
  firstTh: string;
  lastTh: string;
}

interface RoomRef {
  id: number;
  capacity: number;
  type: string;
}

interface SeededSection {
  id: number;
  evaluationId: number;
  termKey: string;
  term: { startDate: string; endDate: string };
  subjectCode: string;
  subjectName: string;
  classGroup: number;
  teacher: TeacherRef;
  scheduled: boolean;
}

export interface SeedSummary {
  sections: number;
  students: number;
  enrollments: number;
  accounts: Array<{ username: string; role: UserRole; password: string }>;
}

const generatedPassword = (): string => randomBytes(12).toString('base64url');

async function insertReturningIds(tx: Tx, sql: string, rows: unknown[][]): Promise<number[]> {
  const ids: number[] = [];
  for (const row of rows) {
    const { rows: result } = await tx.query(sql, row);
    ids.push(result[0]?.id as number);
  }
  return ids;
}

async function resetData(tx: Tx): Promise<void> {
  await tx.query(
    `TRUNCATE evaluation_history, evaluation_attachments, enrollments, evaluations, sections, students, subjects,
       classrooms, subject_groups, branches, curricula, terms RESTART IDENTITY CASCADE`,
  );
  // Teachers are deleted rather than truncated: a cascade would follow users.teacher_id and empty users
  await tx.query('UPDATE users SET teacher_id = NULL WHERE teacher_id IS NOT NULL');
  await tx.query('DELETE FROM teachers');
  await tx.query('ALTER TABLE teachers ALTER COLUMN id RESTART WITH 1');
}

async function seedMasterData(tx: Tx) {
  const termIds = await insertReturningIds(
    tx,
    'INSERT INTO terms (academic_year, semester, start_date, end_date, is_current) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    TERMS.map((term) => [
      term.academicYear,
      term.semester,
      term.startDate,
      term.endDate,
      term.isCurrent ?? false,
    ]),
  );
  const terms = new Map(
    TERMS.map((term, i) => [`${term.academicYear}/${term.semester}`, { ...term, id: termIds[i]! }]),
  );

  const named = async (table: string, items: Array<{ code: string; nameTh: string; nameEn: string }>) => {
    const ids = await insertReturningIds(
      tx,
      `INSERT INTO ${table} (code, name_th, name_en) VALUES ($1, $2, $3) RETURNING id`,
      items.map((item) => [item.code, item.nameTh, item.nameEn]),
    );
    return new Map(items.map((item, i) => [item.code, ids[i]!]));
  };
  const curricula = await named('curricula', CURRICULA);
  const branches = await named('branches', BRANCHES);

  const groupIds = await insertReturningIds(
    tx,
    'INSERT INTO subject_groups (code, name_th, name_en, color) VALUES ($1, $2, $3, $4) RETURNING id',
    SUBJECT_GROUPS.map((group) => [group.code, group.nameTh, group.nameEn, group.color]),
  );
  const groups = new Map(SUBJECT_GROUPS.map((group, i) => [group.code, groupIds[i]!]));

  const subjectIds = await insertReturningIds(
    tx,
    `INSERT INTO subjects (code_th, code_en, name_th, name_en, credits, credit_pattern, curriculum_id, branch_id,
       subject_group_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    SUBJECTS.map(([codeTh, codeEn, nameTh, nameEn, credits, pattern, curriculum, branch, group]) => [
      codeTh,
      codeEn,
      nameTh,
      nameEn,
      credits,
      pattern,
      curricula.get(curriculum),
      branches.get(branch),
      groups.get(group),
    ]),
  );
  const subjects = new Map(
    SUBJECTS.map(([, codeEn, , nameEn, , , , , group], i) => [
      codeEn,
      { id: subjectIds[i]!, group, groupId: groups.get(group)!, nameEn },
    ]),
  );

  const teacherIds = await insertReturningIds(
    tx,
    `INSERT INTO teachers (code, title_th, title_en, first_name_th, last_name_th, first_name_en, last_name_en, email,
       max_weekly_hours) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    TEACHERS.map(([code, titleTh, titleEn, firstTh, lastTh, firstEn, lastEn, , maxHours]) => [
      code,
      titleTh,
      titleEn,
      firstTh,
      lastTh,
      firstEn,
      lastEn,
      `${firstEn.toLowerCase()}.${lastEn.toLowerCase().slice(0, 3)}@mula.example.ac.th`,
      maxHours,
    ]),
  );
  const teachers: TeacherRef[] = TEACHERS.map(
    ([code, titleTh, , firstTh, lastTh, , , group, maxHours], i) => ({
      id: teacherIds[i]!,
      code,
      group,
      maxWeeklyHours: maxHours,
      nameTh: `${titleTh}${firstTh} ${lastTh}`,
      firstTh,
      lastTh,
    }),
  );

  const roomIds = await insertReturningIds(
    tx,
    `INSERT INTO classrooms (code, name_th, name_en, building_th, building_en, capacity, room_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    CLASSROOMS.map((room) => [...room]),
  );
  const rooms: RoomRef[] = CLASSROOMS.map(([, , , , , capacity, type], i) => ({
    id: roomIds[i]!,
    capacity,
    type,
  }));

  return { terms, curricula, subjects, teachers, rooms };
}

async function seedStudents(tx: Tx, curriculumIds: number[]): Promise<number> {
  const random = randomFrom('students');
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)]!;
  const rows: unknown[][] = [];

  for (let year = 1; year <= 4; year++) {
    const intake = 70 - year; // 69 = entered in 2569, so year 1 in the current academic year
    for (let i = 1; i <= STUDENTS_PER_YEAR; i++) {
      const female = random() < 0.62;
      const [firstTh, firstEn] = pick(female ? FEMALE_NAMES : MALE_NAMES);
      const [lastTh, lastEn] = pick(LAST_NAMES);
      rows.push([
        `${intake}${String(5000 + i).padStart(5, '0')}`,
        female ? 'นางสาว' : 'นาย',
        female ? 'Ms.' : 'Mr.',
        firstTh,
        lastTh,
        firstEn,
        lastEn,
        curriculumIds[i % curriculumIds.length],
        year,
        `${firstEn.toLowerCase()}.${lastEn.toLowerCase()}${intake}${i}@student.mula.example.ac.th`,
      ]);
    }
  }

  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const values = chunk
      .map((_, r) => `(${Array.from({ length: 10 }, (_v, c) => `$${r * 10 + c + 1}`).join(', ')})`)
      .join(', ');
    await tx.query(
      `INSERT INTO students (student_code, title_th, title_en, first_name_th, last_name_th, first_name_en,
         last_name_en, curriculum_id, grade_level, email) VALUES ${values}`,
      chunk.flat(),
    );
  }
  return rows.length;
}

function createPlanner(rooms: RoomRef[]) {
  const busy = new Map<string, Array<[number, number]>>();
  const load = new Map<string, number>();
  const isFree = (key: string, start: number, end: number) =>
    !(busy.get(key) ?? []).some(([from, to]) => start < to && from < end);
  const book = (key: string, start: number, end: number) =>
    busy.set(key, [...(busy.get(key) ?? []), [start, end]]);

  const roomsFor = (seats: number, group: string, subjectCode: string): RoomRef[] => {
    const preferred = /^LAEN18/.test(subjectCode)
      ? 'computer'
      : group === 'EAS' || group === 'WES'
        ? 'language_lab'
        : 'lecture';
    return rooms
      .filter((room) => room.capacity >= seats)
      .sort((a, b) => Number(b.type === preferred) - Number(a.type === preferred) || a.capacity - b.capacity);
  };

  return {
    roomsFor,

    // Finds the first weekday slot where both the instructor and a big enough room are free
    place(
      termKey: string,
      teacher: TeacherRef,
      seats: number,
      hours: number,
      group: string,
      subjectCode: string,
      seq: number,
    ) {
      const loadKey = `${termKey}|${teacher.id}`;
      if ((load.get(loadKey) ?? 0) + hours > teacher.maxWeeklyHours) return null;

      const starts = SLOT_STARTS[hours] ?? SLOT_STARTS[3]!;
      const days = [1, 2, 3, 4, 5].map((_d, i) => ((seq + i) % 5) + 1).concat(6);
      for (const day of days) {
        for (let s = 0; s < starts.length; s++) {
          const start = toMinutes(starts[(s + Math.floor(seq / 5)) % starts.length]!);
          const end = start + hours * 60;
          const teacherKey = `${termKey}|T${teacher.id}|${day}`;
          if (!isFree(teacherKey, start, end)) continue;
          for (const room of roomsFor(seats, group, subjectCode)) {
            const roomKey = `${termKey}|R${room.id}|${day}`;
            if (!isFree(roomKey, start, end)) continue;
            book(teacherKey, start, end);
            book(roomKey, start, end);
            load.set(loadKey, (load.get(loadKey) ?? 0) + hours);
            return { day, startTime: fromMinutes(start), endTime: fromMinutes(end), roomId: room.id };
          }
        }
      }
      return null;
    },
  };
}

async function seedSections(
  master: Awaited<ReturnType<typeof seedMasterData>>,
  adminId: number,
): Promise<SeededSection[]> {
  const planner = createPlanner(master.rooms);
  const pointers = new Map<string, number>();
  const seeded: SeededSection[] = [];
  let seq = 0;

  for (const [termKey, offerings] of Object.entries(OFFERINGS)) {
    const term = master.terms.get(termKey)!;
    for (const [code, groups, gradeLevels, seats, hours, unscheduled] of offerings) {
      const subject = master.subjects.get(code)!;
      const qualified = master.teachers.filter((teacher) => teacher.group === subject.group);

      for (let classGroup = 1; classGroup <= groups; classGroup++, seq++) {
        const start = pointers.get(subject.group) ?? 0;
        let teacher = qualified[start % qualified.length]!;
        let slot: ReturnType<typeof planner.place> = null;

        if (!unscheduled) {
          for (let t = 0; t < qualified.length && !slot; t++) {
            teacher = qualified[(start + t) % qualified.length]!;
            slot = planner.place(termKey, teacher, seats, hours, subject.group, code, seq);
          }
        }
        pointers.set(subject.group, start + 1);
        const roomId = slot?.roomId ?? planner.roomsFor(seats, subject.group, code)[0]!.id;

        const { rows } = await pool.query(
          `INSERT INTO sections (term_id, subject_id, subject_group_id, class_group, grade_levels, students_count,
             classroom_id, teacher_id, weekly_hours, day_of_week, start_time, end_time, created_by, updated_by)
           VALUES ($1, $2, $3, $4, $5::smallint[], $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING id`,
          [
            term.id,
            subject.id,
            subject.groupId,
            classGroup,
            gradeLevels,
            seats,
            roomId,
            teacher.id,
            hours,
            slot?.day ?? null,
            slot?.startTime ?? null,
            slot?.endTime ?? null,
            adminId,
          ],
        );
        const sectionId = rows[0]?.id as number;
        const evaluationId = await repositories.evaluations.create(sectionId);
        seeded.push({
          id: sectionId,
          evaluationId,
          termKey,
          term,
          subjectCode: code,
          subjectName: subject.nameEn,
          classGroup,
          teacher,
          scheduled: slot !== null,
        });
      }
    }
  }
  return seeded;
}

function statusPlan(sections: SeededSection[]): Map<number, EvaluationStatus> {
  const plan = new Map<number, EvaluationStatus>();
  const current = sections
    .filter((section) => section.termKey === '2569/1' && section.scheduled)
    .map((section) => ({
      section,
      order: randomFrom(`status:${section.subjectCode}:${section.classGroup}`)(),
    }))
    .sort((a, b) => a.order - b.order);
  const pattern: EvaluationStatus[] = [
    ...Array<EvaluationStatus>(3).fill('approved'),
    ...Array<EvaluationStatus>(4).fill('submitted'),
    ...Array<EvaluationStatus>(2).fill('returned'),
    ...Array<EvaluationStatus>(13).fill('draft'),
  ];
  current.forEach(({ section }, i) => plan.set(section.id, pattern[i] ?? 'not_started'));
  for (const section of sections) {
    if (section.termKey.startsWith('2568')) plan.set(section.id, 'approved');
    if (!plan.has(section.id)) plan.set(section.id, 'not_started');
  }
  return plan;
}

function scoresFor(sectionId: number, studentId: number, complete: boolean): Scores {
  const random = randomFrom(`${sectionId}:${studentId}`);
  const ability = clamp(normal(random, 0.72, 0.12), 0.32, 0.98);
  const part = (weight: number) =>
    Math.round(weight * clamp(ability + normal(random, 0, 0.07), 0.15, 1) * 2) / 2;
  return {
    attendance: part(DEFAULT_WEIGHTS.attendance),
    assignment: part(DEFAULT_WEIGHTS.assignment),
    midterm: part(DEFAULT_WEIGHTS.midterm),
    final: complete ? part(DEFAULT_WEIGHTS.final) : null,
  };
}

async function seedEvaluations(sections: SeededSection[], reviewerName: string): Promise<number> {
  const plan = statusPlan(sections);
  const now = Date.now();
  let enrollments = 0;
  let draftIndex = 0;

  for (const section of sections) {
    const status = plan.get(section.id)!;
    if (section.termKey === '2569/2') continue;

    const { rows: seats } = await pool.query(
      'SELECT students_count, grade_levels FROM sections WHERE id = $1',
      [section.id],
    );
    const capacity = seats[0]?.students_count as number;
    const fill = Math.round(capacity * (0.72 + randomFrom(`fill:${section.id}`)() * 0.28));
    enrollments += await repositories.evaluations.enrollStudents(
      section.id,
      seats[0]?.grade_levels as number[],
      fill,
    );
    if (status === 'not_started') continue;

    const complete = status !== 'draft' || draftIndex++ % 2 === 0;
    const students = await repositories.evaluations.students(section.id);
    const rows: GradedScoreRow[] = students.map((student) => {
      const scores = scoresFor(section.id, student.studentId, complete);
      const total = totalOf(scores);
      return { enrollmentId: student.enrollmentId, ...scores, grade: total === null ? null : gradeOf(total) };
    });
    await repositories.evaluations.saveScores(section.id, rows);

    const past = section.termKey !== '2569/1';
    const end = new Date(`${section.term.endDate}T10:00:00+07:00`).getTime();
    const savedAt = new Date(past ? end - 9 * DAY_MS : now - (3 + (section.id % 9)) * DAY_MS);
    const submittedAt = new Date(past ? end - 5 * DAY_MS : now - (1 + (section.id % 3)) * DAY_MS);
    const reviewedAt = new Date(past ? end + 3 * DAY_MS : now - 12 * 60 * 60 * 1000);
    const comment = status === 'returned' ? RETURN_COMMENTS[section.id % RETURN_COMMENTS.length]! : null;

    const history: Array<[string, string, string | null, Date]> = [
      ['saved', section.teacher.nameTh, null, savedAt],
    ];
    if (status !== 'draft') history.push(['submitted', section.teacher.nameTh, null, submittedAt]);
    if (status === 'approved' || status === 'returned')
      history.push([status, reviewerName, comment, reviewedAt]);
    for (const [action, actor, note, at] of history) {
      await pool.query(
        `INSERT INTO evaluation_history (evaluation_id, action, actor_name, comment, created_at) VALUES ($1, $2, $3, $4, $5)`,
        [section.evaluationId, action, actor, note, at],
      );
    }

    const reviewed = status === 'approved' || status === 'returned';
    await pool.query(
      `UPDATE evaluations SET status = $1, review_comment = $2,
         submitted_at = $3, reviewed_at = $4, updated_at = $5,
         submitted_by = (SELECT id FROM users WHERE teacher_id = $6),
         reviewed_by = CASE WHEN $4::timestamptz IS NULL THEN NULL ELSE (SELECT id FROM users WHERE LOWER(username) = LOWER($7)) END
       WHERE id = $8`,
      [
        status,
        comment,
        status === 'draft' ? null : submittedAt,
        reviewed ? reviewedAt : null,
        history[history.length - 1]![3],
        section.teacher.id,
        config.seedAccounts.adminUsername,
        section.evaluationId,
      ],
    );

    if (status === 'approved' && (section.termKey === '2569/1' || section.classGroup === 1)) {
      await attachReport(section, students.length, rows, reviewerName, reviewedAt);
    }
  }
  return enrollments;
}

async function attachReport(
  section: SeededSection,
  enrolled: number,
  rows: GradedScoreRow[],
  uploader: string,
  at: Date,
): Promise<void> {
  const stats = statsOf(rows.map((row) => ({ total: totalOf(row), grade: row.grade })));
  const fileName = `TQF5-${section.subjectCode}-group${section.classGroup}.pdf`;
  const pdf = simplePdf('Course Report (TQF.5)', [
    'Faculty of Liberal Arts - MULA demo data',
    '',
    `Course: ${section.subjectCode} ${section.subjectName}`,
    `Class group: ${section.classGroup}     Term: ${section.termKey}`,
    `Students enrolled: ${enrolled}`,
    `Class average: ${stats.average ?? '-'}     SD: ${stats.sd ?? '-'}     GPA: ${stats.gpa ?? '-'}`,
    `Grade distribution: ${stats.distribution.map((item) => `${item.grade}=${item.count}`).join('  ')}`,
    '',
    'This file was generated by npm run seed to demonstrate evaluation attachments.',
  ]);
  const key = attachmentKey(section.evaluationId, fileName);
  await storageService.put(key, pdf, 'application/pdf');
  await pool.query(
    `INSERT INTO evaluation_attachments (evaluation_id, storage_key, file_name, content_type, size_bytes,
       uploaded_by_name, created_at) VALUES ($1, $2, $3, 'application/pdf', $4, $5, $6)`,
    [section.evaluationId, key, fileName, pdf.length, uploader, new Date(at.getTime() - 60 * 60 * 1000)],
  );
}

async function seedAccounts(teachers: TeacherRef[]) {
  const adminPassword = config.seedAccounts.adminPassword || generatedPassword();
  const demoPassword = config.demo.password || generatedPassword();
  const teacherPassword = config.seedAccounts.teacherPassword || generatedPassword();

  const admin = await userService.upsertAccount({
    username: config.seedAccounts.adminUsername,
    password: adminPassword,
    firstName: 'MULA',
    lastName: 'Administrator',
    role: 'admin',
    teacherId: null,
  });
  const demo = await userService.upsertAccount({
    username: config.demo.username,
    password: demoPassword,
    firstName: 'Demo',
    lastName: 'Officer',
    role: 'staff',
    teacherId: null,
  });
  // The shared demo account starts every reseed without a photo a previous visitor uploaded
  const cleared = await repositories.users.setAvatar(demo.id, null);
  storageService.discard([cleared?.previousKey]);

  const accounts: SeedSummary['accounts'] = [
    { username: admin.username, role: 'admin', password: adminPassword },
    { username: demo.username, role: 'staff', password: demoPassword },
  ];
  for (const { username, teacherCode } of TEACHER_ACCOUNTS) {
    const teacher = teachers.find((item) => item.code === teacherCode)!;
    await userService.upsertAccount({
      username,
      password: teacherPassword,
      firstName: teacher.firstTh,
      lastName: teacher.lastTh,
      role: 'teacher',
      teacherId: teacher.id,
    });
    accounts.push({ username, role: 'teacher', password: teacherPassword });
  }
  return { adminId: admin.id, reviewerName: `${admin.firstName} ${admin.lastName}`, accounts };
}

export async function seedDemoData(options: { quiet?: boolean } = {}): Promise<SeedSummary> {
  const log = (message: string) => {
    if (!options.quiet) console.log(`[seed] ${message}`);
  };

  await storageService.deletePrefix('evaluations');

  const { master, students } = await withTransaction(async (tx) => {
    await resetData(tx);
    const seededMaster = await seedMasterData(tx);
    const count = await seedStudents(tx, [...seededMaster.curricula.values()]);
    return { master: seededMaster, students: count };
  });
  log(
    `master data: ${TERMS.length} terms, ${SUBJECTS.length} subjects, ${TEACHERS.length} instructors, ${CLASSROOMS.length} rooms, ${students} students`,
  );

  const { adminId, reviewerName, accounts } = await seedAccounts(master.teachers);
  const sections = await seedSections(master, adminId);
  log(
    `sections: ${sections.length} (${sections.filter((section) => section.scheduled).length} on the timetable)`,
  );

  const enrollments = await seedEvaluations(sections, reviewerName);
  log(`enrollments: ${enrollments}, evaluation sheets: ${sections.length}`);

  return { sections: sections.length, students, enrollments, accounts };
}
