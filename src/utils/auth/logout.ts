import fsp from "fs/promises";
import { COMMAND_CODE_API_KEY, bs, getApiKeyFromEnv } from "./auth-file.ts";
import {
  getAuthFile,
  getBackupAuthFile,
  getTokenFile,
} from "./auth-paths.ts";

export interface SafeRemoveResult {
  existed: boolean;
  warning?: string;
}

export interface LogoutResult {
  success: boolean;
  wasAuthenticated: boolean;
  warnings: string[];
  error?: string;
}

/**
 * Safely removes a file, returning whether it existed and any warning message if removal failed.
 */
export async function safeRemoveFile(
  filePath: string,
  description: string,
): Promise<SafeRemoveResult> {
  try {
    await fsp.unlink(filePath);
    return {
      existed: true,
    };
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return {
        existed: false,
      };
    }
    return {
      existed: true,
      warning: `Could not remove ${description}: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}

/**
 * Collects non-empty warning strings from removal results.
 */
export function collectWarnings(...results: SafeRemoveResult[]): string[] {
  return results
    .map((r) => r.warning)
    .filter((w): w is string => w !== undefined);
}

/**
 * Performs full logout by deleting credentials, tokens, and backups, and warning if env vars remain.
 */
export async function performLogout(env?: string): Promise<LogoutResult> {
  try {
    const authFileResult = await safeRemoveFile(getAuthFile(env), "auth file");
    const tokenFileResult = await safeRemoveFile(
      getTokenFile(env),
      "token file",
    );
    const backupFileResult = await safeRemoveFile(
      getBackupAuthFile(env),
      "backup auth file",
    );

    const warnings = collectWarnings(
      authFileResult,
      tokenFileResult,
      backupFileResult,
    );

    if (getApiKeyFromEnv()) {
      const keyName = COMMAND_CODE_API_KEY || bs;
      warnings.push(
        `$${keyName} is still set in this shell — unset it to fully sign out.`,
      );
    }

    return {
      success: true,
      wasAuthenticated: authFileResult.existed,
      warnings,
    };
  } catch (err) {
    return {
      success: false,
      wasAuthenticated: false,
      warnings: [],
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// Backward compatibility initializer
export function vE(): void {}
