import { MasterDataKind } from '../types/masterData.types';
import { LOOKUP_FIELDS } from './typeDefs/lookup';

export interface MasterDataGraphql {
  kind: MasterDataKind;
  // Base name of the generated types: <type>Record, <type>RecordPage, <type>Input
  type: string;
  list: string;
  one: string;
  fields: string;
  input: string;
}

const NAMED_INPUT = `
    code: String!
    nameTh: String!
    nameEn: String!`;

// One entry per kind; the schema, the resolvers and the REST routes all cover the same seven
export const MASTER_DATA_GRAPHQL: MasterDataGraphql[] = [
  {
    kind: 'subjects',
    type: 'Subject',
    list: 'subjects',
    one: 'subject',
    fields: LOOKUP_FIELDS.Subject,
    input: `
    codeTh: String!
    codeEn: String!
    nameTh: String!
    nameEn: String!
    credits: Int!
    "Lecture-lab-self study hours per week, e.g. 3-0-6"
    creditPattern: String
    curriculumId: Int!
    branchId: Int!
    subjectGroupId: Int!`,
  },
  {
    kind: 'subject-groups',
    type: 'SubjectGroup',
    list: 'subjectGroups',
    one: 'subjectGroup',
    fields: LOOKUP_FIELDS.SubjectGroup,
    input: `${NAMED_INPUT}
    "Hex colour such as #1D4F91; tints the group on the timetable"
    color: String!`,
  },
  {
    kind: 'curricula',
    type: 'Curriculum',
    list: 'curricula',
    one: 'curriculum',
    fields: LOOKUP_FIELDS.NamedItem,
    input: NAMED_INPUT,
  },
  {
    kind: 'branches',
    type: 'Branch',
    list: 'branches',
    one: 'branch',
    fields: LOOKUP_FIELDS.NamedItem,
    input: NAMED_INPUT,
  },
  {
    kind: 'classrooms',
    type: 'Classroom',
    list: 'classrooms',
    one: 'classroom',
    fields: LOOKUP_FIELDS.Classroom,
    input: `${NAMED_INPUT}
    buildingTh: String
    buildingEn: String
    capacity: Int!
    roomType: RoomType!`,
  },
  {
    kind: 'teachers',
    type: 'Teacher',
    list: 'teachers',
    one: 'teacher',
    fields: LOOKUP_FIELDS.Teacher,
    input: `
    code: String!
    titleTh: String
    titleEn: String
    firstNameTh: String!
    lastNameTh: String!
    firstNameEn: String!
    lastNameEn: String!
    email: String
    maxWeeklyHours: Int!`,
  },
  {
    kind: 'terms',
    type: 'Term',
    list: 'terms',
    one: 'term',
    fields: LOOKUP_FIELDS.Term,
    input: `
    academicYear: Int!
    semester: Int!
    "YYYY-MM-DD"
    startDate: String
    "YYYY-MM-DD, not before startDate"
    endDate: String
    "Makes this the current term; the previous current term steps down"
    isCurrent: Boolean`,
  },
];
