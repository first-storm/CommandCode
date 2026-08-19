import crypto from "crypto";
import { createServer, Server } from "http";
import { sanitizeErrorForTelemetry, trackError } from "./anthropic.ts";
import { AuthStorage } from "./index.ts";
import { dlog } from "../utils/dlog.ts";
import { gs as TELEMETRY_COMPONENTS } from "../utils/telemetry/components.ts";

export const CODEX_CLIENT_ID = "app_EMoamEEZ73f0CkXaXp7hrann";
export const CODEX_AUTH_BASE_URL = "https://auth.openai.com";
export const CODEX_SCOPE = "openid profile email offline_access";
export const CODEX_REDIRECT_URI = "http://localhost:1455/auth/callback";
export const CODEX_CALLBACK_PORT = 1455;

export function base64UrlEncode(data: Buffer | Uint8Array | string): string {
  return Buffer.from(data)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function generateRandomString(length: number): string {
  const bytes = crypto.randomBytes(length);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

export interface PKCECodes {
  verifier: string;
  challenge: string;
}

export function generatePKCE(): PKCECodes {
  const verifier = generateRandomString(64);
  const challenge = base64UrlEncode(
    crypto.createHash("sha256").update(verifier).digest(),
  );
  return { verifier, challenge };
}

export function buildAuthorizeUrl(pkce: PKCECodes, state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: CODEX_CLIENT_ID,
    redirect_uri: CODEX_REDIRECT_URI,
    scope: CODEX_SCOPE,
    code_challenge: pkce.challenge,
    code_challenge_method: "S256",
    id_token_add_organizations: "true",
    codex_cli_simplified_flow: "true",
    state,
    originator: "codex_cli_rs",
  });
  return `${CODEX_AUTH_BASE_URL}/oauth/authorize?${params.toString()}`;
}

