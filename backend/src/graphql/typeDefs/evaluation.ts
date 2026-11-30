export const evaluationTypeDefs = `#graphql
  "Each component is scored out of its weight; the four weights add up to 100"
  type Weights {
    attendance: Int!
    assignment: Int!
    midterm: Int!
    final: Int!
  }

  type EvaluationStudent {
    enrollmentId: Int!
    studentId: Int!
    studentCode: String!
    titleTh: String!
    titleEn: String!
    nameTh: String!
    nameEn: String!
    gradeLevel: Int!
    attendance: Float
    assignment: Float
    midterm: Float
    final: Float
    total: Float
    grade: String
  }

  type GradeCount {
    grade: String!
    count: Int!
  }

  type EvaluationStats {
    enrolled: Int!
    graded: Int!
    average: Float
    max: Float
    min: Float
    sd: Float
    gpa: Float
    passRate: Float
    distribution: [GradeCount!]!
  }

  type HistoryEntry {
    id: Int!
    action: String!
    actorName: String!
    comment: String
    createdAt: DateTime!
  }

  type EvaluationAttachment {
    id: Int!
    fileName: String!
    contentType: String!
    size: Int!
    uploadedByName: String!
    createdAt: DateTime!
    "Read with the access token; files are never served straight from the bucket"
    downloadUrl: String!
  }

  type EvaluationPermissions {
    canEdit: Boolean!
    canSubmit: Boolean!
    canReview: Boolean!
  }

  type Evaluation {
    id: Int!
    sectionId: Int!
    status: EvaluationStatus!
    weights: Weights!
    reviewComment: String
    submittedAt: DateTime
    reviewedAt: DateTime
    submittedByName: String
    reviewedByName: String
    updatedAt: DateTime!
    section: Section!
    students: [EvaluationStudent!]!
    stats: EvaluationStats!
    history: [HistoryEntry!]!
    attachments: [EvaluationAttachment!]!
    permissions: EvaluationPermissions!
  }

  type EvaluationListItem {
    id: Int!
    status: EvaluationStatus!
    section: Section!
    enrolled: Int!
    graded: Int!
    updatedAt: DateTime!
  }

  type EvaluationPage {
    data: [EvaluationListItem!]!
    totalItems: Int!
    totalPages: Int!
    page: Int!
    limit: Int!
  }

  type EvaluationSummary {
    total: Int!
    notStarted: Int!
    draft: Int!
    submitted: Int!
    approved: Int!
    returned: Int!
  }

  input EvaluationFilter {
    termId: Int
    academicYear: Int
    semester: Int
    status: EvaluationStatus
    teacherId: Int
    search: String
  }

  input WeightsInput {
    attendance: Int!
    assignment: Int!
    midterm: Int!
    final: Int!
  }

  input ScoreInput {
    enrollmentId: Int!
    attendance: Float
    assignment: Float
    midterm: Float
    final: Float
  }

  input ScoreSaveInput {
    weights: WeightsInput
    scores: [ScoreInput!]!
  }

  extend type Query {
    "A teacher sees only the sections they teach; officers see every section"
    evaluations(filter: EvaluationFilter, page: Int = 1, limit: Int = 10): EvaluationPage!
    evaluation(id: Int!): Evaluation!
    evaluationSummary(filter: EvaluationFilter): EvaluationSummary!
  }

  extend type Mutation {
    saveEvaluationScores(id: Int!, input: ScoreSaveInput!): Evaluation!
    submitEvaluation(id: Int!): Evaluation!
    approveEvaluation(id: Int!, comment: String): Evaluation!
    returnEvaluation(id: Int!, comment: String!): Evaluation!
  }
`;
