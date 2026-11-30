import {
  evaluationFilterSchema,
  evaluationListSchema,
  scoreSaveSchema,
} from '../../schemas/evaluation.schema';
import { evaluationService } from '../../services';
import { GraphQLContext } from '../../types/graphql.types';
import { parse } from '../../utils/validation';
import { withoutNulls } from './args';

interface ScoreArg {
  enrollmentId: number;
  attendance?: number | null;
  assignment?: number | null;
  midterm?: number | null;
  final?: number | null;
}

export const evaluationResolvers = {
  Query: {
    evaluations: (
      _parent: unknown,
      args: { filter?: Record<string, unknown> | null; page?: number; limit?: number },
      { user }: GraphQLContext,
    ) => {
      const { page, limit, ...filter } = parse(evaluationListSchema, {
        ...withoutNulls(args.filter),
        page: args.page,
        limit: args.limit,
      });
      return evaluationService.list(user, filter, { page, limit });
    },

    evaluation: (_parent: unknown, args: { id: number }, { user }: GraphQLContext) =>
      evaluationService.detail(user, args.id),

    evaluationSummary: async (
      _parent: unknown,
      args: { filter?: Record<string, unknown> | null },
      { user }: GraphQLContext,
    ) => {
      const summary = await evaluationService.summary(
        user,
        parse(evaluationFilterSchema, withoutNulls(args.filter)),
      );
      return {
        total: summary.total,
        notStarted: summary.not_started,
        draft: summary.draft,
        submitted: summary.submitted,
        approved: summary.approved,
        returned: summary.returned,
      };
    },
  },
  Mutation: {
    saveEvaluationScores: (
      _parent: unknown,
      args: { id: number; input: { weights?: Record<string, number> | null; scores: ScoreArg[] } },
      { user }: GraphQLContext,
    ) => {
      const input = parse(scoreSaveSchema, {
        ...(args.input.weights ? { weights: args.input.weights } : {}),
        scores: args.input.scores.map((row) => ({
          enrollmentId: row.enrollmentId,
          attendance: row.attendance ?? null,
          assignment: row.assignment ?? null,
          midterm: row.midterm ?? null,
          final: row.final ?? null,
        })),
      });
      return evaluationService.saveScores(user, args.id, input);
    },

    submitEvaluation: (_parent: unknown, args: { id: number }, { user }: GraphQLContext) =>
      evaluationService.submit(user, args.id),

    approveEvaluation: (
      _parent: unknown,
      args: { id: number; comment?: string | null },
      { user }: GraphQLContext,
    ) => evaluationService.review(user, args.id, 'approved', args.comment ?? null),

    returnEvaluation: (_parent: unknown, args: { id: number; comment: string }, { user }: GraphQLContext) =>
      evaluationService.review(user, args.id, 'returned', args.comment),
  },
};
