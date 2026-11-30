import { Request } from 'express';
import { PublicUser } from './user.types';

export interface GraphQLContext {
  user: PublicUser;
  req: Request;
}

export interface SampleOperation {
  name: string;
  folder: 'Account' | 'Lookups' | 'Master data' | 'Sections' | 'Timetable' | 'Evaluations';
  query: string;
  variables?: Record<string, unknown>;
  pinned?: boolean;
}