export function parseJwtClaims(jwt: string): any {
  const parts = jwt.split(".");
  if (parts.length === 3) {
    try {
      return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function extractAccountId(tokens: {
  id_token?: string;
  access_token?: string;
}): string | undefined {
  const tokensToCheck = [tokens.id_token, tokens.access_token].filter(Boolean) as string[];
  for (const token of tokensToCheck) {
    const claims = parseJwtClaims(token);
    if (!claims) {
      continue;
    }
    const accountId =
      claims.chatgpt_account_id ||
      claims["https://api.openai.com/auth"]?.chatgpt_account_id ||
      claims.organizations?.[0]?.id;
    if (accountId) {
      return accountId;
    }
  }
  return undefined;
}

export async function exchangeCodeForTokens(
  code: string,
  pkce: PKCECodes,
  signal?: AbortSignal,
): Promise<any> {
  const response = await fetch(`${CODEX_AUTH_BASE_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: CODEX_REDIRECT_URI,
      client_id: CODEX_CLIENT_ID,
      code_verifier: pkce.verifier,
    }).toString(),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Codex token exchange failed: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function refreshTokens(refreshToken: string): Promise<any> {
  const response = await fetch(`${CODEX_AUTH_BASE_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: CODEX_CLIENT_ID,
      scope: CODEX_SCOPE,
    }).toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Codex token refresh failed: ${response.status} ${errorText}`);
  }

  return response.json();
}

export function renderSuccessPage(): string {
  return `<!doctype html>
<html>
  <head><title>Command Code — Codex Authorization Successful</title>
  <style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#0f0f0f;color:#eee}h1{color:#7ee787}</style>
  </head>
  <body><div><h1>Authorization successful</h1><p>You can close this window and return to Command Code.</p></div>
  <script>setTimeout(()=>window.close(),2000)</script></body>
</html>`;
}

export function renderErrorPage(error: string): string {
  const escapedError = error.replace(/[&<>]/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      default:
        return "&gt;";
    }
  });
  return `<!doctype html>
<html>
  <head><title>Command Code — Codex Authorization Failed</title>
  <style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#0f0f0f;color:#eee}h1{color:#ff7b72}</style>
  </head>
  <body><div><h1>Authorization failed</h1><p>${escapedError}</p></div></body>
</html>`;
}

export function waitForCallback({
  state,
  signal,
}: {
  state: string;
  signal?: AbortSignal;
}): Promise<string> {
  return new Promise((resolve, reject) => {
    let server: Server | undefined;
    let timeoutId: NodeJS.Timeout | undefined;
    let finished = false;

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      if (server) {
        if (server.listening) {
          try {
            server.close(() => {});
          } catch {}
        }
        server = undefined;
      }
      signal?.removeEventListener("abort", onAbort);
    };

    const finish = (error: Error | null, code?: string) => {
      if (!finished) {
        finished = true;
        cleanup();
        if (error) {
          reject(error);
        } else if (code) {
          resolve(code);
        }
      }
    };

    const onAbort = () => {
      finish(new Error("Authentication cancelled"));
    };

    if (signal?.aborted) {
      reject(new Error("Authentication cancelled"));
      return;
    }

    signal?.addEventListener("abort", onAbort, { once: true });

    server = createServer((req, res) => {
      try {
        const url = new URL(req.url || "/", "http://localhost:1455");
        if (url.pathname !== "/auth/callback") {
          res.writeHead(404);
          res.end("Not found");
          return;
        }

        const code = url.searchParams.get("code");
        const callbackState = url.searchParams.get("state");
        const error = url.searchParams.get("error");
        const errorDescription = url.searchParams.get("error_description");

        if (error) {
          const message = errorDescription || error;
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end(renderErrorPage(message));
          finish(new Error(`Codex OAuth error: ${message}`));
          return;
        }

        if (!code || !callbackState) {
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end(renderErrorPage("Missing code or state"));
          finish(new Error("Codex OAuth: missing code or state"));
          return;
        }

        if (callbackState !== state) {
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end(renderErrorPage("State mismatch — possible CSRF attempt"));
          finish(new Error("Codex OAuth: state mismatch"));
          return;
        }

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(renderSuccessPage());
        finish(null, code);
      } catch (err) {
        res.writeHead(500);
        res.end("Internal error");
        finish(err instanceof Error ? err : new Error(String(err)));
      }
    });

    server.on("error", (err) => finish(err));

    server.listen(CODEX_CALLBACK_PORT, "127.0.0.1", () => {
      timeoutId = setTimeout(() => {
        finish(new Error("Codex OAuth timed out waiting for browser callback"));
      }, 300000);
    });
  });
}

export async function refreshAccessToken(): Promise<string | undefined> {
  const auth = await AuthStorage.get("codex");
  if (!auth || auth.type !== "oauth") {
    return undefined;
  }

  if (auth.expires > Date.now() + 300000) {
    return auth.access;
  }

  dlog("[Auth] codex: refreshing access token");
  try {
    const tokens = await refreshTokens(auth.refresh);
    const accountId = extractAccountId(tokens) ?? auth.accountId;
    await AuthStorage.set("codex", {
      type: "oauth",
      refresh: tokens.refresh_token || auth.refresh,
      access: tokens.access_token,
      expires: Date.now() + 1000 * (tokens.expires_in ?? 3600),
      ...(accountId ? { accountId } : {}),
    });
    return tokens.access_token;
  } catch (error) {
    trackError({
      error: sanitizeErrorForTelemetry({
        error: error instanceof Error ? error : new Error(String(error)),
        label: "codex_token_refresh_exception",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.CODEX_OAUTH,
        heading: "Codex token refresh exception",
      },
    });
    return undefined;
  }
}

export async function getValidAccessToken(): Promise<string | undefined> {
  const auth = await AuthStorage.get("codex");
  if (!auth) {
    return undefined;
  }
  if (auth.type === "api") {
    return auth.key;
  }
  if (auth.type === "oauth") {
    return refreshAccessToken();
  }
  return undefined;
}

export async function getAccountId(): Promise<string | undefined> {
  const auth = await AuthStorage.get("codex");
  if (auth && auth.type === "oauth") {
    return auth.accountId;
  }
  return undefined;
}

export interface CodexLoginOptions {
  onAuth: (info: { authorizeUrl: string }) => void;
  onProgress?: (message: string) => void;
  signal?: AbortSignal;
}

export async function login({
  onAuth,
  onProgress,
  signal,
}: CodexLoginOptions): Promise<void> {
  dlog("[Auth] codex: starting browser oauth flow");
  const pkce = generatePKCE();
  const state = base64UrlEncode(crypto.randomBytes(32));
  const authorizeUrl = buildAuthorizeUrl(pkce, state);
  const callbackPromise = waitForCallback({
    state,
    signal,
  });

  onAuth({ authorizeUrl });
  onProgress?.("Waiting for authorization in browser...");

  let code: string;
  try {
    code = await callbackPromise;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    trackError({
      error: sanitizeErrorForTelemetry({
        error: err,
        label: "codex_oauth_callback_failed",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.CODEX_OAUTH,
        heading: "Codex oauth callback failed",
      },
    });
    throw err;
  }

  if (signal?.aborted) {
    throw new Error("Authentication cancelled");
  }

  onProgress?.("Exchanging authorization code...");
  const tokens = await exchangeCodeForTokens(code, pkce, signal);

  if (signal?.aborted) {
    throw new Error("Authentication cancelled");
  }

  if (!tokens.refresh_token) {
    throw new Error("Codex OAuth: issuer did not return a refresh_token");
  }

  const accountId = extractAccountId(tokens);
  dlog("[Auth] codex: login success", {
    hasAccountId: Boolean(accountId),
  });

  await AuthStorage.set("codex", {
    type: "oauth",
    refresh: tokens.refresh_token,
    access: tokens.access_token,
    expires: Date.now() + 1000 * (tokens.expires_in ?? 3600),
    ...(accountId ? { accountId } : {}),
  });
}

export const CodexAuth = {
  parseJwtClaims,
  extractAccountId,
  exchangeCodeForTokens,
  refreshTokens,
  waitForCallback,
  renderSuccessPage,
  renderErrorPage,
  refreshAccessToken,
  getValidAccessToken,
  getAccountId,
  login,
  generatePKCE,
  buildAuthorizeUrl,
};

// Backward compatibility exports
export { CodexAuth as Qn };
export function Xn(): void {}
