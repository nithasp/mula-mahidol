import { TestUser } from '../../types/test.types';
import { PDF_FILE, binary, demoData, demoUser, freshSection, teacherId, teacherUser } from '../support/api';

interface Student {
  enrollmentId: number;
}

async function sheet(user: TestUser, evaluationId: number) {
  return (await user.get(`/evaluations/${evaluationId}`).expect(200)).body.data;
}

async function fillScores(user: TestUser, evaluationId: number, final: number | null = 35) {
  const { students } = await sheet(user, evaluationId);
  return user
    .put(`/evaluations/${evaluationId}/scores`, {
      scores: (students as Student[]).map((student, i) => ({
        enrollmentId: student.enrollmentId,
        attendance: 9,
        assignment: 15 + (i % 5),
        midterm: 20.5,
        final,
      })),
    })
    .expect(200);
}

describe('Evaluations', () => {
  beforeAll(demoData);

  it('summarises the current term by status', async () => {
    const demo = await demoUser();
    const res = await demo.get('/evaluations/summary?academicYear=2569&semester=1').expect(200);
    const summary = res.body.data;
    expect(summary.total).toBe(
      summary.not_started + summary.draft + summary.submitted + summary.approved + summary.returned,
    );
    expect(summary.approved).toBeGreaterThan(0);
  });

  it('computes totals and Mahidol grades when scores are saved', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const res = await fillScores(demo, section.evaluationId);
    const detail = res.body.data;

    expect(detail.status).toBe('draft');
    expect(detail.students[0].total).toBe(9 + 15 + 20.5 + 35);
    expect(detail.students[0].grade).toBe('B+');
    expect(detail.stats.graded).toBe(detail.students.length);
    expect(detail.permissions.canSubmit).toBeTrue();
    expect(detail.history[0].action).toBe('saved');
  });

  it('refuses a score above its weight and weights that do not add up to 100', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const { students } = await sheet(demo, section.evaluationId);
    const over = await demo
      .put(`/evaluations/${section.evaluationId}/scores`, {
        scores: [
          {
            enrollmentId: students[0].enrollmentId,
            attendance: 11,
            assignment: null,
            midterm: null,
            final: null,
          },
        ],
      })
      .expect(400);
    expect(over.body.details.max).toBe(10);

    const weights = await demo
      .put(`/evaluations/${section.evaluationId}/scores`, {
        weights: { attendance: 10, assignment: 10, midterm: 30, final: 40 },
        scores: [],
      })
      .expect(400);
    expect(weights.body.message).toBe('The weights must add up to 100');
  });

  it('re-checks saved scores against new weights', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    await fillScores(demo, section.evaluationId);
    const res = await demo
      .put(`/evaluations/${section.evaluationId}/scores`, {
        weights: { attendance: 5, assignment: 25, midterm: 30, final: 40 },
        scores: [],
      })
      .expect(400);
    expect(res.body.details.component).toBe('attendance');
  });

  it('will not submit while scores are missing', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    await fillScores(demo, section.evaluationId, null);
    const res = await demo.post(`/evaluations/${section.evaluationId}/submit`).expect(409);
    expect(res.body.code).toBe('incomplete_scores');
    expect(res.body.details.missing).toBe(section.enrolledCount);
  });

  it('runs the full workflow: save, submit, return with a comment, resubmit, approve', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const id = section.evaluationId;
    await fillScores(demo, id);

    await demo.post(`/evaluations/${id}/submit`).expect(200);
    const locked = await demo.put(`/evaluations/${id}/scores`, { scores: [] }).expect(409);
    expect(locked.body.code).toBe('locked');

    await demo.post(`/evaluations/${id}/return`, {}).expect(400);
    const returned = await demo
      .post(`/evaluations/${id}/return`, { comment: 'Please check the midterm' })
      .expect(200);
    expect(returned.body.data.status).toBe('returned');
    expect(returned.body.data.reviewComment).toBe('Please check the midterm');

    await fillScores(demo, id, 38);
    await demo.post(`/evaluations/${id}/submit`).expect(200);
    const approved = await demo.post(`/evaluations/${id}/approve`, { comment: 'Checked' }).expect(200);
    expect(approved.body.data.status).toBe('approved');
    expect(approved.body.data.history.map((entry: { action: string }) => entry.action)).toEqual([
      'approved',
      'submitted',
      'saved',
      'returned',
      'submitted',
      'saved',
    ]);

    const sectionAfter = await demo.get(`/sections/${section.id}`).expect(200);
    expect(sectionAfter.body.data.locked).toBeTrue();
  });

  it('limits a teacher to their own sections and keeps review with officers', async () => {
    const demo = await demoUser();
    const teacher = await teacherUser('teacher01');
    const own = await freshSection(demo, { teacher: 'T001' });
    const other = await freshSection(demo, { teacher: 'T002' });

    const list = await teacher.get('/evaluations?limit=100').expect(200);
    const t001 = await teacherId('T001');
    expect(
      list.body.data.data.every(
        (item: { section: { teacher: { id: number } } }) => item.section.teacher.id === t001,
      ),
    ).toBeTrue();

    await teacher.get(`/evaluations/${other.evaluationId}`).expect(404);
    await fillScores(teacher, own.evaluationId);
    await teacher.post(`/evaluations/${own.evaluationId}/submit`).expect(200);
    const res = await teacher.post(`/evaluations/${own.evaluationId}/approve`, {}).expect(403);
    expect(res.body.code).toBe('forbidden');
  });

  it('stores attachments, serves them back and refuses unknown file types', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    const id = section.evaluationId;

    const added = await demo
      .upload(`/evaluations/${id}/attachments`, {
        name: 'มคอ5 รายงาน.pdf',
        type: 'application/pdf',
        content: PDF_FILE,
      })
      .expect(201);
    expect(added.body.data.fileName).toBe('มคอ5 รายงาน.pdf');

    const file = await demo
      .get(`/evaluations/${id}/attachments/${added.body.data.id}`)
      .buffer(true)
      .parse(binary)
      .expect(200);
    expect(file.headers['content-type']).toBe('application/pdf');
    expect(Buffer.compare(file.body as Buffer, PDF_FILE)).toBe(0);

    const fake = await demo
      .upload(`/evaluations/${id}/attachments`, {
        name: 'notes.pdf',
        type: 'application/pdf',
        content: Buffer.from('hello'),
      })
      .expect(415);
    expect(fake.body.code).toBe('unsupported_file');

    await demo.del(`/evaluations/${id}/attachments/${added.body.data.id}`).expect(200);
    const detail = await sheet(demo, id);
    expect(detail.attachments.length).toBe(0);
    expect(detail.history.map((entry: { action: string }) => entry.action)).toContain('file_removed');
  });

  it('exports the grade sheet as CSV', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo);
    await fillScores(demo, section.evaluationId);
    const res = await demo
      .get(`/evaluations/${section.evaluationId}/export?lang=en`)
      .buffer(true)
      .expect(200);
    const text = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : res.text;
    expect(text).toContain('Student ID');
    expect(res.headers['content-disposition']).toContain('grades-LAEN106');
  });
});
