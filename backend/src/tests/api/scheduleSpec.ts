import {
  classroomId,
  demoData,
  demoUser,
  freshSection,
  planningTermId,
  teacherId,
  teacherUser,
} from '../support/api';

describe('Timetable', () => {
  beforeAll(demoData);

  it('places a section on a free slot and moves it to another room', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo, { teacher: 'T012', room: 'SW-501' });
    const placed = await demo
      .put(`/sections/${section.id}/schedule`, { dayOfWeek: 1, startTime: '08:00', endTime: '11:00' })
      .expect(200);
    expect(placed.body.data.schedule).toEqual({ dayOfWeek: 1, startTime: '08:00', endTime: '11:00' });

    const moved = await demo
      .put(`/sections/${section.id}/schedule`, {
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '11:00',
        classroomId: await classroomId('SW-502'),
      })
      .expect(200);
    expect(moved.body.data.classroom.code).toBe('SW-502');
  });

  it('refuses a slot where the instructor already teaches and names the clash', async () => {
    const demo = await demoUser();
    const first = await freshSection(demo, { teacher: 'T013', room: 'SW-321' });
    const second = await freshSection(demo, { teacher: 'T013', room: 'SW-322' });
    await demo
      .put(`/sections/${first.id}/schedule`, { dayOfWeek: 2, startTime: '08:00', endTime: '11:00' })
      .expect(200);

    const res = await demo
      .put(`/sections/${second.id}/schedule`, { dayOfWeek: 2, startTime: '10:30', endTime: '12:30' })
      .expect(409);
    expect(res.body.code).toBe('schedule_conflict');
    expect(res.body.details.conflicts[0].sectionId).toBe(first.id);
    expect(res.body.details.conflicts[0].kinds).toEqual(['teacher']);

    await demo
      .put(`/sections/${second.id}/schedule`, { dayOfWeek: 2, startTime: '11:00', endTime: '13:00' })
      .expect(200);
  });

  it('refuses a slot where the room is already booked', async () => {
    const demo = await demoUser();
    const first = await freshSection(demo, { teacher: 'T014', room: 'AD-301' });
    const second = await freshSection(demo, { teacher: 'T016', room: 'AD-301' });
    await demo
      .put(`/sections/${first.id}/schedule`, { dayOfWeek: 3, startTime: '13:00', endTime: '15:00' })
      .expect(200);

    const res = await demo
      .put(`/sections/${second.id}/schedule`, { dayOfWeek: 3, startTime: '14:00', endTime: '16:00' })
      .expect(409);
    expect(res.body.details.conflicts[0].kinds).toEqual(['classroom']);
  });

  it('validates the slot', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo, { teacher: 'T015', room: 'SW-130' });
    const cases = [
      { dayOfWeek: 8, startTime: '08:00', endTime: '09:00' },
      { dayOfWeek: 1, startTime: '07:00', endTime: '09:00' },
      { dayOfWeek: 1, startTime: '09:15', endTime: '10:00' },
      { dayOfWeek: 1, startTime: '11:00', endTime: '10:00' },
      { dayOfWeek: 1, startTime: '9am', endTime: '10:00' },
    ];
    for (const slot of cases) {
      const res = await demo.put(`/sections/${section.id}/schedule`, slot).expect(400);
      expect(res.body.code).toBe('invalid_request');
    }
  });

  it('takes a section off the timetable', async () => {
    const demo = await demoUser();
    const section = await freshSection(demo, { teacher: 'T015', room: 'SW-131' });
    await demo
      .put(`/sections/${section.id}/schedule`, { dayOfWeek: 4, startTime: '15:00', endTime: '17:00' })
      .expect(200);
    const res = await demo.del(`/sections/${section.id}/schedule`).expect(200);
    expect(res.body.data.schedule).toBeNull();
  });

  it('builds a teacher timetable with the teaching load', async () => {
    const demo = await demoUser();
    const t001 = await teacherId('T001');
    const res = await demo
      .get(`/schedule?academicYear=2569&semester=1&view=teacher&teacherId=${t001}`)
      .expect(200);
    const { summary, scheduled } = res.body.data;
    expect(summary.teacher.code).toBe('T001');
    expect(scheduled.every((section: { teacher: { id: number } }) => section.teacher.id === t001)).toBeTrue();
    expect(summary.loadPercent).toBe(Math.round((summary.scheduledHours / 15) * 1000) / 10);
  });

  it('defaults to the current term and lists unscheduled sections separately', async () => {
    const demo = await demoUser();
    const res = await demo.get('/schedule').expect(200);
    expect(res.body.data.term.isCurrent).toBeTrue();
    expect(res.body.data.unscheduled.length).toBe(5);
  });

  it('is read-only for teachers', async () => {
    const teacher = await teacherUser();
    const demo = await demoUser();
    const section = await freshSection(demo, { teacher: 'T001' });
    const res = await teacher
      .put(`/sections/${section.id}/schedule`, { dayOfWeek: 5, startTime: '08:00', endTime: '10:00' })
      .expect(403);
    expect(res.body.code).toBe('forbidden');
    expect((await planningTermId()) > 0).toBeTrue();
  });
});
