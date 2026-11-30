import { Section } from '../types/section.types';
import { PublicUser, UserPermissions } from '../types/user.types';
import { forbidden } from '../utils/errors';

type Actor = Pick<PublicUser, 'role' | 'teacherId'>;

// Academic officers (staff) and admins run the timetable and review grades; a teacher only grades
// the sections they teach. The role is always the one read from the database for this request.
export const isOfficer = (user: Actor): boolean => user.role === 'admin' || user.role === 'staff';

export const permissionsOf = (user: Actor): UserPermissions => ({
  manageSections: isOfficer(user),
  reviewEvaluations: isOfficer(user),
  gradeAllSections: isOfficer(user),
  manageMasterData: isOfficer(user),
});

export function requireOfficer(
  user: Actor,
  message = 'Only academic officers can change subjects and the timetable',
): void {
  if (!isOfficer(user)) throw forbidden(message);
}

export const teachesSection = (user: Actor, section: Pick<Section, 'teacher'>): boolean =>
  user.teacherId !== null && user.teacherId === section.teacher.id;

export const canGrade = (user: Actor, section: Pick<Section, 'teacher'>): boolean =>
  isOfficer(user) || teachesSection(user, section);

// A teacher's list is scoped to their own sections; one without a linked instructor sees none
export const gradingScopeOf = (user: Actor): number | null =>
  isOfficer(user) ? null : (user.teacherId ?? -1);
