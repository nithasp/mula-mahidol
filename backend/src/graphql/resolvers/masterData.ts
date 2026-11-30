import { MASTER_DATA_INPUT_SCHEMAS, masterDataListSchema } from '../../schemas/masterData.schema';
import { masterDataService } from '../../services';
import { GraphQLContext } from '../../types/graphql.types';
import { parse } from '../../utils/validation';
import { MASTER_DATA_GRAPHQL } from '../masterDataKinds';
import { withoutNulls } from './args';

type Resolver = (parent: unknown, args: never, context: GraphQLContext) => unknown;

interface ListArgs {
  search?: string | null;
  page?: number;
  limit?: number;
}

const Query: Record<string, Resolver> = {};
const Mutation: Record<string, Resolver> = {};

for (const { kind, type, list, one } of MASTER_DATA_GRAPHQL) {
  const input = (value: Record<string, unknown>) =>
    parse(MASTER_DATA_INPUT_SCHEMAS[kind], withoutNulls(value));

  Query[list] = (_parent: unknown, args: ListArgs) =>
    masterDataService.list(kind, parse(masterDataListSchema, withoutNulls({ ...args })));

  Query[one] = (_parent: unknown, args: { id: number }) => masterDataService.get(kind, args.id);

  Mutation[`create${type}`] = (
    _parent: unknown,
    args: { input: Record<string, unknown> },
    { user }: GraphQLContext,
  ) => masterDataService.create(user, kind, input(args.input));

  Mutation[`update${type}`] = (
    _parent: unknown,
    args: { id: number; input: Record<string, unknown> },
    { user }: GraphQLContext,
  ) => masterDataService.update(user, kind, args.id, input(args.input));

  Mutation[`delete${type}`] = async (_parent: unknown, args: { id: number }, { user }: GraphQLContext) => {
    await masterDataService.remove(user, kind, args.id);
    return true;
  };
}

export const masterDataResolvers = { Query, Mutation };
