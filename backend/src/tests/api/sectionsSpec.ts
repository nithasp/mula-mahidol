import {
  classroomId,
  demoData,
  demoUser,
  freshSection,
  planningTermId,
  subjectId,
  teacherId,
  teacherUser,
} from '../support/api';

describe('Sections (Manage Subjects)', () => {
  beforeAll(demoData);

  it('lists the current term with nested subject, teacher and room, paged like the web app expects', async () => {
    const demo = await demoUser();
    const res = await demo.get('/sections?academicYear=2569&semester=1&page=1&limit=5').expect(200);
    const page = res.body.data;
    expect(page.data.length).toBe(5);
    expect(page.totalItems).toBeGreaterThan(5);
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 5));
    const [first] = page.data;
    expect(first.subject.codeTh).toMatch(/^ศศ/);
    expect(first.teacher.nameTh).toBeTruthy();
    expect(first.term.academicYear).toBe(2569);
  });

  it('filters by grade level, teacher, search text and schedule state', async () => {
    const demo = await demoUser();
    const byLevel = await demo
      .get('/sections?academicYear=2569&semester=1&gradeLevel=3&limit=100')
      .expect(200);
    expect(
      byLevel.body.data.data.every((s: { gradeLevels: number[] }) => s.gradeLevels.includes(3)),
    ).toBeTrue();

    const search = await demo.get('/sections?search=LAEN180&limit=100').expect(200);
    expect(search.body.data.totalItems).toBeGreaterThan(0);
    expect(
      search.body.data.data.every((s: { subject: { codeEn: string } }) => s.subject.codeEn === 'LAEN180'),
    ).toBeTrue();

    const unscheduled = await demo
      .get('/sections?academicYear=2569&semester=1&scheduled=false&limit=100')
      .expect(200);
    expect(unscheduled.body.data.data.every((s: { schedule: unknown }) => s.schedule === null)).toBeTrue();

    const t001 = await teacherId('T001');
    const byTeacher = await demo.get(`/sections?teacherId=${t001}&limit=100`).expect(200);
    expect(
      byTeacher.body.data.data.every((s: { teacher: { id: number } }) => s.teacher.id === t001),
    ).toBeTrue();
  });

  it('creates a section with the next class group and enrolls students of its grade levels', async () => {
    const demo = await demoUser();
    const first = await freshSection(demo, { subject: 'LAHU210', seats: 15, gradeLevels: [3] });
    const second = await freshSection(demo, { subject: 'LAHU210', seats: 15, gradeLevels: [3] });
    expect(second.classGroup).toBe(first.classGroup + 1);
    expect(second.enrolledCount).toBe(15);

    const detail = await demo.get(`/sections/${second.id}`).expect(200);
    expect(detail.body.data.evaluationStatus).toBe('not_started');
    expect(detail.body.data.note).toBe('created by a test');
  });

  it('refuses a class group that already exists and more students than the room seats', async () => {
    const demo = await demoUser();
    const base = {
      termId: await planningTermId(),
      subjectId: await subjectId('LAEN104'),
      classGroup: 1,
      gradeLevels: [1],
      studentsCount: 10,
      classroomId: await classroomId('LA-101'),
      teacherId: await teacherId('T004'),
      weeklyHours: 3,
    };
    const duplicate = await demo.post('/sections', base).expect(409);
    expect(duplicate.body.message).toContain('class group already exists');

    const crowded = await demo
      .post('/sections', {
        ...base,
        classGroup: 90,
        studentsCount: 99,
        classroomId: await classroomId('LA-205'),
      })
      .expect(400);
    expect(crowded.body.message).toContain('seats 35');
  });

  it('validates the body', async () => {
    const demo = await demoUser();
    const res = await demo
      .post('/sections', { termId: 1, subjectId: 1, gradeLevels: [], studentsCount: 0 })
      .expect(400);
    expect(res.body.code).toBe('invalid_request');
  });

  it('updates and deletes a section', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const updated = await demo
      .put(`/sections/${section.id}`, {
        termId: await planningTermId(),
        subjectId: await subjectId('LAEN106'),
        autoClassGroup: true,
        gradeLevels: [2, 1],
        studentsCount: 25,
        classroomId: await classroomId('LA-101'),
        teacherId: await teacherId('T003'),
        weeklyHours: 1.5,
        note: '  changed  ',
      })
      .expect(200);
    expect(updated.body.data.classGroup).toBe(section.classGroup);
    expect(updated.body.data.gradeLevels).toEqual([1, 2]);
    expect(updated.body.data.weeklyHours).toBe(1.5);
    expect(updated.body.data.note).toBe('changed');

    await demo.del(`/sections/${section.id}`).expect(200);
    await demo.get(`/sections/${section.id}`).expect(404);
  });

  it('keeps sections with submitted grades locked', async () => {
    const demo = await demoUser();
    const locked = (await demo.get('/sections?academicYear=2568&semester=1&limit=1').expect(200)).body.data
      .data[0];
    expect(locked.locked).toBeTrue();
    const res = await demo.del(`/sections/${locked.id}`).expect(409);
    expect(res.body.code).toBe('locked');
  });

  it('lets a teacher read sections but not change them', async () => {
    const teacher = await teacherUser();
    await teacher.get('/sections?limit=3').expect(200);
    const res = await teacher.post('/sections', {}).expect(400);
    expect(res.body.code).toBe('invalid_request');

    const demo = await demoUser();
    const section = await freshSection(demo);
    const forbidden = await teacher.del(`/sections/${section.id}`).expect(403);
    expect(forbidden.body.code).toBe('forbidden');
  });

  it('exports the filtered list as a UTF-8 CSV with Thai headers', async () => {
    const demo = await demoUser();
    const res = await demo
      .get('/sections/export?academicYear=2569&semester=1&lang=th')
      .buffer(true)
      .expect(200);
    expect(res.headers['content-type']).toContain('text/csv');
    const text = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : res.text;
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text).toContain('รหัสวิชา');
    expect(text.split('\r\n').length).toBeGreaterThan(10);
  });
});
