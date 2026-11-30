import { demoData, demoUser, teacherUser, uniqueName } from '../support/api';

interface Row {
  id: number;
  code?: string;
  usageCount: number;
  [key: string]: unknown;
}

const shortCode = (prefix: string): string => uniqueName(prefix).slice(-20);

describe('Master data', () => {
  beforeAll(demoData);

  it('lists every kind as a page, with how often each record is used', async () => {
    const demo = await demoUser();
    for (const kind of [
      'subjects',
      'subject-groups',
      'curricula',
      'branches',
      'classrooms',
      'teachers',
      'terms',
    ]) {
      const res = await demo.get(`/master-data/${kind}?limit=2`).expect(200);
      expect(res.body.data.data.length).withContext(kind).toBe(2);
      expect(res.body.data.totalItems).withContext(kind).toBeGreaterThan(2);
      expect(typeof res.body.data.data[0].usageCount)
        .withContext(kind)
        .toBe('number');
    }

    const terms = await demo.get('/master-data/terms?limit=100').expect(200);
    const current = terms.body.data.data.find((term: { isCurrent: boolean }) => term.isCurrent);
    expect(current).toEqual(jasmine.objectContaining({ academicYear: 2569, semester: 1 }));
    expect(current.nameTh).toBe('ภาคการศึกษาต้น 2569');
    expect(current.usageCount).toBeGreaterThan(0);
  });

  it('searches by code or by name in either language', async () => {
    const demo = await demoUser();
    const byCode = await demo.get('/master-data/subjects?search=LAEN10&limit=100').expect(200);
    expect(byCode.body.data.totalItems).toBeGreaterThan(0);
    expect(
      byCode.body.data.data.every((subject: { codeEn: string }) => subject.codeEn.startsWith('LAEN10')),
    ).toBeTrue();

    const byThaiName = await demo
      .get(`/master-data/subject-groups?search=${encodeURIComponent('ภาษาอังกฤษ')}`)
      .expect(200);
    expect(byThaiName.body.data.data.map((group: Row) => group.code)).toEqual(['ENG']);

    const wildcard = await demo.get('/master-data/curricula?search=%25').expect(200);
    expect(wildcard.body.data.totalItems).toBe(0);
  });

  it('creates, edits and deletes a subject with its own group, and the lookups follow', async () => {
    const demo = await demoUser();
    const lookups = (await demo.get('/lookups').expect(200)).body.data;

    const group = (
      await demo
        .post('/master-data/subject-groups', {
          code: shortCode('G'),
          nameTh: 'กลุ่มวิชาทดสอบ',
          nameEn: 'Test Group',
          color: '#db2777',
        })
        .expect(201)
    ).body.data as Row;
    expect(group['color']).toBe('#DB2777');
    expect(group.usageCount).toBe(0);

    const body = {
      codeTh: shortCode('ศศ'),
      codeEn: shortCode('LA'),
      nameTh: 'วิชาทดสอบ',
      nameEn: 'Test Subject',
      credits: 3,
      creditPattern: '3-0-6',
      curriculumId: lookups.curricula[0].id,
      branchId: lookups.branches[0].id,
      subjectGroupId: group.id,
    };
    const subject = (await demo.post('/master-data/subjects', body).expect(201)).body.data as Row;
    expect(subject['subjectGroup']).toEqual(jasmine.objectContaining({ id: group.id, color: '#DB2777' }));

    const inUse = await demo.get(`/master-data/subject-groups/${group.id}`).expect(200);
    expect(inUse.body.data.usageCount).toBe(1);

    const edited = await demo
      .put(`/master-data/subjects/${subject.id}`, { ...body, nameEn: '  Renamed  ', creditPattern: '' })
      .expect(200);
    expect(edited.body.data.nameEn).toBe('Renamed');
    expect(edited.body.data.creditPattern).toBe('');

    const after = (await demo.get('/lookups').expect(200)).body.data;
    expect(after.subjects.some((item: Row) => item.id === subject.id)).toBeTrue();

    await demo.del(`/master-data/subjects/${subject.id}`).expect(200);
    await demo.del(`/master-data/subject-groups/${group.id}`).expect(200);
    await demo.get(`/master-data/subjects/${subject.id}`).expect(404);
  });

  it('names the field that clashes with an existing code', async () => {
    const demo = await demoUser();
    const res = await demo
      .post('/master-data/subject-groups', {
        code: 'ENG',
        nameTh: 'ซ้ำ',
        nameEn: 'Duplicate',
        color: '#000000',
      })
      .expect(409);
    expect(res.body.code).toBe('conflict');
    expect(res.body.details).toEqual({ field: 'code' });

    const term = await demo.post('/master-data/terms', { academicYear: 2569, semester: 1 }).expect(409);
    expect(term.body.details).toEqual({ field: 'semester' });
  });

  it('refuses to delete a record that others still use', async () => {
    const demo = await demoUser();
    const curricula = (await demo.get('/master-data/curricula?search=BA-LA').expect(200)).body.data.data;
    const used = curricula.find((item: Row) => item.code === 'BA-LA') as Row;
    expect(used.usageCount).toBeGreaterThan(0);

    const res = await demo.del(`/master-data/curricula/${used.id}`).expect(409);
    expect(res.body.message).toContain('cannot be deleted');
    expect(res.body.details).toEqual({ usageCount: used.usageCount });
    await demo.get(`/master-data/curricula/${used.id}`).expect(200);
  });

  it('keeps a single current term', async () => {
    const demo = await demoUser();
    const terms = (await demo.get('/master-data/terms?limit=100').expect(200)).body.data.data;
    const original = terms.find((term: { isCurrent: boolean }) => term.isCurrent) as Row;

    const created = (
      await demo
        .post('/master-data/terms', {
          academicYear: 2600,
          semester: 3,
          startDate: '2057-05-01',
          endDate: '2057-07-01',
          isCurrent: true,
        })
        .expect(201)
    ).body.data as Row;
    try {
      expect(created['nameEn']).toBe('Summer Session 2600');
      const lookups = (await demo.get('/lookups').expect(200)).body.data;
      expect(lookups.currentTerm.id).toBe(created.id);
      expect(lookups.terms.filter((term: { isCurrent: boolean }) => term.isCurrent).length).toBe(1);
    } finally {
      await demo
        .put(`/master-data/terms/${original.id}`, {
          academicYear: original['academicYear'],
          semester: original['semester'],
          startDate: original['startDate'],
          endDate: original['endDate'],
          isCurrent: true,
        })
        .expect(200);
      await demo.del(`/master-data/terms/${created.id}`).expect(200);
    }
    const restored = (await demo.get('/lookups').expect(200)).body.data;
    expect(restored.currentTerm.id).toBe(original.id);
  });

  it('will not shrink a room below a class already planned in it', async () => {
    const demo = await demoUser();
    const rooms = (await demo.get('/master-data/classrooms?limit=100').expect(200)).body.data.data;
    const room = rooms.find((item: Row) => item.usageCount > 0) as Row;
    const res = await demo
      .put(`/master-data/classrooms/${room.id}`, {
        code: room.code,
        nameTh: room['nameTh'],
        nameEn: room['nameEn'],
        buildingTh: room['buildingTh'],
        buildingEn: room['buildingEn'],
        capacity: 1,
        roomType: room['roomType'],
      })
      .expect(409);
    expect(res.body.details).toEqual({ field: 'capacity' });
    const unchanged = await demo.get(`/master-data/classrooms/${room.id}`).expect(200);
    expect(unchanged.body.data.capacity).toBe(room['capacity']);
  });

  it('validates the body and the kind', async () => {
    const demo = await demoUser();
    const color = await demo
      .post('/master-data/subject-groups', { code: 'X1', nameTh: 'ก', nameEn: 'A', color: 'red' })
      .expect(400);
    expect(color.body.message).toContain('color must be a hex colour');

    const pattern = await demo
      .post('/master-data/subjects', {
        codeTh: 'ก1',
        codeEn: 'A1',
        nameTh: 'ก',
        nameEn: 'A',
        credits: 3,
        creditPattern: 'three',
        curriculumId: 1,
        branchId: 1,
        subjectGroupId: 1,
      })
      .expect(400);
    expect(pattern.body.message).toContain('creditPattern');

    const missing = await demo
      .post('/master-data/subjects', {
        codeTh: shortCode('ก'),
        codeEn: shortCode('A'),
        nameTh: 'ก',
        nameEn: 'A',
        credits: 3,
        curriculumId: 999_999,
        branchId: 1,
        subjectGroupId: 1,
      })
      .expect(400);
    expect(missing.body.message).toBe('Curriculum does not exist');

    const dates = await demo
      .post('/master-data/terms', {
        academicYear: 2601,
        semester: 1,
        startDate: '2058-08-01',
        endDate: '2058-01-01',
      })
      .expect(400);
    expect(dates.body.message).toBe('endDate must not be before startDate');

    const email = await demo
      .post('/master-data/teachers', {
        code: 'T999',
        firstNameTh: 'ก',
        lastNameTh: 'ข',
        firstNameEn: 'A',
        lastNameEn: 'B',
        email: 'not-an-email',
        maxWeeklyHours: 12,
      })
      .expect(400);
    expect(email.body.message).toContain('email');

    await demo.get('/master-data/widgets').expect(404);
  });

  it('lets anyone signed in read but only officers change', async () => {
    const teacher = await teacherUser();
    expect((await teacher.get('/auth/me').expect(200)).body.data.permissions.manageMasterData).toBeFalse();
    await teacher.get('/master-data/teachers').expect(200);
    const res = await teacher
      .post('/master-data/branches', { code: shortCode('B'), nameTh: 'ก', nameEn: 'A' })
      .expect(403);
    expect(res.body.message).toBe('Only academic officers can change master data');
  });

  it('serves the same records and rules over GraphQL', async () => {
    const demo = await demoUser();
    const list = await demo
      .gql(`{ branches(search: "GE") { totalItems data { code nameEn usageCount } } }`)
      .expect(200);
    expect(list.body.errors).toBeUndefined();
    expect(list.body.data.branches.data[0]).toEqual(jasmine.objectContaining({ code: 'GE' }));

    const create = `mutation($input: TeacherInput!) {
      createTeacher(input: $input) { id nameTh nameEn email usageCount }
    }`;
    const input = {
      code: shortCode('T'),
      titleTh: 'อ.',
      titleEn: 'Aj.',
      firstNameTh: 'สมหญิง',
      lastNameTh: 'ทดสอบ',
      firstNameEn: 'Somying',
      lastNameEn: 'Test',
      email: null,
      maxWeeklyHours: 12,
    };
    const created = await demo.gql(create, { input }).expect(200);
    expect(created.body.errors).toBeUndefined();
    const teacher = created.body.data.createTeacher;
    expect(teacher).toEqual(
      jasmine.objectContaining({
        nameTh: 'อ.สมหญิง ทดสอบ',
        nameEn: 'Aj. Somying Test',
        email: null,
        usageCount: 0,
      }),
    );

    const duplicate = await demo.gql(create, { input }).expect(200);
    expect(duplicate.body.errors[0].extensions).toEqual(
      jasmine.objectContaining({ code: 'CONFLICT', details: { field: 'code' } }),
    );

    const removed = await demo
      .gql(`mutation($id: Int!) { deleteTeacher(id: $id) }`, { id: teacher.id })
      .expect(200);
    expect(removed.body.data.deleteTeacher).toBeTrue();
  });
});
