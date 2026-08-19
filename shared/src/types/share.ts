import { z } from "zod";

// Short ID regex (8 hex characters)
export const shortIdRegex = /^[a-f0-9]{8}$/;

// Share message metadata usage
export const shareMessageUsageSchema = z.object({
  inputTokens: z.number(),
  outputTokens: z.number(),
  totalTokens: z.number(),
  cacheReadTokens: z.number().optional(),
  cacheWriteTokens: z.number().optional(),
  estimatedCost: z.number().optional(),
});
export type ShareMessageUsage = z.infer<typeof shareMessageUsageSchema>;

// Share message context
export const shareMessageContextSchema = z.object({
  sessionId: z.string().optional(),
  threadId: z.string().optional(),
  userId: z.string().optional(),
});
export type ShareMessageContext = z.infer<typeof shareMessageContextSchema>;

// Hook contexts
export const shareHookContextSchema = z.object({
  preToolUse: z.string().optional(),
  postToolUse: z.string().optional(),
});
export type ShareHookContext = z.infer<typeof shareHookContextSchema>;

// Message meta schema
export const shareMessageMetaSchema = z.object({
  messageId: z.string().optional(),
  timestamp: z.string(),
  model: z.string().optional(),
  duration: z.number().optional(),
  usage: shareMessageUsageSchema.optional(),
  source: z.string().optional(),
  context: shareMessageContextSchema.optional(),
  highlight: z.boolean().optional(),
  isSummary: z.boolean().optional(),
  isAutomated: z.boolean().optional(),
  isMeta: z.boolean().optional(),
  hookContexts: z.record(z.string(), shareHookContextSchema).optional(),
});
export type ShareMessageMeta = z.infer<typeof shareMessageMetaSchema>;

// Share message schema
export const shareMessageSchema = z.object({
  message: z.any(),
  meta: shareMessageMetaSchema,
});
export type ShareMessage = z.infer<typeof shareMessageSchema>;

// Share session requests & responses
export const createShareRequestSchema = z.object({
  sessionId: z.string().uuid("sessionId must be a UUID"),
  messages: z.array(z.any()).optional(),
});
export type CreateShareRequest = z.infer<typeof createShareRequestSchema>;

export const createShareResponseSchema = z.object({
  secret: z.string(),
  url: z.string(),
});
export type CreateShareResponse = z.infer<typeof createShareResponseSchema>;

export const deleteShareRequestSchema = z.object({
  sessionId: z.string().uuid("sessionId must be a UUID"),
  secret: z.string(),
});
export type DeleteShareRequest = z.infer<typeof deleteShareRequestSchema>;

export const shareDataSchema = z.object({
  sessionId: z.string(),
  secret: z.string(),
  key: z.string(),
  content: z.any(),
});
export type ShareData = z.infer<typeof shareDataSchema>;

export const appendShareMessageSchema = z.object({
  sessionId: z.string().uuid("sessionId must be a UUID"),
  secret: z.string(),
  message: z.any(),
});
export type AppendShareMessage = z.infer<typeof appendShareMessageSchema>;

export const shareShortIdSchema = z.object({
  shortId: z.string().regex(shortIdRegex, "Invalid shortId"),
});
export type ShareShortId = z.infer<typeof shareShortIdSchema>;

export const sharedSessionDataSchema = z.object({
  info: z.any().optional(),
  messages: z.array(z.any()),
});
export type SharedSessionData = z.infer<typeof sharedSessionDataSchema>;

// Permissions & Visibility
export const sharePermissionSchema = z.enum([
  "public",
  "unlisted",
  "private",
  "organization",
]);
export type SharePermission = z.infer<typeof sharePermissionSchema>;

export const shareAccessLevelSchema = z.enum([
  "read",
  "comment",
  "fork",
  "admin",
]);
export type ShareAccessLevel = z.infer<typeof shareAccessLevelSchema>;

// Public View URL payload
export const publicShareViewSchema = z.object({
  shortId: z.string(),
  url: z.string().url(),
  publicUrl: z.string().url(),
  title: z.string().optional(),
  createdAt: z.string(),
  permission: sharePermissionSchema.default("public"),
  sessionData: sharedSessionDataSchema.optional(),
});
export type PublicShareView = z.infer<typeof publicShareViewSchema>;

// Legacy compatibility exports
export const Ls = shareMessageMetaSchema;
export const Ds = shortIdRegex;
export function Us() {}
