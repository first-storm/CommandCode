import { z } from "zod";

// API key permission scopes
export const apiKeyScopeSchema = z.enum([
  "read",
  "write",
  "admin",
  "models",
  "billing",
  "agent",
  "share",
  "orgs",
  "sandbox",
  "*",
]);
export type ApiKeyScope = z.infer<typeof apiKeyScopeSchema>;

// API Key public representation schema
export const apiKeySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  key: z.string(),
  description: z.string().default(""),
  ownerUserId: z.string().uuid(),
  ownerOrgId: z.string().uuid().nullable().optional(),
  scopes: z.array(apiKeyScopeSchema).default(["*"]).optional(),
  lastUsedAt: z.union([z.string(), z.date()]).nullable().optional(),
  expiresAt: z.union([z.string(), z.date()]).nullable().optional(),
  revoked: z.boolean().default(false).optional(),
  revokedAt: z.union([z.string(), z.date()]).nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
});
export type ApiKey = z.infer<typeof apiKeySchema>;

// API key with unmasked secret key returned only at creation time
export const apiKeyWithSecretSchema = apiKeySchema.extend({
  secretKey: z.string().optional(),
});
export type ApiKeyWithSecret = z.infer<typeof apiKeyWithSecretSchema>;

// Create API Key input schema
export const createApiKeyInputSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).default("").optional(),
  ownerOrgId: z.string().uuid().nullable().optional(),
  scopes: z.array(apiKeyScopeSchema).default(["*"]).optional(),
  expiresInDays: z.number().int().positive().optional(),
});
export type CreateApiKeyInput = z.infer<typeof createApiKeyInputSchema>;

// Create API Key response schema
export const createApiKeyResponseSchema = z.object({
  success: z.boolean(),
  apiKey: apiKeyWithSecretSchema.optional(),
  data: apiKeyWithSecretSchema.optional(),
  error: z.string().optional(),
});
export type CreateApiKeyResponse = z.infer<typeof createApiKeyResponseSchema>;

// List API Keys input schema
export const listApiKeysInputSchema = z.object({
  ownerOrgId: z.string().uuid().nullable().optional(),
  limit: z.number().int().min(1).max(100).default(50).optional(),
  offset: z.number().int().min(0).default(0).optional(),
});
export type ListApiKeysInput = z.infer<typeof listApiKeysInputSchema>;

// List API Keys response schema
export const listApiKeysResponseSchema = z.object({
  success: z.boolean(),
  keys: z.array(apiKeySchema).default([]),
  data: z.array(apiKeySchema).optional(),
  error: z.string().optional(),
});
export type ListApiKeysResponse = z.infer<typeof listApiKeysResponseSchema>;

// Delete / Revoke API Key input schema
export const deleteApiKeyInputSchema = z.object({
  id: z.string().uuid(),
  ownerOrgId: z.string().uuid().nullable().optional(),
});
export type DeleteApiKeyInput = z.infer<typeof deleteApiKeyInputSchema>;
export type RevokeApiKeyInput = DeleteApiKeyInput;

// Delete / Revoke API Key response schema
export const deleteApiKeyResponseSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});
export type DeleteApiKeyResponse = z.infer<typeof deleteApiKeyResponseSchema>;
export type RevokeApiKeyResponse = DeleteApiKeyResponse;

// Validate API Key input schema
export const validateApiKeyInputSchema = z.object({
  key: z.string().min(1),
});
export type ValidateApiKeyInput = z.infer<typeof validateApiKeyInputSchema>;

// Validate API Key response schema
export const validateApiKeyResponseSchema = z.object({
  valid: z.boolean(),
  user: z
    .object({
      id: z.string(),
      email: z.string(),
      userName: z.string(),
    })
    .optional(),
  keyId: z.string().optional(),
  scopes: z.array(apiKeyScopeSchema).optional(),
  error: z.string().optional(),
});
export type ValidateApiKeyResponse = z.infer<
  typeof validateApiKeyResponseSchema
>;

// Legacy compatibility export
export function Pf(): void {}
