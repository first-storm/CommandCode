import fs from "fs";
import fsp from "fs/promises";
import { getAuthDir, getAuthFile } from "./auth-paths.ts";

export const COMMAND_CODE_API_KEY = "COMMAND_CODE_API_KEY";
export const bs = COMMAND_CODE_API_KEY;

export interface AuthFileData {
  apiKey?: string;
  userId?: string;
  userName?: string;
  keyName?: string;
  authenticatedAt?: string;
  [key: string]: unknown;
}

export interface PersistedAuthResult {
  authenticated: boolean;
  userName?: string;
  apiKey?: string;
}

export interface AuthStatusResult {
  authenticated: boolean;
  apiKey: string | null;
  userName?: string;
  fromEnv?: boolean;
  error?: string;
}

/**
 * Retrieves the API key from environment variables if set.
 */
export function getApiKeyFromEnv(): string | null {
  const key = process.env[COMMAND_CODE_API_KEY]?.trim();
  if (key && key.length > 0) {
    return key;
  }
  return null;
}

/**
 * Reads and parses the auth file.
 */
export async function readAuthFile(env?: string): Promise<AuthFileData | null> {
  try {
    const filePath = getAuthFile(env);
    const content = await fsp.readFile(filePath, "utf-8");
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Synchronously reads and parses the auth file.
 */
export function readAuthFileSync(env?: string): AuthFileData | null {
  try {
    const filePath = getAuthFile(env);
    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Writes data to the auth file with strict permissions (0o600).
 */
export async function writeAuthFile(
  data: AuthFileData,
  env?: string,
): Promise<void> {
  const dir = getAuthDir();
  const filePath = getAuthFile(env);
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  await fsp.writeFile(filePath, JSON.stringify(data, null, 2), { mode: 0o600 });
  try {
    fs.chmodSync(filePath, 0o600);
  } catch {
    await fsp.chmod(filePath, 0o600);
  }
}

/**
 * Synchronously writes data to the auth file with strict permissions (0o600).
 */
export function writeAuthFileSync(data: AuthFileData, env?: string): void {
  const dir = getAuthDir();
  const filePath = getAuthFile(env);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.chmodSync(filePath, 0o600);
}

/**
 * Saves auth tokens / data to the auth file.
 */
export async function saveTokens(
  data: AuthFileData,
  env?: string,
): Promise<void> {
  return writeAuthFile(data, env);
}

/**
 * Loads auth tokens / data from the auth file.
 */
export async function loadTokens(env?: string): Promise<AuthFileData | null> {
  return readAuthFile(env);
}

/**
 * Gets the active API key (from environment variable or auth file).
 */
export async function getAuthKey(env?: string): Promise<string | null> {
  const envKey = getApiKeyFromEnv();
  if (envKey) {
    return envKey;
  }
  const authData = await readAuthFile(env);
  return (authData && authData.apiKey) || null;
}

/**
 * Retrieves persisted authentication information from the auth file.
 */
export async function getPersistedAuth(
  env?: string,
): Promise<PersistedAuthResult> {
  const authData = await readAuthFile(env);
  if (authData?.apiKey) {
    return {
      authenticated: true,
      userName: authData.userName,
      apiKey: authData.apiKey,
    };
  }
  return {
    authenticated: false,
  };
}

/**
 * Retrieves the stored username from the auth file.
 */
export async function getUserName(env?: string): Promise<string> {
  const authData = await readAuthFile(env);
  return (authData && authData.userName) || "";
}

/**
 * Checks authentication status and source.
 */
export async function checkAuthStatus(env?: string): Promise<AuthStatusResult> {
  const envKey = getApiKeyFromEnv();
  if (envKey) {
    return {
      authenticated: true,
      apiKey: envKey,
      fromEnv: true,
    };
  }
  const authData = await readAuthFile(env);
  if (authData && authData.apiKey) {
    return {
      authenticated: true,
      apiKey: authData.apiKey,
      userName: authData.userName,
    };
  }
  return {
    authenticated: false,
    apiKey: null,
  };
}

// Backward compatibility initializer
export function vs(): void {}
