import crypto from "crypto";
import { AuthStorage } from "./index.ts";
import { gs as TELEMETRY_COMPONENTS } from "../utils/telemetry/components.ts";
import { Rt as TELEMETRY_ATTRIBUTES } from "../utils/telemetry/constants.ts";
import {
  categorizeError,
  errorFingerprint,
} from "../utils/telemetry/error-categorization.ts";
import { normalizeError, scrubPII } from "../utils/telemetry/sanitization.ts";
import { createSpan, recordError } from "../utils/telemetry/spans.ts";

export interface SanitizeErrorOptions {
  error: Error & { code?: string | number };
  label?: string;
}

export function sanitizeErrorForTelemetry({
  error,
  label = "error",
}: SanitizeErrorOptions): Error & { code?: string | number } {
  const scrubbed = scrubPII(error.message);
  const message = scrubbed.length > 0 ? `${label}: ${scrubbed}` : label;
  const sanitized = new Error(message) as Error & { code?: string | number };
  sanitized.name = error.name || "Error";
  if (error.code !== undefined) {
    sanitized.code = error.code;
  }
  return sanitized;
}

export interface TrackErrorOptions {
  error: Error & { code?: string | number };
  context: {
    component: string;
    heading: string;
    code?: string | number;
    [key: string]: unknown;
  };
}

export function trackError({ error, context }: TrackErrorOptions): void {
  const normalized = normalizeError(error);
  const { component, heading, code, ...rest } = context;
  const attributes: Record<string, string> = {
    "error.type": categorizeError(error),
    [TELEMETRY_ATTRIBUTES.ERROR_FINGERPRINT]: errorFingerprint(error),
    [TELEMETRY_ATTRIBUTES.ERROR_COMPONENT]: component,
    [TELEMETRY_ATTRIBUTES.ERROR_HEADING]: heading,
  };
  if (code !== undefined) {
    attributes[TELEMETRY_ATTRIBUTES.ERROR_CODE] = String(code);
  }
  for (const [key, value] of Object.entries(rest)) {
    if (value != null && typeof value !== "object") {
      attributes[key] = String(value);
    }
  }
  const span = createSpan({
    name: `error:${normalized.name}`,
    attributes,
  });
  recordError({
    span,
    error: normalized,
  });
  span.end();
}

export const ANTHROPIC_CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e";
export const ANTHROPIC_TOKEN_URL = "https://console.anthropic.com/v1/oauth/token";
export const ANTHROPIC_REDIRECT_URI = "https://console.anthropic.com/oauth/code/callback";

export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateCodeChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

export function generateState(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export interface AuthorizationUrlResult {
  url: string;
  verifier: string;
  state: string;
}

export function createAuthorizationUrl(): AuthorizationUrlResult {
  const verifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(verifier);
  const state = generateState();
  const url = `https://claude.ai/oauth/authorize?${new URLSearchParams({
    code: "true",
    client_id: ANTHROPIC_CLIENT_ID,
    response_type: "code",
    redirect_uri: ANTHROPIC_REDIRECT_URI,
    scope: "org:create_api_key user:profile user:inference",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  }).toString()}`;

  return {
    url,
    verifier,
    state,
  };
}

export async function exchangeCodeForTokens(
  code: string,
  verifier: string,
  state: string,
): Promise<void> {
  const response = await fetch(ANTHROPIC_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: ANTHROPIC_CLIENT_ID,
      code,
      redirect_uri: ANTHROPIC_REDIRECT_URI,
      code_verifier: verifier,
      state,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(`Token exchange failed: ${errorText}`);
    trackError({
      error: sanitizeErrorForTelemetry({
        error,
        label: "token_exchange_failed",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.ANTHROPIC_OAUTH,
        heading: "OAuth token exchange failed",
      },
    });
    throw error;
  }

  const data = (await response.json()) as any;
  await AuthStorage.set("anthropic", {
    type: "oauth",
    refresh: data.refresh_token,
    access: data.access_token,
    expires: Date.now() + 1000 * data.expires_in,
  });
}

export async function refreshAccessToken(): Promise<string | undefined> {
  const auth = await AuthStorage.get("anthropic");
  if (!auth || auth.type !== "oauth") {
    return undefined;
  }

  if (auth.expires > Date.now() + 300000) {
    return auth.access;
  }

  try {
    const response = await fetch(ANTHROPIC_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        grant_type: "refresh_token",
        client_id: ANTHROPIC_CLIENT_ID,
        refresh_token: auth.refresh,
      }),
    });

    if (!response.ok) {
      trackError({
        error: sanitizeErrorForTelemetry({
          error: new Error("OAuth token refresh failed"),
          label: "token_refresh_failed",
        }),
        context: {
          component: TELEMETRY_COMPONENTS.ANTHROPIC_OAUTH,
          heading: "OAuth token refresh failed",
        },
      });
      return undefined;
    }

    const data = (await response.json()) as any;
    await AuthStorage.set("anthropic", {
      type: "oauth",
      refresh: data.refresh_token,
      access: data.access_token,
      expires: Date.now() + 1000 * data.expires_in,
    });
    return data.access_token;
  } catch (error) {
    trackError({
      error: sanitizeErrorForTelemetry({
        error: error instanceof Error ? error : new Error(String(error)),
        label: "token_refresh_exception",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.ANTHROPIC_OAUTH,
        heading: "OAuth token refresh exception",
      },
    });
    return undefined;
  }
}

export async function getValidAccessToken(): Promise<string | undefined> {
  const auth = await AuthStorage.get("anthropic");
  if (!auth) {
    return undefined;
  }
  if (auth.type === "api") {
    return auth.key;
  }
  if (auth.type === "oauth") {
    return await refreshAccessToken();
  }
  return undefined;
}

export const AnthropicAuth = {
  createAuthorizationUrl,
  exchangeCodeForTokens,
  refreshAccessToken,
  getValidAccessToken,
};

// Backward compatibility exports
export { AnthropicAuth as Un };
export function Vn(): void {}
