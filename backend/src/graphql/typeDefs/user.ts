export const userTypeDefs = `#graphql
  enum Role {
    admin
    staff
    teacher
  }

  type Permissions {
    manageSections: Boolean!
    reviewEvaluations: Boolean!
    gradeAllSections: Boolean!
    manageMasterData: Boolean!
  }

  type User {
    id: Int!
    username: String!
    firstName: String!
    lastName: String!
    name: String!
    role: Role!
    teacherId: Int
    "Read through GET /api/v1/users/{id}/avatar with the access token"
    avatarUrl: String
    "True for the shared account that guest entry signs visitors in as"
    isDemo: Boolean!
    permissions: Permissions!
  }

  input ProfileInput {
    firstName: String!
    lastName: String!
  }

  extend type Query {
    "The signed-in account"
    me: User!
  }

  extend type Mutation {
    updateProfile(input: ProfileInput!): User!
  }
`;
