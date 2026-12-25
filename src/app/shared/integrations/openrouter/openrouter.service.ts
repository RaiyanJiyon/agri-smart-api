import { Buffer } from 'node:buffer';
import { config } from '../../config/index.js';
import type {
  OpenRouterChatInput,
  OpenRouterChatOutput,
  OpenRouterCropRecommendationInput,
  OpenRouterCropRecommendationOutput,
  OpenRouterDiseaseDetectionInput,
  OpenRouterDiseaseDetectionOutput,
} from './openrouter.interface.js';
import {
  openRouterChatResponseSchema,
  openRouterCropRecommendationResponseSchema,
  openRouterDiseaseDetectionResponseSchema,
} from './openrouter.validation.js';
import { getOpenRouterUsage, parseJsonResponse } from './openrouter.utils.js';

const OPENROUTER_CHAT_COMPLETIONS_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_DISEASE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_DISEASE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content:
    string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];
}

interface OpenRouterCompletion {
  choices?: {
    message?: {
      content?: string | null;
    };
  }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
  };
}

const complete = async (messages: OpenRouterMessage[]): Promise<OpenRouterCompletion> => {
  const response = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.AI.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'X-Title': 'AgriSmart',
    },
    body: JSON.stringify({
      model: config.AI.OPENROUTER_MODEL,
      messages,
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(60_000),
  });

  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const errorMessage =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'object' &&
      payload.error !== null &&
      'message' in payload.error &&
      typeof payload.error.message === 'string'
        ? payload.error.message
        : response.statusText;

    throw new Error(
      `OpenRouter request failed (${response.status}): ${errorMessage || 'Unknown provider error.'}`
    );
  }

  return payload as OpenRouterCompletion;
};

const getResponseContent = (response: OpenRouterCompletion): string => {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('OpenRouter returned an empty response.');
  }
  return content;
};

const fetchImageAsDataUrl = async (imageUrl: string): Promise<string> => {
  const response = await fetch(imageUrl, {
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Could not retrieve crop image from storage (${response.status}).`);
  }

  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType || !ALLOWED_DISEASE_IMAGE_TYPES.has(contentType)) {
    throw new Error('Stored crop image has an unsupported content type.');
  }

  const image = Buffer.from(await response.arrayBuffer());
  if (image.byteLength > MAX_DISEASE_IMAGE_BYTES) {
    throw new Error('Stored crop image exceeds the 5 MiB limit.');
  }

  return `data:${contentType};base64,${image.toString('base64')}`;
};

const generateCropRecommendation = async (
  input: OpenRouterCropRecommendationInput
): Promise<OpenRouterCropRecommendationOutput> => {
  const prompt = `
You are an agricultural crop recommendation assistant.

Analyze the agricultural information provided below and recommend suitable crops.

Agricultural input parameters:
${JSON.stringify(input.inputParameters, null, 2)}

Return a JSON object with exactly these fields:
{
  "recommendedCrops": ["crop name"],
  "explanation": "clear explanation",
  "confidence": 0.0
}

Rules:
- Recommend crops appropriate for the provided information.
- Explain why the crops are suitable.
- Do not invent measurements that were not provided.
- If the information is insufficient for a confident recommendation, explain the limitation.
- confidence must be between 0 and 1.
- Return JSON only.
`;

  const response = await complete([{ role: 'user', content: prompt }]);
  const parsedResponse = parseJsonResponse(getResponseContent(response));
  const result = openRouterCropRecommendationResponseSchema.parse(parsedResponse);

  return { ...result, usage: getOpenRouterUsage(response.usage) };
};

const generateDiseaseDetection = async (
  input: OpenRouterDiseaseDetectionInput
): Promise<OpenRouterDiseaseDetectionOutput> => {
  // Some OpenRouter providers accept image data URLs but reject remotely hosted image URLs.
  const imageDataUrl = await fetchImageAsDataUrl(input.imageUrl);
  const prompt = `
You are an agricultural plant disease detection assistant.

Analyze the provided plant image and identify the most likely disease, condition, or health issue visible in the plant.

Return a JSON object with exactly these fields:
{
  "disease": "disease name",
  "explanation": "clear explanation of the visible symptoms and why they indicate this condition",
  "recommendedActions": ["action 1", "action 2", "action 3"],
  "confidence": 0.0
}

Rules:
- Analyze only what can reasonably be inferred from the provided image.
- Do not invent symptoms that are not visible.
- If the image is unclear or insufficient for reliable identification, say so in the explanation.
- If the plant appears healthy, clearly indicate that.
- recommendedActions must contain practical general actions.
- Do not claim certainty when the image does not support certainty.
- confidence must be between 0 and 1.
- Return JSON only.
`;

  const response = await complete([
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageDataUrl } },
      ],
    },
  ]);
  const parsedResponse = parseJsonResponse(getResponseContent(response));
  const result = openRouterDiseaseDetectionResponseSchema.parse(parsedResponse);

  return { ...result, usage: getOpenRouterUsage(response.usage) };
};

const generateChatResponse = async (input: OpenRouterChatInput): Promise<OpenRouterChatOutput> => {
  const messages: OpenRouterMessage[] = [
    {
      role: 'system',
      content: `
You are an agricultural chat assistant.

Respond to the user's message in a helpful and informative way.

Return a JSON object with exactly this field:
{
  "message": "your response text here"
}

Rules:
- Provide useful agricultural information.
- If the user says thank you, expresses gratitude, or uses casual greetings, reply politely and concisely without repeating previous lists or data.
- Use the conversation history to understand context.
- Do not invent measurements or facts that were not provided.
- If the available information is insufficient, clearly say so.
- Do not claim certainty when the available information does not support it.
- Return JSON only.
      `.trim(),
    },
    ...input.conversationHistory,
    { role: 'user', content: input.message },
  ];

  const response = await complete(messages);
  const parsedResponse = parseJsonResponse(getResponseContent(response));
  const result = openRouterChatResponseSchema.parse(parsedResponse);

  return { ...result, usage: getOpenRouterUsage(response.usage) };
};

export const OpenRouterService = {
  generateCropRecommendation,
  generateDiseaseDetection,
  generateChatResponse,
};
