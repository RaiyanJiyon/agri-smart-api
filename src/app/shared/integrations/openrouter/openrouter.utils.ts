export const getOpenRouterUsage = (
  usage:
    | {
        prompt_tokens?: number | undefined;
        completion_tokens?: number | undefined;
        total_tokens?: number | undefined;
      }
    | undefined
) => ({
  promptTokens: Number(usage?.prompt_tokens ?? 0),
  completionTokens: Number(usage?.completion_tokens ?? 0),
  totalTokens: Number(usage?.total_tokens ?? 0),
});

export const parseJsonResponse = (content: string): unknown => {
  const cleanedContent = content.replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1').trim();

  return JSON.parse(cleanedContent) as unknown;
};
