import { Router } from 'express';
import * as profile from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth';
import { avatarUpload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.patch('/me', profile.updateMe);
router.put('/me/avatar', avatarUpload, profile.uploadAvatar);
router.delete('/me/avatar', profile.removeAvatar);
router.get('/:id/avatar', profile.avatar);

export default router;
