import type { Types } from 'mongoose';
import { ProfileRepository } from './profile.repository.js';
import { ApiError } from '../../shared/errors/index.js';
import type { UpdateProfileBody } from './profile.interface.js';
import { HTTP_STATUS } from '../../shared/constants/index.js';
import { CloudinaryService } from '../../shared/integrations/storage/cloudinary.service.js';
import { logger } from '../../shared/utils/index.js';

const getMyProfile = async (userId: Types.ObjectId) => {
  const profile = await ProfileRepository.findByUserId(userId);

  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
  }

  return profile;
};

const updateMyProfile = async (userId: Types.ObjectId, payload: UpdateProfileBody) => {
  const profile = await ProfileRepository.updateByUserId(userId, payload);

  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
  }

  return profile;
};

const uploadMyAvatar = async (userId: Types.ObjectId, file: Express.Multer.File) => {
  const currentProfile = await ProfileRepository.findByUserIdWithAvatarPublicId(userId);
  if (!currentProfile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
  }

  const uploadedImage = await CloudinaryService.uploadImage(file.buffer, 'profile-avatars');
  let updatedProfile: Awaited<ReturnType<typeof ProfileRepository.updateByUserId>>;

  try {
    updatedProfile = await ProfileRepository.updateByUserId(userId, {
      avatar: uploadedImage.url,
      avatarPublicId: uploadedImage.publicId!,
    });
    if (!updatedProfile) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
    }
  } catch (error: unknown) {
    if (uploadedImage.publicId) {
      try {
        await CloudinaryService.deleteImage(uploadedImage.publicId);
      } catch (cleanupError: unknown) {
        logger.warn(
          '[ProfileService] Failed to clean up a new avatar after profile update failed.',
          {
            publicId: uploadedImage.publicId,
            error: cleanupError instanceof Error ? cleanupError.message : String(cleanupError),
          }
        );
      }
    }
    throw error;
  }

  if (currentProfile.avatarPublicId) {
    try {
      await CloudinaryService.deleteImage(currentProfile.avatarPublicId);
    } catch (error: unknown) {
      logger.warn(
        '[ProfileService] Failed to delete the previous profile avatar from Cloudinary.',
        {
          publicId: currentProfile.avatarPublicId,
          error: error instanceof Error ? error.message : String(error),
        }
      );
    }
  }

  return ProfileRepository.findByUserId(userId);
};

const removeMyAvatar = async (userId: Types.ObjectId) => {
  const currentProfile = await ProfileRepository.findByUserIdWithAvatarPublicId(userId);
  if (!currentProfile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
  }

  const updatedProfile = await ProfileRepository.clearAvatarByUserId(userId);
  if (!updatedProfile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Profile not found.');
  }

  if (currentProfile.avatarPublicId) {
    try {
      await CloudinaryService.deleteImage(currentProfile.avatarPublicId);
    } catch (error: unknown) {
      logger.warn('[ProfileService] Failed to delete the removed profile avatar from Cloudinary.', {
        publicId: currentProfile.avatarPublicId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return ProfileRepository.findByUserId(userId);
};

export const ProfileService = {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  removeMyAvatar,
};
