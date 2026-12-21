import { z } from 'zod';

export const openRouterCropRecommendationResponseSchema = z.object({
  recommendedCrops: z.array(z.string().min(1)),
  explanation: z.string().min(1),
  confidence: z.number().min(0).max(1).nullable(),
});

export const openRouterDiseaseDetectionResponseSchema = z.object({
  disease: z.string().min(1),
  explanation: z.string().min(1),
  recommendedActions: z.array(z.string()),
  confidence: z.number().min(0).max(1).nullable(),
});

export const openRouterChatResponseSchema = z.object({
  message: z.string().min(1),
});
