import { DateTimeScalar } from '../scalars';
import { evaluationResolvers } from './evaluation';
import { lookupResolvers } from './lookup';
import { masterDataResolvers } from './masterData';
import { scheduleResolvers } from './schedule';
import { sectionResolvers } from './section';
import { userResolvers } from './user';

export const resolvers = {
  DateTime: DateTimeScalar,
  Query: {
    ping: () => 'pong',
    ...userResolvers.Query,
    ...lookupResolvers.Query,
    ...masterDataResolvers.Query,
    ...sectionResolvers.Query,
    ...scheduleResolvers.Query,
    ...evaluationResolvers.Query,
  },
  Mutation: {
    _noop: () => null,
    ...userResolvers.Mutation,
    ...masterDataResolvers.Mutation,
    ...sectionResolvers.Mutation,
    ...evaluationResolvers.Mutation,
  },
};
