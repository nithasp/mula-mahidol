export type UserRole = "admin" | "staff" | "teacher";

export interface IUserPermissions {
   manageSections: boolean;
   reviewEvaluations: boolean;
   gradeAllSections: boolean;
   manageMasterData: boolean;
}

export interface IAuthUser {
   id: number;
   username: string;
   firstName: string;
   lastName: string;
   name: string;
   role: UserRole;
   teacherId: number | null;
   avatarUrl: string | null;
   isDemo: boolean;
   permissions: IUserPermissions;
}

export interface IAuthSession {
   user: IAuthUser;
   accessToken: string;
}

export interface IRegisterRequest {
   username: string;
   password: string;
   firstName: string;
   lastName: string;
}
