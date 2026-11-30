import 'express-serve-static-core';
import { PublicUser, UserRole } from './user.types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: { userId: number; role: UserRole };
    currentUser?: PublicUser;
  }
}
