import * as fs from "fs";
import {
  AUTH_PROVIDERS,
  INTERNAL_TEAM_DISABLE_FLAG,
  INTERNAL_TEAM_FLAG,
} from "../../shared/src/constants.ts";
import { Un } from "../auth/anthropic.ts";
import { Qn } from "../auth/codex.ts";
import { Kn } from "../auth/copilot.ts";
import { eo } from "../tui/anthropic-auth.tsx";
import { oo } from "../tui/codex-auth.tsx";
import { so } from "../tui/copilot-auth.tsx";
import { getConfigFile } from "./auth/auth-paths.ts";
import { parseJSON } from "./utils.ts";

export interface ProviderConfig {
  id: string;
  displayName: string;
  description: string;
  requiresAuth?: boolean;
  hidden?: boolean;
  authComponent?: React.ComponentType<any>;
  checkAuth?: () => Promise<boolean>;
}

export interface ProviderOption {
  label: string;
  value: string;
}

export const providerConfigs: Record<string, ProviderConfig> = Object.fromEntries(
  Object.values(AUTH_PROVIDERS).map((p) => [
    p.id,
    {
      id: p.id,
      displayName: p.label,
      description: p.description,
      requiresAuth: p.requiresAuth,
      hidden: !p.visibleInNormalMode,
    },
  ]),
);

if (providerConfigs.anthropic) {
  providerConfigs.anthropic.authComponent = eo;
  providerConfigs.anthropic.checkAuth = async () =>
    !!(await Un.getValidAccessToken());
}

if (providerConfigs["github-copilot"]) {
  providerConfigs["github-copilot"].authComponent = so;
  providerConfigs["github-copilot"].checkAuth = async () =>
    !!(await Kn.getValidAccessToken());
}

if (providerConfigs.codex) {
  providerConfigs.codex.authComponent = oo;
  providerConfigs.codex.checkAuth = async () =>
    !!(await Qn.getValidAccessToken());
}

// Backward-compatible alias for minified variable `io`
export const io = providerConfigs;

/**
 * Gets human-readable display name for an LLM provider.
 */
export function getProviderDisplayName(providerId?: string): string {
  if (providerId) {
    return (
      AUTH_PROVIDERS[providerId as keyof typeof AUTH_PROVIDERS]?.label ??
      providerId
    );
  }
  return "None";
}

/**
 * Retrieves configuration for a given LLM provider ID.
 */
export function getProviderConfig(
  providerId: string,
): ProviderConfig | undefined {
  return providerConfigs[providerId];
}

/**
 * Checks if the internal team flag (--co) is present in command-line arguments.
 */
export function isInternalTeamFlagPresent(): boolean {
  return process.argv.includes(INTERNAL_TEAM_FLAG);
}

/**
 * Checks if the internal team disable flag (--xco) is present in command-line arguments.
 */
export function isInternalTeamDisableFlagPresent(): boolean {
  return process.argv.includes(INTERNAL_TEAM_DISABLE_FLAG);
}

/**
 * Checks if internal team flag / OAuth enforcement is active.
 */
export function isInternalTeamFlagEnforced(): boolean {
  if (isInternalTeamDisableFlagPresent()) {
    return false;
  }
  if (isInternalTeamFlagPresent()) {
    return true;
  }
  try {
    const configFile = getConfigFile();
    const parsed = parseJSON<{ forceOAuth?: boolean }>(
      fs.readFileSync(configFile, "utf-8"),
    );
    return parsed?.forceOAuth ?? false;
  } catch {
    return false;
  }
}

/**
 * Returns the list of provider options formatted for selection prompts.
 */
export function getProviderOptions(): ProviderOption[] {
  const isEnforced = isInternalTeamFlagEnforced();
  return Object.values(providerConfigs)
    .filter((p) => !p.hidden || isEnforced)
    .map((p) => ({
      label: `${p.displayName} (${p.description})`,
      value: p.id,
    }));
}

// Backward-compatible alias export & no-op initializer
export function uo(): void {}
