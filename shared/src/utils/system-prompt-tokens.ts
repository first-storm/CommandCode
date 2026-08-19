export const TOKEN_ESTIMATION_FACTOR = 3.5;
export const Bf = TOKEN_ESTIMATION_FACTOR;

export function estimateTextTokens(text?: string | null): number {
  if (!text) {
    return 0;
  }
  const charTokens = text.length / TOKEN_ESTIMATION_FACTOR;
  const wordAdjustment = 0.1 * text.split(/\s+/).length;
  return Math.max(0, Math.ceil(charTokens - wordAdjustment));
}

export interface PromptContentBlock {
  type?: string;
  text?: string;
}

export function estimateSystemPromptTokens(
  systemPrompt?: string | null | Array<PromptContentBlock | string>,
): number {
  if (!systemPrompt) {
    return 0;
  }
  if (typeof systemPrompt === "string") {
    return estimateTextTokens(systemPrompt);
  }
  if (Array.isArray(systemPrompt)) {
    return systemPrompt.reduce((acc: number, item) => {
      if (typeof item === "string") {
        return acc + estimateTextTokens(item);
      }
      if (item && typeof item === "object" && typeof item.text === "string") {
        return acc + estimateTextTokens(item.text);
      }
      return acc;
    }, 0);
  }
  return 0;
}

// Backward-compatible alias export & no-op initializer
export function Gf(): void {}
