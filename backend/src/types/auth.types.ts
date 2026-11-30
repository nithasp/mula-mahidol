import { PublicUser, UserRole } from './user.types';

export interface AccessTokenPayload {
  userId: number;
  role?: UserRole | undefined;
  name?: string | undefined;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface IssuedSession extends TokenPair {
  user: PublicUser;
}
