import { GRAPHQL, api, demoData, demoUser, freshSection, teacherUser } from '../support/api';

describe('GraphQL', () => {
  beforeAll(demoData);

  it('serves nothing, introspection included, without an access token', async () => {
    const res = await api.post(GRAPHQL).send({ query: '{ __schema { types { name } } }' }).expect(401);
    expect(res.body.code).toBe('no_token');
  });

  it('answers me, lookups and a filtered section page in one request', async () => {
    const demo = await demoUser();
    const res = await demo
      .gql(
        `query($filter: SectionFilter) {
          me { username role permissions { manageSections } }
          lookups { currentTerm { academicYear semester } teachers { id } subjects { codeEn } }
          sections(filter: $filter, limit: 3) { totalItems data { subject { codeEn } teacher { nameEn } } }
        }`,
        { filter: { academicYear: 2569, semester: 1, search: 'LAEN', scheduled: true } },
      )
      .expect(200);
    expect(res.body.errors).toBeUndefined();
    const { me, lookups, sections } = res.body.data;
    expect(me).toEqual({ username: 'demo', role: 'staff', permissions: { manageSections: true } });
    expect(lookups.currentTerm).toEqual({ academicYear: 2569, semester: 1 });
    expect(lookups.teachers.length).toBe(18);
    expect(
      sections.data.every((s: { subject: { codeEn: string } }) => s.subject.codeEn.startsWith('LAEN')),
    ).toBeTrue();
  });

  it('returns the timetable and the evaluation summary', async () => {
    const demo = await demoUser();
    const res = await demo
      .gql(
        `{
        timetable(filter: { view: all }) { summary { totalSections unscheduledSections } scheduled { schedule { dayOfWeek } } }
        evaluationSummary(filter: { academicYear: 2569, semester: 1 }) { total notStarted draft submitted approved returned }
      }`,
      )
      .expect(200);
    const { timetable, evaluationSummary } = res.body.data;
    expect(timetable.summary.totalSections).toBe(
      timetable.scheduled.length + timetable.summary.unscheduledSections,
    );
    expect(evaluationSummary.total).toBe(
      evaluationSummary.notStarted +
        evaluationSummary.draft +
        evaluationSummary.submitted +
        evaluationSummary.approved +
        evaluationSummary.returned,
    );
  });

  it('reports a timetable clash as SCHEDULE_CONFLICT with the colliding class', async () => {
    const demo = await demoUser();
    const first = await freshSection(demo, { teacher: 'T018', room: 'SW-420' });
    const second = await freshSection(demo, { teacher: 'T018', room: 'SW-421' });
    const assign = `mutation($id: Int!, $input: ScheduleInput!) {
      assignSchedule(sectionId: $id, input: $input) { id schedule { dayOfWeek startTime endTime } }
    }`;

    const ok = await demo
      .gql(assign, { id: first.id, input: { dayOfWeek: 5, startTime: '13:00', endTime: '16:00' } })
      .expect(200);
    expect(ok.body.data.assignSchedule.schedule).toEqual({
      dayOfWeek: 5,
      startTime: '13:00',
      endTime: '16:00',
    });

    const clash = await demo
      .gql(assign, { id: second.id, input: { dayOfWeek: 5, startTime: '15:00', endTime: '17:00' } })
      .expect(200);
    const [error] = clash.body.errors;
    expect(error.extensions.code).toBe('SCHEDULE_CONFLICT');
    expect(error.extensions.details.conflicts[0].sectionId).toBe(first.id);
  });

  it('keeps officer-only mutations away from teachers', async () => {
    const teacher = await teacherUser();
    const res = await teacher
      .gql(
        `mutation { createSection(input: { termId: 1, subjectId: 1, autoClassGroup: true, gradeLevels: [1],
        studentsCount: 10, classroomId: 1, teacherId: 1, weeklyHours: 3 }) { id } }`,
      )
      .expect(200);
    expect(res.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });

  it('validates arguments with the same rules as REST', async () => {
    const demo = await demoUser();
    const res = await demo.gql('{ sections(limit: 1000) { totalItems } }').expect(200);
    expect(res.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(res.body.errors[0].message).toContain('limit');
  });

  it('saves scores and submits through mutations', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const detail = await demo.gql('query($id: Int!) { evaluation(id: $id) { students { enrollmentId } } }', {
      id: section.evaluationId,
    });
    const scores = detail.body.data.evaluation.students.map((s: { enrollmentId: number }) => ({
      enrollmentId: s.enrollmentId,
      attendance: 10,
      assignment: 20,
      midterm: 30,
      final: 40,
    }));
    const saved = await demo
      .gql(
        'mutation($id: Int!, $input: ScoreSaveInput!) { saveEvaluationScores(id: $id, input: $input) { stats { gpa distribution { grade count } } } }',
        {
          id: section.evaluationId,
          input: { scores },
        },
      )
      .expect(200);
    expect(saved.body.data.saveEvaluationScores.stats.gpa).toBe(4);

    const submitted = await demo.gql('mutation($id: Int!) { submitEvaluation(id: $id) { status } }', {
      id: section.evaluationId,
    });
    expect(submitted.body.data.submitEvaluation.status).toBe('submitted');
  });
});
