import { Router } from 'express';
import { ProfileController } from './profile.controller.js';
import { validateRequest } from '../../shared/validation/index.js';
import { UpdateProfileValidationSchema } from './profile.validation.js';
import { auth, uploadProfileImage } from '../../shared/middleware/index.js';

const router = Router();

router.get('/me', auth(), ProfileController.getMyProfile);

router.put(
  '/me/avatar',
  auth(),
  uploadProfileImage.single('image'),
  ProfileController.uploadMyAvatar
);

router.delete('/me/avatar', auth(), ProfileController.removeMyAvatar);

router.patch(
  '/me',
  auth(),
  validateRequest(UpdateProfileValidationSchema),
  ProfileController.updateMyProfile
);

export const ProfileRoutes = router;
