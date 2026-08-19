import * as http from "http";
import * as crypto from "crypto";
import { URL, URLSearchParams } from "url";
import open from "open";
import { storeTokens } from "./token-storage.ts";
import { fetchWithTimeout } from "../fetch.ts";
import {
  isSecureOrLoopback,
  type McpOAuthConfig,
  type OAuthFlowResult,
  type OAuthTokens,
} from "../types.ts";

export const DEFAULT_OAUTH_PORT = 8085;
export const DEFAULT_OAUTH_HOST = "127.0.0.1";

export interface OAuthFlowOptions {
  port?: number;
  timeout?: number;
  onStatus?: (status: string) => void;
}

export interface PKCEChallenge {
  verifier: string;
  challenge: string;
}

export interface CallbackServerResult {
  server: http.Server;
  getCode: () => Promise<string>;
}

/**
 * Generates a cryptographically secure URL-safe random string.
 */
export function generateRandomString(length: number): string {
  return crypto.randomBytes(length).toString("base64url").slice(0, length);
}

/**
 * Generates PKCE code_verifier and SHA-256 code_challenge.
 */
export function generatePKCE(): PKCEChallenge {
  const verifier = generateRandomString(64);
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return {
    verifier,
    challenge,
  };
}

/**
 * Escapes HTML entities for safe inclusion in server response HTML.
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Starts a local HTTP callback server to capture OAuth 2.0 authorization redirect.
 */
export function startCallbackServer(
  port: number,
  expectedState: string,
): Promise<CallbackServerResult> {
  return new Promise((resolve, reject) => {
    let resolveCode: ((code: string) => void) | null = null;
    let rejectCode: ((err: Error) => void) | null = null;

    const codePromise = new Promise<string>((res, rej) => {
      resolveCode = res;
      rejectCode = rej;
    });

    const server = http.createServer((req, res) => {
      const parsedUrl = new URL(
        req.url || "/",
        `http://${DEFAULT_OAUTH_HOST}:${port}`,
      );

      if (parsedUrl.pathname === "/callback") {
        const code = parsedUrl.searchParams.get("code");
        const error = parsedUrl.searchParams.get("error");
        const errorDescription =
          parsedUrl.searchParams.get("error_description");
        const state = parsedUrl.searchParams.get("state");

        if (state !== expectedState) {
          res.writeHead(400, {
            "Content-Type": "text/html",
            Connection: "close",
          });
          res.end(
            `<!DOCTYPE html>
<html>
<head><title>Authentication Failed</title></head>
<body style="font-family: system-ui; padding: 40px; text-align: center;">
\t<h1>Authentication Failed</h1>
\t<p>Invalid state parameter. Please try again.</p>
</body>
</html>`,
          );
          rejectCode?.(new Error("OAuth state parameter mismatch"));
        } else if (error) {
          const safeError = escapeHtml(errorDescription || error);
          res.writeHead(400, {
            "Content-Type": "text/html",
            Connection: "close",
          });
          res.end(
            `<!DOCTYPE html>
<html>
<head><title>Authentication Failed</title></head>
<body style="font-family: system-ui; padding: 40px; text-align: center;">
\t<h1>Authentication Failed</h1>
\t<p>${safeError}</p>
\t<p>You can close this window.</p>
</body>
</html>`,
          );
          rejectCode?.(new Error(errorDescription || error));
        } else if (code) {
          res.writeHead(200, {
            "Content-Type": "text/html",
            Connection: "close",
          });
          res.end(
            `<!DOCTYPE html>
<html>
<head><title>Authentication Successful</title></head>
<body style="font-family: system-ui; padding: 40px; text-align: center;">
\t<h1>Authentication Successful</h1>
\t<p>You can close this window and return to Command Code.</p>
</body>
</html>`,
          );
          resolveCode?.(code);
        } else {
          res.writeHead(400, {
            "Content-Type": "text/html",
            Connection: "close",
          });
          res.end(
            `<!DOCTYPE html>
<html>
<head><title>Invalid Request</title></head>
<body style="font-family: system-ui; padding: 40px; text-align: center;">
\t<h1>Invalid Request</h1>
\t<p>No authorization code received.</p>
</body>
</html>`,
          );
          rejectCode?.(new Error("No authorization code received"));
        }
      } else {
        res.writeHead(404, {
          Connection: "close",
        });
        res.end("Not Found");
      }
    });

    server.on("error", reject);
    server.keepAliveTimeout = 1;
    server.headersTimeout = 5000;

    server.listen(port, DEFAULT_OAUTH_HOST, () => {
      resolve({
        server,
        getCode: () => codePromise,
      });
    });
  });
}

