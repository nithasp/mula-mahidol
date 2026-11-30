import { MASTER_DATA_GRAPHQL } from '../masterDataKinds';

const typesOf = ({ type, fields, input }: (typeof MASTER_DATA_GRAPHQL)[number]): string => `
  type ${type}Record {${fields}
    "How many other records refer to this one; only an unused record can be deleted"
    usageCount: Int!
  }

  type ${type}RecordPage {
    data: [${type}Record!]!
    totalItems: Int!
    totalPages: Int!
    page: Int!
    limit: Int!
  }

  input ${type}Input {${input}
  }
`;

const queriesOf = ({ type, list, one }: (typeof MASTER_DATA_GRAPHQL)[number]): string => `
    "Master data: matches code and name in either language"
    ${list}(search: String, page: Int = 1, limit: Int = 10): ${type}RecordPage!
    ${one}(id: Int!): ${type}Record!`;

const mutationsOf = ({ type }: (typeof MASTER_DATA_GRAPHQL)[number]): string => `
    "Officers only"
    create${type}(input: ${type}Input!): ${type}Record!
    "Officers only"
    update${type}(id: Int!, input: ${type}Input!): ${type}Record!
    "Officers only; refused with CONFLICT while other records still refer to it"
    delete${type}(id: Int!): Boolean!`;

export const masterDataTypeDefs = `#graphql
  ${MASTER_DATA_GRAPHQL.map(typesOf).join('')}
  extend type Query {${MASTER_DATA_GRAPHQL.map(queriesOf).join('')}
  }

  extend type Mutation {${MASTER_DATA_GRAPHQL.map(mutationsOf).join('')}
  }
`;
