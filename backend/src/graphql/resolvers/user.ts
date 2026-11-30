import { profileSchema } from '../../schemas/auth.schema';
import { userService } from '../../services';
import { toAuthUser } from '../../services/user.service';
import { GraphQLContext } from '../../types/graphql.types';
import { parse } from '../../utils/validation';

export const userResolvers = {
  Query: {
    me: (_parent: unknown, _args: unknown, { user }: GraphQLContext) => toAuthUser(user),
  },
  Mutation: {
    updateProfile: async (_parent: unknown, args: { input: unknown }, { user }: GraphQLContext) =>
      toAuthUser(await userService.updateProfile(user, parse(profileSchema, args.input))),
  },
};
