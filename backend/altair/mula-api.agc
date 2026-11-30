{
  "version": 1,
  "type": "collection",
  "title": "MULA API",
  "queries": [],
  "collections": [
    {
      "title": "Account",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Me",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query me {\n  me {\n    id\n    username\n    name\n    role\n    avatarUrl\n    permissions { manageSections reviewEvaluations gradeAllSections manageMasterData }\n  }\n}",
          "variables": "{}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Update profile",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation updateProfile($input: ProfileInput!) {\n  updateProfile(input: $input) { id name }\n}",
          "variables": "{\n  \"input\": {\n    \"firstName\": \"Demo\",\n    \"lastName\": \"Officer\"\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    },
    {
      "title": "Lookups",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Lookups",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query lookups {\n  lookups {\n    currentTerm { id academicYear semester nameTh nameEn }\n    academicYears\n    semesters { value nameTh nameEn }\n    gradeLevels { value nameTh nameEn }\n    curricula { id code nameTh nameEn }\n    branches { id code nameTh nameEn }\n    subjectGroups { id code nameTh color }\n    teachers { id code nameTh nameEn maxWeeklyHours }\n    classrooms { id code nameTh capacity roomType }\n    subjects { id codeTh codeEn nameTh credits creditPattern }\n  }\n}",
          "variables": "{}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    },
    {
      "title": "Master data",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Master data lists",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query masterData($search: String) {\n  subjects(search: $search, limit: 5) {\n    totalItems\n    data { id codeTh codeEn nameTh credits subjectGroup { nameTh color } usageCount }\n  }\n  subjectGroups { data { id code nameTh color usageCount } }\n  terms(limit: 3) { data { id nameTh isCurrent startDate endDate usageCount } }\n}",
          "variables": "{\n  \"search\": \"LAEN\"\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Create subject group and subject",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation addSubject($group: SubjectGroupInput!, $subject: SubjectInput!) {\n  createSubjectGroup(input: $group) { id code color usageCount }\n  createSubject(input: $subject) { id codeTh nameTh subjectGroup { code } usageCount }\n}",
          "variables": "{\n  \"group\": {\n    \"code\": \"SEA\",\n    \"nameTh\": \"กลุ่มวิชาภาษาเอเชียตะวันออกเฉียงใต้\",\n    \"nameEn\": \"Southeast Asian Languages\",\n    \"color\": \"#DB2777\"\n  },\n  \"subject\": {\n    \"codeTh\": \"ศศภว101\",\n    \"codeEn\": \"LAVN101\",\n    \"nameTh\": \"ภาษาเวียดนาม 1\",\n    \"nameEn\": \"Vietnamese I\",\n    \"credits\": 3,\n    \"creditPattern\": \"2-2-5\",\n    \"curriculumId\": 1,\n    \"branchId\": 1,\n    \"subjectGroupId\": 3\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Make a term current",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation updateTerm($id: Int!, $input: TermInput!) {\n  updateTerm(id: $id, input: $input) { id nameTh isCurrent }\n}",
          "variables": "{\n  \"id\": 7,\n  \"input\": {\n    \"academicYear\": 2569,\n    \"semester\": 1,\n    \"startDate\": \"2026-08-03\",\n    \"endDate\": \"2026-12-04\",\n    \"isCurrent\": true\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Delete an unused classroom",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation deleteClassroom($id: Int!) {\n  deleteClassroom(id: $id)\n}",
          "variables": "{\n  \"id\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    },
    {
      "title": "Sections",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Sections",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query sections($filter: SectionFilter, $page: Int, $limit: Int) {\n  sections(filter: $filter, page: $page, limit: $limit) {\n    totalItems\n    totalPages\n    data {\n    id\n    classGroup\n    gradeLevels\n    studentsCount\n    weeklyHours\n    note\n    locked\n    evaluationStatus\n    subject { codeTh codeEn nameTh nameEn credits creditPattern }\n    subjectGroup { nameTh nameEn color }\n    teacher { id nameTh nameEn }\n    classroom { id code nameTh capacity }\n    schedule { dayOfWeek startTime endTime }\n    }\n  }\n}",
          "variables": "{\n  \"filter\": {\n    \"academicYear\": 2569,\n    \"semester\": 1,\n    \"search\": \"LAEN\"\n  },\n  \"page\": 1,\n  \"limit\": 10\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Section detail",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query section($id: Int!) {\n  section(id: $id) {\n    id\n    classGroup\n    gradeLevels\n    studentsCount\n    weeklyHours\n    note\n    locked\n    evaluationStatus\n    subject { codeTh codeEn nameTh nameEn credits creditPattern }\n    subjectGroup { nameTh nameEn color }\n    teacher { id nameTh nameEn }\n    classroom { id code nameTh capacity }\n    schedule { dayOfWeek startTime endTime }\n    term { nameTh nameEn }\n    enrolledCount\n  }\n}",
          "variables": "{\n  \"id\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Create section",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation createSection($input: SectionInput!) {\n  createSection(input: $input) {\n    id\n    classGroup\n    gradeLevels\n    studentsCount\n    weeklyHours\n    note\n    locked\n    evaluationStatus\n    subject { codeTh codeEn nameTh nameEn credits creditPattern }\n    subjectGroup { nameTh nameEn color }\n    teacher { id nameTh nameEn }\n    classroom { id code nameTh capacity }\n    schedule { dayOfWeek startTime endTime }\n  }\n}",
          "variables": "{\n  \"input\": {\n    \"termId\": 1,\n    \"subjectId\": 1,\n    \"autoClassGroup\": true,\n    \"gradeLevels\": [\n      1\n    ],\n    \"studentsCount\": 30,\n    \"classroomId\": 1,\n    \"teacherId\": 1,\n    \"weeklyHours\": 3,\n    \"note\": \"Created from Altair\"\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Delete section",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation deleteSection($id: Int!) {\n  deleteSection(id: $id)\n}",
          "variables": "{\n  \"id\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    },
    {
      "title": "Timetable",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Timetable",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query timetable($filter: TimetableFilter) {\n  timetable(filter: $filter) {\n    term { nameTh nameEn }\n    summary { totalSections scheduledSections unscheduledSections scheduledHours loadPercent }\n    scheduled {\n    id\n    classGroup\n    gradeLevels\n    studentsCount\n    weeklyHours\n    note\n    locked\n    evaluationStatus\n    subject { codeTh codeEn nameTh nameEn credits creditPattern }\n    subjectGroup { nameTh nameEn color }\n    teacher { id nameTh nameEn }\n    classroom { id code nameTh capacity }\n    schedule { dayOfWeek startTime endTime }\n    }\n    unscheduled { id subject { codeEn nameEn } classGroup weeklyHours teacher { nameEn } }\n  }\n}",
          "variables": "{\n  \"filter\": {\n    \"view\": \"all\"\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Assign schedule",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation assignSchedule($sectionId: Int!, $input: ScheduleInput!) {\n  assignSchedule(sectionId: $sectionId, input: $input) {\n    id\n    schedule { dayOfWeek startTime endTime }\n    classroom { nameTh }\n  }\n}",
          "variables": "{\n  \"sectionId\": 1,\n  \"input\": {\n    \"dayOfWeek\": 1,\n    \"startTime\": \"08:30\",\n    \"endTime\": \"11:30\"\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Clear schedule",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation clearSchedule($sectionId: Int!) {\n  clearSchedule(sectionId: $sectionId) { id schedule { dayOfWeek } }\n}",
          "variables": "{\n  \"sectionId\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    },
    {
      "title": "Evaluations",
      "queries": [
        {
          "version": 1,
          "type": "window",
          "windowName": "Evaluation summary",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query evaluationSummary($filter: EvaluationFilter) {\n  evaluationSummary(filter: $filter) {\n    total\n    notStarted\n    draft\n    submitted\n    approved\n    returned\n  }\n}",
          "variables": "{\n  \"filter\": {\n    \"academicYear\": 2569,\n    \"semester\": 1\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Evaluations",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query evaluations($filter: EvaluationFilter) {\n  evaluations(filter: $filter, limit: 20) {\n    totalItems\n    data {\n      id\n      status\n      enrolled\n      graded\n      section { subject { codeEn nameEn } classGroup teacher { nameEn } }\n    }\n  }\n}",
          "variables": "{\n  \"filter\": {\n    \"status\": \"submitted\"\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Evaluation detail",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "query evaluation($id: Int!) {\n  evaluation(id: $id) {\n    id\n    status\n    weights { attendance assignment midterm final }\n    stats { enrolled graded average sd gpa passRate distribution { grade count } }\n    students { enrollmentId studentCode nameTh attendance assignment midterm final total grade }\n    history { action actorName comment createdAt }\n    attachments { fileName size downloadUrl }\n    permissions { canEdit canSubmit canReview }\n  }\n}",
          "variables": "{\n  \"id\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Save scores",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation saveEvaluationScores($id: Int!, $input: ScoreSaveInput!) {\n  saveEvaluationScores(id: $id, input: $input) {\n    status\n    stats { graded average }\n  }\n}",
          "variables": "{\n  \"id\": 1,\n  \"input\": {\n    \"scores\": [\n      {\n        \"enrollmentId\": 1,\n        \"attendance\": 9,\n        \"assignment\": 17,\n        \"midterm\": 24,\n        \"final\": 33\n      }\n    ]\n  }\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        },
        {
          "version": 1,
          "type": "window",
          "windowName": "Submit, approve, return",
          "apiUrl": "http://localhost:4100/api/v1/graphql",
          "query": "mutation review($id: Int!) {\n  submitEvaluation(id: $id) { status }\n}\n\n# approveEvaluation(id: $id, comment: \"Checked\") { status reviewComment }\n# returnEvaluation(id: $id, comment: \"Please re-check the midterm scores\") { status }",
          "variables": "{\n  \"id\": 1\n}",
          "subscriptionUrl": "",
          "headers": [
            {
              "key": "Authorization",
              "value": "Bearer {{accessToken}}",
              "enabled": true
            }
          ],
          "preRequestScript": "",
          "preRequestScriptEnabled": false,
          "postRequestScript": "",
          "postRequestScriptEnabled": false
        }
      ]
    }
  ]
}
