export const sectionTypeDefs = `#graphql
  enum EvaluationStatus {
    not_started
    draft
    submitted
    approved
    returned
  }

  enum SectionSort {
    subject
    schedule
    updated
  }

  "The weekly meeting; dayOfWeek runs from 1 (Monday) to 7 (Sunday)"
  type SectionSchedule {
    dayOfWeek: Int!
    startTime: String!
    endTime: String!
  }

  "One class group of a subject in a term"
  type Section {
    id: Int!
    term: Term!
    subject: Subject!
    subjectGroup: SubjectGroup!
    classGroup: Int!
    gradeLevels: [Int!]!
    studentsCount: Int!
    enrolledCount: Int!
    classroom: Classroom
    teacher: Teacher!
    weeklyHours: Float!
    note: String
    schedule: SectionSchedule
    evaluationId: Int
    evaluationStatus: EvaluationStatus!
    "True once its grades are submitted or approved; it can no longer be edited"
    locked: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type SectionPage {
    data: [Section!]!
    totalItems: Int!
    totalPages: Int!
    page: Int!
    limit: Int!
  }

  input SectionFilter {
    termId: Int
    academicYear: Int
    semester: Int
    curriculumId: Int
    branchId: Int
    subjectGroupId: Int
    gradeLevel: Int
    teacherId: Int
    classroomId: Int
    search: String
    scheduled: Boolean
  }

  input SectionInput {
    termId: Int!
    subjectId: Int!
    "Defaults to the subject's own group"
    subjectGroupId: Int
    classGroup: Int
    "Numbers the class group after the last one of the subject in the term"
    autoClassGroup: Boolean
    gradeLevels: [Int!]!
    studentsCount: Int!
    classroomId: Int!
    teacherId: Int!
    weeklyHours: Float!
    note: String
  }

  input ScheduleInput {
    dayOfWeek: Int!
    startTime: String!
    endTime: String!
    "Moves the section to another room at the same time"
    classroomId: Int
  }

  extend type Query {
    sections(filter: SectionFilter, sort: SectionSort = subject, page: Int = 1, limit: Int = 10): SectionPage!
    section(id: Int!): Section!
  }

  extend type Mutation {
    createSection(input: SectionInput!): Section!
    updateSection(id: Int!, input: SectionInput!): Section!
    deleteSection(id: Int!): Boolean!
    "Places the section on the timetable; fails with SCHEDULE_CONFLICT when its instructor or room is taken"
    assignSchedule(sectionId: Int!, input: ScheduleInput!): Section!
    clearSchedule(sectionId: Int!): Section!
  }
`;
