import { Router } from 'express';
import * as lookups from '../controllers/lookup.controller';
import * as schedule from '../controllers/schedule.controller';
import { graphqlHandler } from '../graphql';
import { authenticate } from '../middleware/auth';
import authRoutes from './auth.routes';
import evaluationRoutes from './evaluations.routes';
import masterDataRoutes from './masterData.routes';
import sectionRoutes from './sections.routes';
import userRoutes from './users.routes';

const api = Router();

api.use('/auth', authRoutes);
api.use('/users', userRoutes);
api.get('/lookups', authenticate, lookups.all);
api.use('/master-data', masterDataRoutes);
api.get('/schedule', authenticate, schedule.timetable);
api.use('/sections', sectionRoutes);
api.use('/evaluations', evaluationRoutes);

// One endpoint carries every query and mutation. It sits behind the same access-token check as the
// REST routes, so no operation, introspection included, is served to an anonymous caller.
api.use('/graphql', authenticate, graphqlHandler);

export default api;
