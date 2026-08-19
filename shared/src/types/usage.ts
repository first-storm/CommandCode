import { z } from "zod";

// Usage enums
export const usageStatusSchema = z.enum([
  "in_progress",
  "completed",
  "failed",
  "pending",
]);
export type UsageStatus = z.infer<typeof usageStatusSchema>;

export const usageTypeSchema = z.enum(["api", "oauth"]);
export type UsageType = z.infer<typeof usageTypeSchema>;

export const usageModeSchema = z.enum([
  "agent",
  "learning",
  "custom-agent",
  "custom-agent-create",
  "title-gen",
  "tool-desc",
  "compact",
  "api",
]);
export type UsageMode = z.infer<typeof usageModeSchema>;

export const modelCategorySchema = z.enum(["premium", "opensource"]);
export type ModelCategory = z.infer<typeof modelCategorySchema>;

// Cache token creation breakdown
export const cacheCreationSchema = z.object({
  ephemeral_5m_input_tokens: z.number().optional(),
  ephemeral_1h_input_tokens: z.number().optional(),
});
export type CacheCreation = z.infer<typeof cacheCreationSchema>;

// Token consumption metrics
export const tokenUsageSchema = z.object({
  tokensIn: z.number().min(0),
  tokensOut: z.number().min(0),
  tokensTotal: z.number().min(0),
  cacheReadInputTokens: z.number().min(0).optional(),
  cacheCreationInputTokens: z.number().min(0).optional(),
  cacheSavings: z.number().optional(),
});
export type TokenUsage = z.infer<typeof tokenUsageSchema>;

// Cost metrics
export const costMetricsSchema = z.object({
  inputCost: z.number().min(0),
  outputCost: z.number().min(0),
  totalCost: z.number().min(0),
  cacheCost: z.number().min(0).optional(),
  creditsTotal: z.number().min(0),
});
export type CostMetrics = z.infer<typeof costMetricsSchema>;

// Individual Usage tracking metric record
export const usageMetricSchema = z.object({
  id: z.string().uuid().optional(),
  type: usageTypeSchema.default("api"),
  orgId: z.string().nullable().optional(),
  userId: z.string().min(1),
  traceId: z.string().optional(),
  model: z.string().min(1),
  provider: z.string().default("anthropic"),
  oauthProvider: z.string().nullable().optional(),
  tokensIn: z.number().min(0),
  tokensOut: z.number().min(0),
  tokensTotal: z.number().min(0),
  inputCost: z.number().min(0),
  outputCost: z.number().min(0),
  totalCost: z.number().min(0),
  creditsTotal: z.number().min(0),
  durationTotal: z.number().min(0).optional(),
  mode: usageModeSchema.nullable().optional(),
  cacheCost: z.number().min(0).optional(),
  cacheSavings: z.number().optional(),
  cacheCreation: cacheCreationSchema.nullable().optional(),
  cacheCreationInputTokens: z.number().min(0).nullable().optional(),
  cacheReadInputTokens: z.number().min(0).nullable().optional(),
  threadId: z.string().nullable().optional(),
  messageInId: z.string().nullable().optional(),
  messageOutId: z.string().nullable().optional(),
  cliVersion: z.string().nullable().optional(),
  modelCategory: modelCategorySchema.optional(),
  gatewayRequestId: z.string().nullable().optional(),
  gatewayProvider: z.string().nullable().optional(),
  gatewayCost: z.string().nullable().optional(),
  gatewayRouting: z.record(z.string(), z.unknown()).nullable().optional(),
  createdAt: z.union([z.string(), z.date()]).optional(),
});
export type UsageMetric = z.infer<typeof usageMetricSchema>;
export type UsageRecord = UsageMetric;

// Time-bucketed aggregate metrics
export const usageAggregateSchema = z.object({
  model: z.string(),
  provider: z.string(),
  timeBucket: z.string(),
  requests: z.number(),
  totalCost: z.number(),
  inputCost: z.number(),
  outputCost: z.number(),
  creditsTotal: z.number(),
  cacheCost: z.number(),
  cacheSavings: z.number(),
  tokensIn: z.number(),
  tokensOut: z.number(),
  tokensTotal: z.number(),
  cacheReadInputTokens: z.number(),
  cacheCreationInputTokens: z.number(),
});
export type UsageAggregate = z.infer<typeof usageAggregateSchema>;

// Summary aggregates
export const usageSummarySchema = z.object({
  totalRequests: z.number(),
  totalTokensIn: z.number(),
  totalTokensOut: z.number(),
  totalTokens: z.number(),
  totalCost: z.number(),
  totalCredits: z.number(),
  totalDuration: z.number().optional(),
  totalCacheSavings: z.number().optional(),
  aggregates: z.array(usageAggregateSchema).optional(),
  byModel: z.record(z.string(), z.any()).optional(),
  byProvider: z.record(z.string(), z.any()).optional(),
});
export type UsageSummary = z.infer<typeof usageSummarySchema>;

// Usage query parameters
export const usageQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  orgId: z.string().uuid().nullable().optional(),
  minutes: z.number().int().min(1).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  model: z.string().optional(),
  provider: z.string().optional(),
  mode: usageModeSchema.optional(),
  limit: z.number().int().min(1).max(100).default(50).optional(),
  offset: z.number().int().min(0).optional(),
});
export type UsageQuery = z.infer<typeof usageQuerySchema>;

// API Responses
export const usageSummaryResponseSchema = z.object({
  success: z.boolean(),
  data: usageSummarySchema.optional(),
  error: z.string().optional(),
});
export type UsageSummaryResponse = z.infer<typeof usageSummaryResponseSchema>;

export const usageListResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(usageMetricSchema).optional(),
  hasMore: z.boolean().optional(),
  error: z.string().optional(),
});
export type UsageListResponse = z.infer<typeof usageListResponseSchema>;

export const usageChartsResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(usageAggregateSchema).optional(),
  error: z.string().optional(),
});
export type UsageChartsResponse = z.infer<typeof usageChartsResponseSchema>;

// Legacy compatibility export
export function Nf() {}
