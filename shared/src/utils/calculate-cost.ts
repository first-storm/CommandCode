import { MODEL_PRICING, ModelPricing } from "../constants.ts";

export interface TokenUsageParams {
  tokensIn?: number;
  tokensOut?: number;
  cacheReadInputTokens?: number;
  cacheCreationInputTokens?: number;
  ephemeral5mTokens?: number;
  ephemeral1hTokens?: number;
}

export interface CalculatedCost {
  inputCost: number;
  outputCost: number;
  cacheCost: number;
  cacheSavings: number;
  totalCost: number;
}

export function findModelPricing(
  modelId: string,
  provider?: string,
): ModelPricing | null {
  const normalizedId = modelId.toLowerCase();
  for (const [providerKey, models] of Object.entries(MODEL_PRICING)) {
    if (provider && providerKey !== provider) {
      continue;
    }
    const found = models.find(
      (m) =>
        m.id.toLowerCase() === normalizedId ||
        m.id.toLowerCase() === `${providerKey}:${normalizedId}` ||
        m.id.toLowerCase().endsWith(`:${normalizedId}`),
    );
    if (found) {
      return found;
    }
  }
  return null;
}

export function calculateCost({
  usage,
  modelId,
  provider,
}: {
  usage: TokenUsageParams;
  modelId: string;
  provider?: string;
}): CalculatedCost {
  const pricing = findModelPricing(modelId, provider);
  const tokensIn = usage.tokensIn ?? 0;
  const tokensOut = usage.tokensOut ?? 0;
  const cacheReadTokens = usage.cacheReadInputTokens ?? 0;
  const cacheCreationTokens = usage.cacheCreationInputTokens ?? 0;
  const ephemeral5mTokens = usage.ephemeral5mTokens ?? cacheCreationTokens;
  const ephemeral1hTokens = usage.ephemeral1hTokens ?? 0;

  if (!pricing) {
    return {
      inputCost: 0,
      outputCost: 0,
      cacheCost: 0,
      cacheSavings: 0,
      totalCost: 0,
    };
  }

  const promptRate = pricing.promptCost / 1_000_000;
  const completionRate = pricing.completionCost / 1_000_000;
  const cacheReadRate = pricing.cacheHitCost / 1_000_000;
  const cacheWrite5mRate =
    (pricing.cacheWrite5mCost || pricing.promptCost * 1.25) / 1_000_000;
  const cacheWrite1hRate =
    (pricing.cacheWrite1hCost || pricing.promptCost * 2) / 1_000_000;

  const inputCost = tokensIn * promptRate;
  const outputCost = tokensOut * completionRate;
  const cacheReadCost = cacheReadTokens * cacheReadRate;
  const cacheWriteCost =
    ephemeral5mTokens * cacheWrite5mRate + ephemeral1hTokens * cacheWrite1hRate;

  const cacheCost = cacheReadCost + cacheWriteCost;
  const baselineCacheReadCost = cacheReadTokens * promptRate;
  const cacheSavings = Math.max(0, baselineCacheReadCost - cacheReadCost);
  const totalCost = inputCost + outputCost + cacheCost;

  return {
    inputCost: Number(inputCost.toFixed(6)),
    outputCost: Number(outputCost.toFixed(6)),
    cacheCost: Number(cacheCost.toFixed(6)),
    cacheSavings: Number(cacheSavings.toFixed(6)),
    totalCost: Number(totalCost.toFixed(6)),
  };
}

export function calculateUsageTokens(usage: TokenUsageParams): {
  tokensIn: number;
  tokensOut: number;
  tokensTotal: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
} {
  const tokensIn = usage.tokensIn ?? 0;
  const tokensOut = usage.tokensOut ?? 0;
  const cacheReadInputTokens = usage.cacheReadInputTokens ?? 0;
  const cacheCreationInputTokens = usage.cacheCreationInputTokens ?? 0;
  const tokensTotal =
    tokensIn + tokensOut + cacheReadInputTokens + cacheCreationInputTokens;

  return {
    tokensIn,
    tokensOut,
    tokensTotal,
    cacheReadInputTokens,
    cacheCreationInputTokens,
  };
}

// Backward-compatible alias export & no-op initializer
export function Hf(): void {}
