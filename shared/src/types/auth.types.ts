import { z } from "zod";

// OAuth Provider definitions
export const oAuthProviderSchema = z.enum([
  "github",
  "google",
  "anthropic",
  "github-copilot",
  "codex",
  "command-code",
]);
export type OAuthProvider = z.infer<typeof oAuthProviderSchema>;

// User Role definitions
export const userRoleSchema = z.enum(["user", "admin", "owner", "member"]);
export type UserRole = z.infer<typeof userRoleSchema>;

// User session schema
export const userSessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  token: z.string(),
  expiresAt: z.union([z.string(), z.date()]),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
  ipAddress: z.string().nullable().optional(),
  userAgent: z.string().nullable().optional(),
  impersonatedBy: z.string().uuid().nullable().optional(),
});
export type UserSession = z.infer<typeof userSessionSchema>;

// Auth Token schema
export const authTokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  idToken: z.string().optional(),
  tokenType: z.string().default("Bearer"),
  expiresIn: z.number().optional(),
  expiresAt: z.union([z.string(), z.date(), z.number()]).optional(),
  scope: z.string().optional(),
});
export type AuthToken = z.infer<typeof authTokenSchema>;

// Login credentials schema
export const loginCredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  callbackUrl: z.string().optional(),
});
export type LoginCredentials = z.infer<typeof loginCredentialsSchema>;

// Device code flow response schema
export const deviceCodeResponseSchema = z.object({
  device_code: z.string(),
  user_code: z.string(),
  verification_uri: z.string(),
  verification_uri_complete: z.string().optional(),
  expires_in: z.number(),
  interval: z.number().default(5),
});
export type DeviceCodeResponse = z.infer<typeof deviceCodeResponseSchema>;

// Device code polling parameters
export const deviceCodePollParamsSchema = z.object({
  deviceCode: z.string(),
  interval: z.number().default(5),
  expiresIn: z.number(),
  domain: z.string().optional(),
});
export type DeviceCodePollParams = z.infer<typeof deviceCodePollParamsSchema>;

// Device code token response
export const deviceCodeTokenResponseSchema = z.object({
  access_token: z.string().optional(),
  token_type: z.string().optional(),
  scope: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
  error_uri: z.string().optional(),
});
export type DeviceCodeTokenResponse = z.infer<
  typeof deviceCodeTokenResponseSchema
>;

// Account schema
export const accountSchema = z.object({
  id: z.string().uuid(),
  accountId: z.string(),
  providerId: z.string(),
  userId: z.string().uuid(),
  accessToken: z.string().nullable().optional(),
  refreshToken: z.string().nullable().optional(),
  idToken: z.string().nullable().optional(),
  accessTokenExpiresAt: z.union([z.string(), z.date()]).nullable().optional(),
  refreshTokenExpiresAt: z.union([z.string(), z.date()]).nullable().optional(),
  scope: z.string().nullable().optional(),
  password: z.string().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
});
export type Account = z.infer<typeof accountSchema>;

// Verification schema
export const verificationSchema = z.object({
  id: z.string().uuid(),
  identifier: z.string(),
  value: z.string(),
  expiresAt: z.union([z.string(), z.date()]),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
});
export type Verification = z.infer<typeof verificationSchema>;

// Rate limit record schema
export const rateLimitRecordSchema = z.object({
  id: z.string(),
  key: z.string().nullable().optional(),
  count: z.number().int().nullable().optional(),
  lastRequest: z.number().nullable().optional(),
});
export type RateLimitRecord = z.infer<typeof rateLimitRecordSchema>;

// Legacy compatibility export
export function Af(): void {}
