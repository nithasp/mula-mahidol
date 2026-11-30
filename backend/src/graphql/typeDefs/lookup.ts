// Shared with the master data record types, which add a usage count to the same fields
export const LOOKUP_FIELDS = {
  Term: `
    id: Int!
    academicYear: Int!
    semester: Int!
    nameTh: String!
    nameEn: String!
    startDate: String
    endDate: String
    isCurrent: Boolean!`,
  NamedItem: `
    id: Int!
    code: String!
    nameTh: String!
    nameEn: String!`,
  SubjectGroup: `
    id: Int!
    code: String!
    nameTh: String!
    nameEn: String!
    color: String!`,
  Teacher: `
    id: Int!
    code: String!
    titleTh: String!
    titleEn: String!
    firstNameTh: String!
    lastNameTh: String!
    firstNameEn: String!
    lastNameEn: String!
    nameTh: String!
    nameEn: String!
    email: String
    maxWeeklyHours: Int!`,
  Classroom: `
    id: Int!
    code: String!
    nameTh: String!
    nameEn: String!
    buildingTh: String!
    buildingEn: String!
    capacity: Int!
    roomType: RoomType!`,
  Subject: `
    id: Int!
    codeTh: String!
    codeEn: String!
    nameTh: String!
    nameEn: String!
    credits: Int!
    "Lecture-lab-self study hours per week, e.g. 3-0-6"
    creditPattern: String!
    curriculum: NamedItem!
    branch: NamedItem!
    subjectGroup: SubjectGroup!`,
} as const;

export const lookupTypeDefs = `#graphql
  "Academic years follow the Thai Buddhist calendar (2569 = 2026)"
  type Term {${LOOKUP_FIELDS.Term}
  }

  type NamedItem {${LOOKUP_FIELDS.NamedItem}
  }

  type SubjectGroup {${LOOKUP_FIELDS.SubjectGroup}
  }

  type Teacher {${LOOKUP_FIELDS.Teacher}
  }

  enum RoomType {
    lecture
    computer
    language_lab
    meeting
  }

  type Classroom {${LOOKUP_FIELDS.Classroom}
  }

  type Subject {${LOOKUP_FIELDS.Subject}
  }

  type Choice {
    value: Int!
    nameTh: String!
    nameEn: String!
  }

  type Lookups {
    terms: [Term!]!
    currentTerm: Term
    academicYears: [Int!]!
    semesters: [Choice!]!
    gradeLevels: [Choice!]!
    daysOfWeek: [Choice!]!
    curricula: [NamedItem!]!
    branches: [NamedItem!]!
    subjectGroups: [SubjectGroup!]!
    teachers: [Teacher!]!
    classrooms: [Classroom!]!
    subjects: [Subject!]!
  }

  extend type Query {
    "Every option list the forms and filters need, in one call"
    lookups: Lookups!
  }
`;
