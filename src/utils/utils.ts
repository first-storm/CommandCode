import * as fsPromises from "fs/promises";
import {
  AUTH_PROVIDERS,
  INTERNAL_TEAM_DISABLE_FLAG,
} from "../../shared/src/constants.ts";
import { getConfigFile } from "./auth/auth-paths.ts";
import { isCtrlKey } from "./keyboard-sequences.ts";
import { isInternalTeamFlagPresent } from "./provider-config.ts";
import { resolveOAuthProvider, updateUserConfig } from "./user-config.ts";

/**
 * Checks if the internal team disable OAuth flag (--xco) is present in command-line arguments.
 */
export function isInternalTeamDisableOAuthFlagPresent(): boolean {
  return process.argv.includes(INTERNAL_TEAM_DISABLE_FLAG);
}

/**
 * Formats a Date object to YYYY-MM-DD string format.
 */
export function formatDate(date: Date = new Date()): string {
  return date.toISOString().split("T")[0];
}

/**
 * Safely parses a JSON string, returning null on error instead of throwing.
 */
export function parseJSON<T = unknown>(json: string): T | null {
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

/**
 * Resolves the configured LLM provider from disk config and CLI flags.
 */
export async function getConfiguredProvider(): Promise<string | null> {
  try {
    const configFile = getConfigFile();
    const content = await fsPromises.readFile(configFile, "utf-8");
    const config = JSON.parse(content);
    const provider = config.provider || null;
    const forceOAuth = config.forceOAuth || false;
    const teamFlag = isInternalTeamFlagPresent();

    if (isInternalTeamDisableOAuthFlagPresent()) {
      await updateUserConfig({
        provider: AUTH_PROVIDERS["command-code"].id,
        forceOAuth: false,
      });
      return AUTH_PROVIDERS["command-code"].id;
    }

    if (teamFlag || forceOAuth) {
      if (provider) {
        await updateUserConfig({
          forceOAuth: true,
        });
        return provider;
      }
      const resolved = await resolveOAuthProvider({
        currentProvider: provider,
      });
      await updateUserConfig({
        provider: resolved,
        forceOAuth: true,
      });
      return resolved;
    }

    return provider;
  } catch {
    return null;
  }
}

/**
 * Checks if the key event represents the expand tool keyboard shortcut (Ctrl+O).
 */
export function getIsExpandToolShortcut(
  key: any,
  inputChar?: string,
): boolean {
  return isCtrlKey({
    inputChar,
    key,
    letter: "o",
    ctrlCode: 15,
  });
}

/**
 * Formats a duration in seconds into a readable string (e.g. "45s" or "2m 15s").
 */
export function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

// Backward-compatible alias
export const formatTime2 = formatTime;

/**
 * Formats token counts into a readable string (e.g. "500 tokens" or "1.5k tokens").
 */
export function formatTokens(tokens: number): string {
  if (tokens < 1000) {
    return `${tokens} tokens`;
  }
  return `${(tokens / 1000).toFixed(1)}k tokens`;
}

/**
 * Delays execution for the specified number of milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a debounced function that delays invoking fn until after delayMs milliseconds
 * have elapsed since the last time the debounced function was invoked.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number,
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delayMs);
  };
}

// Backward-compatible alias export & no-op initializer
export function mo(): void {}
