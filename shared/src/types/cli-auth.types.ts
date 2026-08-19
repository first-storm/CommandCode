import { z } from "zod";

// CLI authentication state machine states
export const cliAuthStateSchema = z.enum([
  "idle",
  "initializing",
  "waiting_browser",
  "authenticating",
  "browser_success",
  "success",
  "denied",
  "error",
  "invalid_key",
  "manual_entry",
  "cancelled",
]);
export type CliAuthState = z.infer<typeof cliAuthStateSchema>;

// Stored CLI credentials in auth.json
export const cliCredentialsSchema = z.object({
  apiKey: z.string(),
  userId: z.string().optional(),
  userName: z.string().optional(),
  keyName: z.string().optional(),
  authenticatedAt: z.string().optional(),
});
export type CliCredentials = z.infer<typeof cliCredentialsSchema>;

// CLI auth file content structure
export const cliAuthFileSchema = z.object({
  apiKey: z.string().optional(),
  userId: z.string().optional(),
  userName: z.string().optional(),
  keyName: z.string().optional(),
  authenticatedAt: z.string().optional(),
});
export type CliAuthFile = z.infer<typeof cliAuthFileSchema>;

// Token storage payload (discriminated union for OAuth vs API key auth)
export const oAuthTokenPayloadSchema = z.object({
  type: z.literal("oauth"),
  refresh: z.string(),
  access: z.string(),
  expires: z.number(),
  accountId: z.string().optional(),
});
export type OAuthTokenPayload = z.infer<typeof oAuthTokenPayloadSchema>;

export const apiKeyTokenPayloadSchema = z.object({
  type: z.literal("api"),
  key: z.string(),
});
export type ApiKeyTokenPayload = z.infer<typeof apiKeyTokenPayloadSchema>;

export const tokenStoragePayloadSchema = z.discriminatedUnion("type", [
  oAuthTokenPayloadSchema,
  apiKeyTokenPayloadSchema,
]);
export type TokenStoragePayload = z.infer<typeof tokenStoragePayloadSchema>;

// Refresh token response schema
export const refreshTokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional(),
  expires_in: z.number().optional(),
  token_type: z.string().default("Bearer"),
  scope: z.string().optional(),
  id_token: z.string().optional(),
});
export type RefreshTokenResponse = z.infer<typeof refreshTokenResponseSchema>;

// CLI auth status check result
export const cliAuthStatusSchema = z.object({
  authenticated: z.boolean(),
  apiKey: z.string().nullable().optional(),
  userName: z.string().optional(),
  fromEnv: z.boolean().optional(),
  error: z.string().optional(),
});
export type CliAuthStatus = z.infer<typeof cliAuthStatusSchema>;

// Local callback payload from web browser auth flow
export const cliAuthCallbackPayloadSchema = z.object({
  apiKey: z.string(),
  userId: z.string(),
  userName: z.string(),
  keyName: z.string(),
  state: z.string(),
});
export type CliAuthCallbackPayload = z.infer<
  typeof cliAuthCallbackPayloadSchema
>;

// Local callback error payload
export const cliAuthCallbackErrorSchema = z.object({
  error: z.string(),
  error_description: z.string().optional(),
});
export type CliAuthCallbackError = z.infer<typeof cliAuthCallbackErrorSchema>;

// CLI `cmd auth status --json` output schema
export const cliStatusOutputSchema = z.object({
  authenticated: z.boolean(),
  version: z.string(),
  user: z.string().optional(),
  provider: z.string().optional(),
  model: z.string().optional(),
  context_window: z.number().optional(),
  error: z.string().optional(),
});
export type CliStatusOutput = z.infer<typeof cliStatusOutputSchema>;

// CLI Login options
export const cliLoginOptionsSchema = z.object({
  provider: z.string().optional(),
  manual: z.boolean().optional(),
  force: z.boolean().optional(),
});
export type CliLoginOptions = z.infer<typeof cliLoginOptionsSchema>;

// Device authorization state for interactive CLI flows
export const cliDeviceCodeStateSchema = z.object({
  userCode: z.string(),
  verificationUri: z.string(),
  expiresIn: z.number(),
  interval: z.number(),
});
export type CliDeviceCodeState = z.infer<typeof cliDeviceCodeStateSchema>;

// Legacy compatibility export
export function Uf(): void {}
