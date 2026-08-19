import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { dlog } from "../../utils/dlog.ts";
import type { McpOAuthConfig, OAuthTokens, TokenStorage } from "../types.ts";

export const TOKEN_FILE_NAME = "mcp-tokens.json";

/**
 * Extracts URL origin (protocol + host + port), or returns null if invalid.
 */
export function originOf(urlStr: string): string | null {
  try {
    return new URL(urlStr).origin;
  } catch {
    return null;
  }
}

/**
 * Returns the absolute path to the MCP tokens file in the user's home directory.
 */
export function getTokenFilePath(): string {
  return path.join(os.homedir(), ".commandcode", TOKEN_FILE_NAME);
}

/**
 * Loads the token storage file, or returns an empty default structure on failure.
 */
export async function loadTokenStorage(): Promise<TokenStorage> {
  try {
    const filePath = getTokenFilePath();
    const content = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(content) as TokenStorage;
    if (parsed.version !== 1 || typeof parsed.tokens !== "object") {
      return {
        version: 1,
        tokens: {},
      };
    }
    return parsed;
  } catch (error) {
    dlog("[MCP] Failed to load token storage", error);
    return {
      version: 1,
      tokens: {},
    };
  }
}

/**
 * Saves token storage with strict 0o600 permissions.
 */
export async function saveTokenStorage(storage: TokenStorage): Promise<void> {
  const filePath = getTokenFilePath();
  const dirPath = path.dirname(filePath);
  await fs.mkdir(dirPath, {
    recursive: true,
  });
  await fs.writeFile(filePath, JSON.stringify(storage, null, 2), {
    mode: 0o600,
  });
  await fs.chmod(filePath, 0o600);
}

/**
 * Stores OAuth tokens for an MCP server.
 */
export async function storeTokens(
  serverName: string,
  tokens: OAuthTokens,
): Promise<void> {
  const storage = await loadTokenStorage();
  storage.tokens[serverName] = tokens;
  await saveTokenStorage(storage);
}

/**
 * Alias for storeTokens.
 */
export const saveMcpToken = storeTokens;

/**
 * Retrieves OAuth tokens for an MCP server.
 */
export async function getTokens(
  serverName: string,
): Promise<OAuthTokens | null> {
  const storage = await loadTokenStorage();
  return storage.tokens[serverName] || null;
}

/**
 * Alias for getTokens.
 */
export const getMcpToken = getTokens;

/**
 * Deletes stored tokens and discovered client metadata for an MCP server.
 */
export async function deleteTokens(serverName: string): Promise<boolean> {
  const storage = await loadTokenStorage();
  if (serverName in storage.tokens) {
    delete storage.tokens[serverName];
    if (storage.discoveredClients?.[serverName]) {
      delete storage.discoveredClients[serverName];
    }
    await saveTokenStorage(storage);
    return true;
  }
  return false;
}

/**
 * Alias for deleteTokens.
 */
export const deleteMcpToken = deleteTokens;

/**
 * Checks whether tokens exist for a given MCP server.
 */
export async function hasTokens(serverName: string): Promise<boolean> {
  const storage = await loadTokenStorage();
  return serverName in storage.tokens;
}

/**
 * Determines if a token is expired or will expire within 60 seconds.
 */
export function isTokenExpired(tokens: OAuthTokens): boolean {
  return !!tokens.expiresAt && Date.now() >= tokens.expiresAt - 60000;
}

/**
 * Retrieves a valid access token for an MCP server, automatically refreshing it if expired.
 */