/**
 * Exchanges authorization code for access and refresh tokens.
 */
export async function exchangeCodeForTokens(
  config: McpOAuthConfig,
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<OAuthTokens> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: config.clientId,
    code_verifier: codeVerifier,
  });

  if (config.clientSecret) {
    body.set("client_secret", config.clientSecret);
  }

  const response = await fetchWithTimeout(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Token exchange failed: ${response.status} ${errorText}`,
    );
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
  };

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_in
      ? Date.now() + 1000 * data.expires_in
      : undefined,
    tokenType: data.token_type,
    scope: data.scope,
  };
}

/**
 * Refreshes an expired access token using a refresh token.
 */
export async function refreshAccessToken({
  config,
  refreshToken,
}: {
  config: McpOAuthConfig;
  refreshToken: string;
}): Promise<OAuthTokens> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: config.clientId,
  });

  if (config.clientSecret) {
    body.set("client_secret", config.clientSecret);
  }

  const response = await fetchWithTimeout(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Token refresh failed: ${response.status} ${errorText}`);
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
  };

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresAt: data.expires_in
      ? Date.now() + 1000 * data.expires_in
      : undefined,
    tokenType: data.token_type,
    scope: data.scope,
  };
}

/**
 * Performs full OAuth 2.0 PKCE authorization flow for an MCP server.
 */
export async function performMcpOAuthFlow(
  serverName: string,
  serverUrl: string,
  oauthConfig: McpOAuthConfig,
  options?: OAuthFlowOptions,
): Promise<OAuthFlowResult> {
  if (!isSecureOrLoopback(serverUrl)) {
    return {
      success: false,
      error: `MCP server url must use https:// when OAuth is configured (got "${serverUrl}"). http:// is only allowed for loopback hosts (localhost, 127.0.0.1, [::1]).`,
    };
  }

  const port = options?.port || DEFAULT_OAUTH_PORT;
  const timeoutMs = options?.timeout || 120000;
  const onStatus = options?.onStatus || (() => {});
  let serverInstance: http.Server | null = null;

  try {
    const pkce = generatePKCE();
    const state = generateRandomString(32);
    const redirectUri = `http://${DEFAULT_OAUTH_HOST}:${port}/callback`;

    onStatus("Starting authentication server...");
    const { server, getCode } = await startCallbackServer(port, state);
    serverInstance = server;

    const authUrl = new URL(oauthConfig.authorizationUrl);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", oauthConfig.clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge", pkce.challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");

    if (oauthConfig.scopes && oauthConfig.scopes.length > 0) {
      authUrl.searchParams.set("scope", oauthConfig.scopes.join(" "));
    }

    if (oauthConfig.extraParams) {
      for (const [key, value] of Object.entries(oauthConfig.extraParams)) {
        authUrl.searchParams.set(key, value);
      }
    }

    onStatus("Opening browser for authentication...");
    await open(authUrl.toString());

    onStatus("Waiting for authorization...");
    const codePromise = getCode();
    let timeoutHandle: NodeJS.Timeout | undefined;
    const timeoutPromise = new Promise<never>((_, rej) => {
      timeoutHandle = setTimeout(
        () => rej(new Error("Authentication timed out")),
        timeoutMs,
      );
    });

    const code = await Promise.race([codePromise, timeoutPromise]);
    clearTimeout(timeoutHandle);

    onStatus("Exchanging authorization code for tokens...");
    const tokens = await exchangeCodeForTokens(
      oauthConfig,
      code,
      pkce.verifier,
      redirectUri,
    );

    await storeTokens(serverName, {
      ...tokens,
      issuerUrl: serverUrl,
    });

    onStatus("Authentication successful!");
    return {
      success: true,
      tokens,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (serverInstance) {
      serverInstance.closeIdleConnections?.();
      serverInstance.closeAllConnections?.();
      serverInstance.close();
      serverInstance.unref();
    }
  }
}

/**
 * Alias for performMcpOAuthFlow.
 */
export const performOAuthFlow = performMcpOAuthFlow;

/**
 * Creates a refresh callback function bound to an OAuth config.
 */
export function createRefreshCallback(
  config: McpOAuthConfig,
): (refreshToken: string) => Promise<OAuthTokens> {
  return (refreshToken: string) =>
    refreshAccessToken({
      config,
      refreshToken,
    });
}

// Backward-compatible alias exports
export const zS = DEFAULT_OAUTH_PORT;
export const HS = DEFAULT_OAUTH_HOST;

/**
 * Compatibility no-op initializer.
 */
export function KS(): void {}
