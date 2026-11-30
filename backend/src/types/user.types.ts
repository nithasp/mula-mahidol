export const USER_ROLES = ['admin', 'staff', 'teacher'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const REGISTRABLE_ROLES = ['staff', 'teacher'] as const;

export type RegistrableRole = (typeof REGISTRABLE_ROLES)[number];

export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  role: UserRole;
  teacherId: number | null;
  avatarKey: string | null;
}

// Never sent to a client: it carries the password hash
export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface NewUserRow {
  firstName: string;
  lastName: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  teacherId: number | null;
}

export interface UserRegistration {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface AccountUpsert {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  teacherId: number | null;
}

export interface ProfileUpdate {
  firstName: string;
  lastName: string;
}

export interface UserPermissions {
  manageSections: boolean;
  reviewEvaluations: boolean;
  gradeAllSections: boolean;
  manageMasterData: boolean;
}

export interface AuthUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  name: string;
  role: UserRole;
  teacherId: number | null;
  avatarUrl: string | null;
  isDemo: boolean;
  permissions: UserPermissions;
}