export async function getValidAccessToken({
  serverName,
  expectedUrl,
  refreshCallback,
}: {
  serverName: string;
  expectedUrl: string;
  refreshCallback?: (refreshToken: string) => Promise<OAuthTokens>;
}): Promise<string | null> {
  const tokens = await getTokens(serverName);
  if (!tokens) {
    return null;
  }

  const expectedOrigin = originOf(expectedUrl);
  if (!expectedOrigin) {
    dlog("[MCP] Refusing to attach token: invalid expectedUrl", expectedUrl);
    return null;
  }

  if (!tokens.issuerUrl) {
    dlog(
      `[MCP] Stored token for "${serverName}" has no issuerUrl; refusing and clearing. Re-authenticate to continue.`,
    );
    await deleteTokens(serverName);
    return null;
  }

  if (originOf(tokens.issuerUrl) !== expectedOrigin) {
    dlog(
      `[MCP] Refusing to attach token for "${serverName}": configured url ${expectedOrigin} does not match issuer ${tokens.issuerUrl}`,
    );
    return null;
  }

  if (!isTokenExpired(tokens)) {
    return tokens.accessToken;
  }

  if (tokens.refreshToken && refreshCallback) {
    try {
      const refreshed = await refreshCallback(tokens.refreshToken);
      await storeTokens(serverName, {
        ...refreshed,
        issuerUrl: tokens.issuerUrl,
      });
      return refreshed.accessToken;
    } catch (refreshError) {
      dlog("[MCP] Token refresh failed", refreshError);
      await deleteTokens(serverName);
      return null;
    }
  }

  await deleteTokens(serverName);
  return null;
}

/**
 * Migrates legacy stored tokens that lack issuerUrl by resolving server URL.
 */
export async function migrateLegacyTokens(
  urlResolver: (serverName: string) => Promise<string | null>,
): Promise<{ bound: string[]; cleared: string[] }> {
  const storage = await loadTokenStorage();
  const result: { bound: string[]; cleared: string[] } = {
    bound: [],
    cleared: [],
  };
  let modified = false;

  for (const [serverName, tokens] of Object.entries(storage.tokens)) {
    if (tokens.issuerUrl) {
      continue;
    }
    const resolvedUrl = await urlResolver(serverName);
    if (resolvedUrl && originOf(resolvedUrl)) {
      storage.tokens[serverName] = {
        ...tokens,
        issuerUrl: resolvedUrl,
      };
      result.bound.push(serverName);
      dlog(`[MCP] Migrated legacy token "${serverName}" → issuerUrl=${resolvedUrl}`);
    } else {
      delete storage.tokens[serverName];
      result.cleared.push(serverName);
      dlog(`[MCP] No trusted URL for legacy token "${serverName}"; cleared.`);
    }
    modified = true;
  }

  if (modified) {
    await saveTokenStorage(storage);
  }
  return result;
}

/**
 * Lists all server names that have stored tokens.
 */
export async function listServersWithTokens(): Promise<string[]> {
  const storage = await loadTokenStorage();
  return Object.keys(storage.tokens);
}

/**
 * Stores a client secret securely in token storage.
 */
export async function storeClientSecret(
  serverName: string,
  clientSecret: string,
): Promise<void> {
  const storage = await loadTokenStorage();
  if (!storage.clientSecrets) {
    storage.clientSecrets = {};
  }
  storage.clientSecrets[serverName] = clientSecret;
  await saveTokenStorage(storage);
}

/**
 * Retrieves a client secret for a given server.
 */
export async function getClientSecret(
  serverName: string,
): Promise<string | null> {
  const storage = await loadTokenStorage();
  return storage.clientSecrets?.[serverName] ?? null;
}

/**
 * Deletes a client secret for a given server.
 */
export async function deleteClientSecret(
  serverName: string,
): Promise<boolean> {
  const storage = await loadTokenStorage();
  if (storage.clientSecrets?.[serverName]) {
    delete storage.clientSecrets[serverName];
    await saveTokenStorage(storage);
    return true;
  }
  return false;
}

/**
 * Stores discovered dynamic client metadata for a server.
 */
export async function storeDiscoveredClient(
  serverName: string,
  client: McpOAuthConfig,
): Promise<void> {
  const storage = await loadTokenStorage();
  if (!storage.discoveredClients) {
    storage.discoveredClients = {};
  }
  storage.discoveredClients[serverName] = client;
  await saveTokenStorage(storage);
}

/**
 * Retrieves discovered dynamic client metadata for a server.
 */
export async function getDiscoveredClient(
  serverName: string,
): Promise<McpOAuthConfig | null> {
  const storage = await loadTokenStorage();
  return storage.discoveredClients?.[serverName] ?? null;
}

// Backward-compatible alias exports
export const _S = TOKEN_FILE_NAME;

/**
 * Compatibility no-op initializer.
 */
export function MS(): void {}
