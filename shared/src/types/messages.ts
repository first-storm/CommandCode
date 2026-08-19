import { z } from "zod";

// Message roles
export const messageRoleSchema = z.enum(["system", "user", "assistant", "tool"]);
export type MessageRole = z.infer<typeof messageRoleSchema>;

// Content Part schemas
export const textPartSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
});
export type TextPart = z.infer<typeof textPartSchema>;

export const reasoningPartSchema = z.object({
  type: z.literal("reasoning"),
  text: z.string(),
});
export type ReasoningPart = z.infer<typeof reasoningPartSchema>;

export const imagePartSchema = z.object({
  type: z.literal("image"),
  image: z.string(),
  mediaType: z.string().optional(),
});
export type ImagePart = z.infer<typeof imagePartSchema>;

export const toolCallPartSchema = z.object({
  type: z.literal("tool-call"),
  toolCallId: z.string(),
  toolName: z.string(),
  input: z.record(z.string(), z.any()).default({}),
  providerExecuted: z.boolean().optional(),
});
export type ToolCallPart = z.infer<typeof toolCallPartSchema>;

export const toolResultOutputSchema = z.object({
  type: z.enum(["text", "error-text"]),
  value: z.string(),
});
export type ToolResultOutput = z.infer<typeof toolResultOutputSchema>;

export const toolResultPartSchema = z.object({
  type: z.literal("tool-result"),
  toolCallId: z.string(),
  toolName: z.string(),
  output: toolResultOutputSchema,
  providerExecuted: z.boolean().optional(),
});
export type ToolResultPart = z.infer<typeof toolResultPartSchema>;

export const contentPartSchema = z.discriminatedUnion("type", [
  textPartSchema,
  reasoningPartSchema,
  imagePartSchema,
  toolCallPartSchema,
  toolResultPartSchema,
]);
export type ContentPart = z.infer<typeof contentPartSchema>;

// Assistant-specific and User-specific parts
export type AssistantPart = TextPart | ReasoningPart | ToolCallPart;
export type UserPart = TextPart | ImagePart;

// Unified Chat / LLM message schema
export const chatMessageSchema = z.object({
  id: z.string().optional(),
  role: messageRoleSchema,
  content: z.union([z.string(), z.array(z.any())]),
  name: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  timestamp: z.union([z.string(), z.date()]).optional(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type LLMMessage = ChatMessage;

// Usage metrics for message generation
export const messageUsageMetricsSchema = z.object({
  inputTokens: z.number().default(0),
  outputTokens: z.number().default(0),
  totalTokens: z.number().default(0),
  cacheReadInputTokens: z.number().optional(),
  cacheCreationInputTokens: z.number().optional(),
  cacheCost: z.number().optional(),
  cacheSavings: z.number().optional(),
  inputCost: z.number().optional(),
  outputCost: z.number().optional(),
  totalCost: z.number().optional(),
});
export type MessageUsageMetrics = z.infer<typeof messageUsageMetricsSchema>;
export type UsageMetrics = MessageUsageMetrics;

// Streaming chunk schemas
export const streamChunkTypeSchema = z.enum([
  "text-delta",
  "reasoning-delta",
  "tool-call-start",
  "tool-call-delta",
  "tool-call-end",
  "usage",
  "finish",
  "error",
]);
export type StreamChunkType = z.infer<typeof streamChunkTypeSchema>;

export const streamChunkSchema = z.object({
  type: streamChunkTypeSchema,
  delta: z.string().optional(),
  toolCallId: z.string().optional(),
  toolName: z.string().optional(),
  inputDelta: z.string().optional(),
  usage: messageUsageMetricsSchema.optional(),
  finishReason: z.string().optional(),
  error: z.string().optional(),
});
export type StreamChunk = z.infer<typeof streamChunkSchema>;

// Parsed model identifier schema
export const modelStringParsedSchema = z.object({
  provider: z.string(),
  modelId: z.string(),
});
export type ModelStringParsed = z.infer<typeof modelStringParsedSchema>;

/**
 * Parses a model string into provider and model identifier.
 * Format: "provider:modelId" -> { provider, modelId }
 * Format: "modelId" -> { provider: "anthropic", modelId }
 */
export function parseModelString(modelString: string): {
  provider: string;
  modelId: string;
} {
  if (modelString.includes(":")) {
    const idx = modelString.indexOf(":");
    return {
      provider: modelString.slice(0, idx),
      modelId: modelString.slice(idx + 1),
    };
  }
  return {
    provider: "anthropic",
    modelId: modelString,
  };
}

// Legacy compatibility export
export function Bs(): void {}
