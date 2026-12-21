import type { CropRecommendationInput } from '../../../modules/crop-recommendations/index.js';

export interface OpenRouterUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface OpenRouterCropRecommendationInput {
  profileId: string;
  inputParameters: CropRecommendationInput;
}

export interface OpenRouterCropRecommendationOutput {
  recommendedCrops: string[];
  explanation: string;
  confidence: number | null;
  usage: OpenRouterUsage;
}

export interface OpenRouterDiseaseDetectionInput {
  imageUrl: string;
}

export interface OpenRouterDiseaseDetectionOutput {
  disease: string;
  explanation: string;
  recommendedActions: string[];
  confidence: number | null;
  usage: OpenRouterUsage;
}

export interface OpenRouterChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface OpenRouterChatInput {
  message: string;
  conversationHistory: OpenRouterChatHistoryMessage[];
}

export interface OpenRouterChatOutput {
  message: string;
  usage: OpenRouterUsage;
}
