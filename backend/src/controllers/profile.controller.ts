import { Request, Response } from 'express';
import { auditAs } from '../middleware/audit';
import { uploadedFile } from '../middleware/upload';
import { profileSchema } from '../schemas/auth.schema';
import { userService } from '../services';
import { toAuthUser } from '../services/user.service';
import { asyncHandler } from '../utils/asyncHandler';
import { currentUser, idParam } from '../utils/request';
import { sendFile, sendSuccess } from '../utils/response';
import { parse } from '../utils/validation';

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const input = parse(profileSchema, req.body);
  const user = await userService.updateProfile(currentUser(req), input);
  auditAs(res, { action: 'UPDATE', event: 'user.profile_updated' });
  sendSuccess(res, toAuthUser(user), 'Profile updated.');
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.setAvatar(currentUser(req), uploadedFile(req));
  auditAs(res, { action: 'UPDATE', event: 'user.avatar_uploaded' });
  sendSuccess(res, toAuthUser(user), 'Profile photo updated.');
});

export const removeAvatar = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.removeAvatar(currentUser(req));
  auditAs(res, { action: 'DELETE', event: 'user.avatar_removed' });
  sendSuccess(res, toAuthUser(user), 'Profile photo removed.');
});

export const avatar = asyncHandler(async (req: Request, res: Response) => {
  sendFile(res, await userService.avatarOf(idParam(req)), 'inline');
});
