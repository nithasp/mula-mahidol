import { SampleOperation } from '../types/graphql.types';

const SECTION_FIELDS = `id
    classGroup
    gradeLevels
    studentsCount
    weeklyHours
    note
    locked
    evaluationStatus
    subject { codeTh codeEn nameTh nameEn credits creditPattern }
    subjectGroup { nameTh nameEn color }
    teacher { id nameTh nameEn }
    classroom { id code nameTh capacity }
    schedule { dayOfWeek startTime endTime }`;

export const SAMPLE_OPERATIONS: SampleOperation[] = [
  {
    name: 'Me',
    folder: 'Account',
    pinned: true,
    query: `query me {
  me {
    id
    username
    name
    role
    avatarUrl
    permissions { manageSections reviewEvaluations gradeAllSections manageMasterData }
  }
}`,
  },
  {
    name: 'Update profile',
    folder: 'Account',
    query: `mutation updateProfile($input: ProfileInput!) {
  updateProfile(input: $input) { id name }
}`,
    variables: { input: { firstName: 'Demo', lastName: 'Officer' } },
  },
  {
    name: 'Lookups',
    folder: 'Lookups',
    pinned: true,
    query: `query lookups {
  lookups {
    currentTerm { id academicYear semester nameTh nameEn }
    academicYears
    semesters { value nameTh nameEn }
    gradeLevels { value nameTh nameEn }
    curricula { id code nameTh nameEn }
    branches { id code nameTh nameEn }
    subjectGroups { id code nameTh color }
    teachers { id code nameTh nameEn maxWeeklyHours }
    classrooms { id code nameTh capacity roomType }
    subjects { id codeTh codeEn nameTh credits creditPattern }
  }
}`,
  },
  {
    name: 'Master data lists',
    folder: 'Master data',
    query: `query masterData($search: String) {
  subjects(search: $search, limit: 5) {
    totalItems
    data { id codeTh codeEn nameTh credits subjectGroup { nameTh color } usageCount }
  }
  subjectGroups { data { id code nameTh color usageCount } }
  terms(limit: 3) { data { id nameTh isCurrent startDate endDate usageCount } }
}`,
    variables: { search: 'LAEN' },
  },
  {
    name: 'Create subject group and subject',
    folder: 'Master data',
    query: `mutation addSubject($group: SubjectGroupInput!, $subject: SubjectInput!) {
  createSubjectGroup(input: $group) { id code color usageCount }
  createSubject(input: $subject) { id codeTh nameTh subjectGroup { code } usageCount }
}`,
    variables: {
      group: {
        code: 'SEA',
        nameTh: 'กลุ่มวิชาภาษาเอเชียตะวันออกเฉียงใต้',
        nameEn: 'Southeast Asian Languages',
        color: '#DB2777',
      },
      subject: {
        codeTh: 'ศศภว101',
        codeEn: 'LAVN101',
        nameTh: 'ภาษาเวียดนาม 1',
        nameEn: 'Vietnamese I',
        credits: 3,
        creditPattern: '2-2-5',
        curriculumId: 1,
        branchId: 1,
        subjectGroupId: 3,
      },
    },
  },
  {
    name: 'Make a term current',
    folder: 'Master data',
    query: `mutation updateTerm($id: Int!, $input: TermInput!) {
  updateTerm(id: $id, input: $input) { id nameTh isCurrent }
}`,
    variables: {
      id: 7,
      input: {
        academicYear: 2569,
        semester: 1,
        startDate: '2026-08-03',
        endDate: '2026-12-04',
        isCurrent: true,
      },
    },
  },
  {
    name: 'Delete an unused classroom',
    folder: 'Master data',
    query: `mutation deleteClassroom($id: Int!) {
  deleteClassroom(id: $id)
}`,
    variables: { id: 1 },
  },
  {
    name: 'Sections',
    folder: 'Sections',
    pinned: true,
    query: `query sections($filter: SectionFilter, $page: Int, $limit: Int) {
  sections(filter: $filter, page: $page, limit: $limit) {
    totalItems
    totalPages
    data {
    ${SECTION_FIELDS}
    }
  }
}`,
    variables: { filter: { academicYear: 2569, semester: 1, search: 'LAEN' }, page: 1, limit: 10 },
  },
  {
    name: 'Section detail',
    folder: 'Sections',
    query: `query section($id: Int!) {
  section(id: $id) {
    ${SECTION_FIELDS}
    term { nameTh nameEn }
    enrolledCount
  }
}`,
    variables: { id: 1 },
  },
  {
    name: 'Create section',
    folder: 'Sections',
    query: `mutation createSection($input: SectionInput!) {
  createSection(input: $input) {
    ${SECTION_FIELDS}
  }
}`,
    variables: {
      input: {
        termId: 1,
        subjectId: 1,
        autoClassGroup: true,
        gradeLevels: [1],
        studentsCount: 30,
        classroomId: 1,
        teacherId: 1,
        weeklyHours: 3,
        note: 'Created from Altair',
      },
    },
  },
  {
    name: 'Delete section',
    folder: 'Sections',
    query: `mutation deleteSection($id: Int!) {
  deleteSection(id: $id)
}`,
    variables: { id: 1 },
  },
  {
    name: 'Timetable',
    folder: 'Timetable',
    pinned: true,
    query: `query timetable($filter: TimetableFilter) {
  timetable(filter: $filter) {
    term { nameTh nameEn }
    summary { totalSections scheduledSections unscheduledSections scheduledHours loadPercent }
    scheduled {
    ${SECTION_FIELDS}
    }
    unscheduled { id subject { codeEn nameEn } classGroup weeklyHours teacher { nameEn } }
  }
}`,
    variables: { filter: { view: 'all' } },
  },
  {
    name: 'Assign schedule',
    folder: 'Timetable',
    query: `mutation assignSchedule($sectionId: Int!, $input: ScheduleInput!) {
  assignSchedule(sectionId: $sectionId, input: $input) {
    id
    schedule { dayOfWeek startTime endTime }
    classroom { nameTh }
  }
}`,
    variables: { sectionId: 1, input: { dayOfWeek: 1, startTime: '08:30', endTime: '11:30' } },
  },
  {
    name: 'Clear schedule',
    folder: 'Timetable',
    query: `mutation clearSchedule($sectionId: Int!) {
  clearSchedule(sectionId: $sectionId) { id schedule { dayOfWeek } }
}`,
    variables: { sectionId: 1 },
  },
  {
    name: 'Evaluation summary',
    folder: 'Evaluations',
    pinned: true,
    query: `query evaluationSummary($filter: EvaluationFilter) {
  evaluationSummary(filter: $filter) {
    total
    notStarted
    draft
    submitted
    approved
    returned
  }
}`,
    variables: { filter: { academicYear: 2569, semester: 1 } },
  },
  {
    name: 'Evaluations',
    folder: 'Evaluations',
    query: `query evaluations($filter: EvaluationFilter) {
  evaluations(filter: $filter, limit: 20) {
    totalItems
    data {
      id
      status
      enrolled
      graded
      section { subject { codeEn nameEn } classGroup teacher { nameEn } }
    }
  }
}`,
    variables: { filter: { status: 'submitted' } },
  },
  {
    name: 'Evaluation detail',
    folder: 'Evaluations',
    query: `query evaluation($id: Int!) {
  evaluation(id: $id) {
    id
    status
    weights { attendance assignment midterm final }
    stats { enrolled graded average sd gpa passRate distribution { grade count } }
    students { enrollmentId studentCode nameTh attendance assignment midterm final total grade }
    history { action actorName comment createdAt }
    attachments { fileName size downloadUrl }
    permissions { canEdit canSubmit canReview }
  }
}`,
    variables: { id: 1 },
  },
  {
    name: 'Save scores',
    folder: 'Evaluations',
    query: `mutation saveEvaluationScores($id: Int!, $input: ScoreSaveInput!) {
  saveEvaluationScores(id: $id, input: $input) {
    status
    stats { graded average }
  }
}`,
    variables: {
      id: 1,
      input: { scores: [{ enrollmentId: 1, attendance: 9, assignment: 17, midterm: 24, final: 33 }] },
    },
  },
  {
    name: 'Submit, approve, return',
    folder: 'Evaluations',
    query: `mutation review($id: Int!) {
  submitEvaluation(id: $id) { status }
}

# approveEvaluation(id: $id, comment: "Checked") { status reviewComment }
# returnEvaluation(id: $id, comment: "Please re-check the midterm scores") { status }`,
    variables: { id: 1 },
  },
];
