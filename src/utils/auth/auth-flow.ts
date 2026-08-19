import crypto from "crypto";
import fs from "fs";
import fsp from "fs/promises";
import open from "open";
import { sanitizeErrorForTelemetry, trackError } from "../../auth/anthropic.ts";
import { getApiEnv } from "../env.ts";
import { gs } from "../telemetry/components.ts";
import { getAuthDir, getAuthFile } from "./auth-paths.ts";

export interface AuthCredentials {
  apiKey: string;
  userId?: string;
  userName?: string;
  keyName?: string;
  authenticatedAt?: string;
}

export class AuthFlowError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "AuthFlowError";
  }
}

// Backward compatibility alias
export { AuthFlowError as qb };

/**
 * Generates a cryptographically random state token for OAuth/auth verification.
 */
export function generateStateToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Generates a PKCE code verifier string.
 */
export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Computes a SHA-256 base64url-encoded PKCE code challenge from a verifier.
 */
export function generateCodeChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

/**
 * Verifies that a received state token matches the expected state token.
 */
export function verifyStateToken(
  receivedState: string,
  expectedState: string,
): boolean {
  if (!receivedState || !expectedState) {
    return false;
  }
  return receivedState === expectedState;
}

/**
 * Opens a URL in the user's default browser.
 */
export async function openBrowser(url: string): Promise<boolean> {
  try {
    await open(url);
    return true;
  } catch (err) {
    console.error(
      "[CLI Auth] Failed to open browser:",
      err instanceof Error ? err.message : "Unknown error",
    );
    trackError({
      error: sanitizeErrorForTelemetry({
        error: err instanceof Error ? err : new Error(String(err)),
        label: "browser_open_failed",
      }),
      context: {
        component: gs.AUTH_FLOW,
        heading: "Failed to open browser",
      },
    });
    return false;
  }
}

/**
 * Resolves the studio / authentication backend base URL based on active environment.
 */
export function getStudioBaseUrl(): string {
  switch (getApiEnv()) {
    case "local":
      return "http://localhost:3000";
    case "staging":
      return "https://staging.commandcode.ai";
    default:
      return "https://commandcode.ai";
  }
}

/**
 * Builds the authentication URL with local callback and state token.
 */
export function buildAuthUrl(
  port: number,
  stateToken: string,
  extraParams?: Record<string, string>,
): string {
  const baseUrl = getStudioBaseUrl();
  const callbackUrl = `http://localhost:${port}/callback`;
  const params = new URLSearchParams({
    callback: callbackUrl,
    state: stateToken,
    ...extraParams,
  });
  return `${baseUrl}/studio/auth/cli?${params.toString()}`;
}

/**
 * Stores authentication credentials in ~/.commandcode/auth.json with strict 0o600 permissions.
 */
export async function storeCredentials(
  credentials: AuthCredentials,
): Promise<void> {
  const dir = getAuthDir();
  const filePath = getAuthFile();

  await fsp.mkdir(dir, {
    recursive: true,
    mode: 0o700,
  });

  const payload = JSON.stringify(
    {
      apiKey: credentials.apiKey,
      userId: credentials.userId,
      userName: credentials.userName,
      keyName: credentials.keyName,
      authenticatedAt: credentials.authenticatedAt,
    },
    null,
    2,
  );

  await fsp.writeFile(filePath, payload, {
    mode: 0o600,
  });

  try {
    fs.chmodSync(filePath, 0o600);
  } catch {
    await fsp.chmod(filePath, 0o600);
  }
}

/**
 * Loads stored authentication credentials from ~/.commandcode/auth.json.
 */
export async function loadCredentials(): Promise<AuthCredentials | null> {
  try {
    const filePath = getAuthFile();
    const content = await fsp.readFile(filePath, "utf-8");
    const parsed = JSON.parse(content);
    if (parsed.apiKey) {
      return {
        apiKey: parsed.apiKey,
        userId: parsed.userId ?? "",
        userName: parsed.userName ?? "",
        keyName: parsed.keyName ?? "",
        authenticatedAt: parsed.authenticatedAt ?? "",
      };
    }
    return null;
  } catch (err: unknown) {
    const isEnoent = (err as NodeJS.ErrnoException)?.code === "ENOENT";
    if (!isEnoent && process.env.DEBUG) {
      console.error("Failed to load credentials:", err);
    }
    return null;
  }
}

// Backward compatibility initializer
export function Gb(): void {}
