import { scheduleInputSchema, sectionInputSchema, sectionListSchema } from '../../schemas/section.schema';
import { scheduleService, sectionService } from '../../services';
import { GraphQLContext } from '../../types/graphql.types';
import { parse } from '../../utils/validation';
import { withoutNulls } from './args';

interface SectionsArgs {
  filter?: Record<string, unknown> | null;
  sort?: string;
  page?: number;
  limit?: number;
}

function sectionInput(input: Record<string, unknown>) {
  const { autoClassGroup, ...rest } = input;
  return parse(sectionInputSchema, autoClassGroup === null ? rest : { ...rest, autoClassGroup });
}

export const sectionResolvers = {
  Query: {
    sections: (_parent: unknown, args: SectionsArgs) => {
      const { scheduled, ...rest } = withoutNulls(args.filter);
      const { page, limit, sort, ...filter } = parse(sectionListSchema, {
        ...rest,
        sort: args.sort,
        page: args.page,
        limit: args.limit,
      });
      return sectionService.list(
        { ...filter, scheduled: typeof scheduled === 'boolean' ? scheduled : undefined },
        sort,
        { page, limit },
      );
    },
    section: (_parent: unknown, args: { id: number }) => sectionService.get(args.id),
  },
  Mutation: {
    createSection: (_parent: unknown, args: { input: Record<string, unknown> }, { user }: GraphQLContext) =>
      sectionService.create(user, sectionInput(args.input)),

    updateSection: (
      _parent: unknown,
      args: { id: number; input: Record<string, unknown> },
      { user }: GraphQLContext,
    ) => sectionService.update(user, args.id, sectionInput(args.input)),

    deleteSection: async (_parent: unknown, args: { id: number }, { user }: GraphQLContext) => {
      await sectionService.remove(user, args.id);
      return true;
    },

    assignSchedule: (
      _parent: unknown,
      args: { sectionId: number; input: Record<string, unknown> },
      { user }: GraphQLContext,
    ) => scheduleService.assign(user, args.sectionId, parse(scheduleInputSchema, withoutNulls(args.input))),

    clearSchedule: (_parent: unknown, args: { sectionId: number }, { user }: GraphQLContext) =>
      scheduleService.clear(user, args.sectionId),
  },
};
