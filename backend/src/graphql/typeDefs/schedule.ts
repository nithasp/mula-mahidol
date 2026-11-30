export const scheduleTypeDefs = `#graphql
  enum TimetableView {
    all
    teacher
    classroom
    grade_level
  }

  input TimetableFilter {
    "Defaults to the current term"
    termId: Int
    academicYear: Int
    semester: Int
    view: TimetableView = all
    teacherId: Int
    classroomId: Int
    gradeLevel: Int
    branchId: Int
  }

  type TimetableSummary {
    totalSections: Int!
    scheduledSections: Int!
    unscheduledSections: Int!
    scheduledHours: Float!
    plannedHours: Float!
    teacher: Teacher
    classroom: Classroom
    "Scheduled hours against the instructor's weekly limit, or the room's 60 teaching hours"
    loadPercent: Float
  }

  type Timetable {
    term: Term!
    view: TimetableView!
    scheduled: [Section!]!
    unscheduled: [Section!]!
    summary: TimetableSummary!
  }

  extend type Query {
    timetable(filter: TimetableFilter): Timetable!
  }
`;
