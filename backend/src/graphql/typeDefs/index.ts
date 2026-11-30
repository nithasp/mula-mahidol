import { evaluationTypeDefs } from './evaluation';
import { lookupTypeDefs } from './lookup';
import { masterDataTypeDefs } from './masterData';
import { scheduleTypeDefs } from './schedule';
import { sectionTypeDefs } from './section';
import { userTypeDefs } from './user';

const baseTypeDefs = `#graphql
  "An instant in ISO 8601 form"
  scalar DateTime

  type Query {
    "Liveness check that needs no data"
    ping: String!
  }

  type Mutation {
    _noop: Boolean
  }
`;

export const typeDefs = [
  baseTypeDefs,
  userTypeDefs,
  lookupTypeDefs,
  masterDataTypeDefs,
  sectionTypeDefs,
  scheduleTypeDefs,
  evaluationTypeDefs,
];
