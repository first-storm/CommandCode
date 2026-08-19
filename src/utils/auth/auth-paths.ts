import os from "os";
import path from "path";
import { getApiEnv } from "../env.ts";

export const COMMAND_CODE_DIR = ".commandcode";

/**
 * Resolves the path to the Command Code authentication and configuration directory (~/.commandcode).
 */
export function getAuthDir(): string {
  return path.join(os.homedir(), COMMAND_CODE_DIR);
}

/**
 * Resolves the path to the auth JSON file for the given or current environment.
 */
export function getAuthFile(env?: string): string {
  const currentEnv = env ?? getApiEnv();
  const filename =
    currentEnv === "local"
      ? "auth.local.json"
      : currentEnv === "staging"
        ? "auth.staging.json"
        : "auth.json";
  return path.join(getAuthDir(), filename);
}

/**
 * Resolves the path to the config JSON file for the given or current environment.
 */
export function getConfigFile(env?: string): string {
  const currentEnv = env ?? getApiEnv();
  const filename =
    currentEnv === "local"
      ? "config.local.json"
      : currentEnv === "staging"
        ? "config.staging.json"
        : "config.json";
  return path.join(getAuthDir(), filename);
}

/**
 * Resolves the path to the token JSON file for the given or current environment.
 */
export function getTokenFile(env?: string): string {
  const currentEnv = env ?? getApiEnv();
  const filename =
    currentEnv === "local"
      ? "token.local.json"
      : currentEnv === "staging"
        ? "token.staging.json"
        : "token.json";
  return path.join(getAuthDir(), filename);
}

/**
 * Resolves the path to the backup auth file for the given or current environment.
 */
export function getBackupAuthFile(env?: string): string {
  const currentEnv = env ?? getApiEnv();
  const filename =
    currentEnv === "local"
      ? "auth.local.json.bak"
      : currentEnv === "staging"
        ? "auth.staging.json.bak"
        : "auth.json.bak";
  return path.join(getAuthDir(), filename);
}

/**
 * Alias for getTokenFile.
 */
export const getTokenPath = getTokenFile;

/**
 * Alias for getBackupAuthFile.
 */
export const getBackupAuthPath = getBackupAuthFile;

// Backward compatibility initializer
export function $n(): void {}
