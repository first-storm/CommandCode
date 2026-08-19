import * as fs from "fs";
import * as fsPromises from "fs/promises";
import * as path from "path";
import {
  DEFAULT_MODEL_ID,
  MODEL_ALIASES,
} from "../../shared/src/constants.ts";
import { Un } from "../auth/anthropic.ts";
import { Qn } from "../auth/codex.ts";
import { Kn } from "../auth/copilot.ts";
import { Ln } from "../auth/index.ts";
import { getConfigFile } from "./auth/auth-paths.ts";
import { On } from "./constants.ts";
import { dlog } from "./dlog.ts";
import {
  isInternalTeamDisableFlagPresent,
  isInternalTeamFlagPresent,
} from "./provider-config.ts";
import { parseJSON } from "./utils.ts";

export interface UserConfig {
  model?: string;
  provider?: string;
  forceOAuth?: boolean;
  tasteLearning?: boolean;
  reasoningEffort?: Record<string, string>;
  compactMode?: "default" | "fast";
  installed?: boolean;
  [key: string]: unknown;
}

export interface OAuthCredentials {
  token?: string;
  oauthProvider?: string;
}

export const OAUTH_PROVIDERS = ["anthropic", "github-copilot", "codex"];
export const Qr = OAUTH_PROVIDERS;

export let oauthEnforcedCache: boolean | null = null;
export let Gr = oauthEnforcedCache;

export let compactModeCache: "default" | "fast" | null = null;
export let Vr = compactModeCache;

export let diskDefaultModelCache: string | null = null;
export let Kr = diskDefaultModelCache;

export let runtimeModelOverride: string | undefined;
export let Yr = runtimeModelOverride;

export let runtimeSessionModel: string | undefined;
export let Jr = runtimeSessionModel;

/**
 * Reads and parses the user configuration file (~/.commandcode/config.json).
 */
export async function loadUserConfig(): Promise<UserConfig> {
  try {
    const configFile = getConfigFile();
    const content = await fsPromises.readFile(configFile, "utf-8");
    return parseJSON<UserConfig>(content) || {};
  } catch {
    return {};
  }
}

/**
 * Saves user configuration to disk using secure 0o600 file permissions.
 */
export async function saveUserConfig(config: UserConfig): Promise<void> {
  try {
    const configFile = getConfigFile();
    const configDir = path.dirname(configFile);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(configFile, JSON.stringify(config, null, 2), "utf-8");
    fs.chmodSync(configFile, 0o600);
  } catch (error) {
    throw new Error(`Failed to save user config: ${error}`);
  }
}

/**
 * Updates user configuration by shallow-merging provided updates.
 */
export async function updateUserConfig(
  updates: Partial<UserConfig>,
): Promise<void> {
  const currentConfig = await loadUserConfig();
  const currentModel = currentConfig.model;
  const merged: UserConfig = {
    ...currentConfig,
    ...updates,
    model: updates.model ?? currentModel,
  };
  await saveUserConfig(merged);
}

/**
 * Checks whether taste learning is enabled in user configuration.
 */
export async function isTasteLearningEnabled(): Promise<boolean> {
  return (await loadUserConfig()).tasteLearning ?? true;
}

/**
 * Enables or disables taste learning in user configuration.
 */
export async function setTasteLearning({
  tasteLearning,
}: {
  tasteLearning: boolean;
}): Promise<void> {
  await updateUserConfig({ tasteLearning });
}

/**
 * Determines whether OAuth authentication is enforced via flag or stored configuration.
 */
export async function isOAuthEnforced(): Promise<boolean> {
  if (oauthEnforcedCache !== null) {
    return oauthEnforcedCache;
  }
  if (isInternalTeamDisableFlagPresent()) {
    dlog("[Auth] OAuth disabled via --xco flag");
    await updateUserConfig({ forceOAuth: false });
    oauthEnforcedCache = false;
    Gr = false;
    return false;
  }
  if (isInternalTeamFlagPresent()) {
    dlog("[Auth] OAuth enabled via --co flag");
    const current = await loadUserConfig();
    const resolved = await resolveOAuthProvider({
      currentProvider: current.provider,
    });
    dlog("[Auth] --co resolved provider", resolved);
    await updateUserConfig({
      provider: resolved,
      forceOAuth: true,
    });
    oauthEnforcedCache = true;
    Gr = true;
    return true;
  }
  const config = await loadUserConfig();
  oauthEnforcedCache = config.forceOAuth ?? false;
  Gr = oauthEnforcedCache;
  if (oauthEnforcedCache) {
    dlog("[Auth] using OAuth (persisted from previous --co)");
  }
  return oauthEnforcedCache;
}

/**
 * Resolves which OAuth provider to fallback to if not already configured.
 */
export async function resolveOAuthProvider({
  currentProvider,
}: {
  currentProvider?: string | null;
}): Promise<string> {
  if (currentProvider && OAUTH_PROVIDERS.includes(currentProvider)) {
    return currentProvider;
  }
  const copilotToken = await Ln.get("github-copilot");
  const codexToken = await Ln.get("codex");
  await Ln.get("anthropic");

  const resolved = copilotToken
    ? "github-copilot"
    : codexToken
      ? "codex"
      : "anthropic";
  dlog("[Auth] resolveOAuthProvider fallback", {
    from: currentProvider,
    to: resolved,
  });
  return resolved;
}

/**
 * Validates that an OAuth token exists if the chosen provider requires one.
 */
export function validateOAuthToken({
  token,
  provider,
}: {
  token?: string | null;
  provider?: string;
}): void {
  if (provider && OAUTH_PROVIDERS.includes(provider) && !token) {
    throw new Error(On);
  }
}

/**
 * Retrieves valid OAuth credentials for the specified provider.
 */
export async function getOAuthCredentials({
  provider,
}: {
  provider?: string;
}): Promise<OAuthCredentials> {
  switch (provider) {
    case "anthropic":
      return {
        token: await Un.getValidAccessToken(),
        oauthProvider: "anthropic",
      };
    case "github-copilot":
      return {
        token: await Kn.getValidAccessToken(),
        oauthProvider: "github-copilot",
      };
    case "codex":
      return {
        token: await Qn.getValidAccessToken(),
        oauthProvider: "codex",
      };
    default:
      return {
        token: undefined,
        oauthProvider: undefined,
      };
  }
}

/**
 * Reads the default model configured on disk, caching the result in memory.
 */
export function readDiskDefaultModel(): string {
  if (diskDefaultModelCache !== null) {
    return diskDefaultModelCache;
  }
  try {
    const configFile = getConfigFile();
    const config =
      parseJSON<UserConfig>(fs.readFileSync(configFile, "utf-8")) || {};
    diskDefaultModelCache = config.model ?? DEFAULT_MODEL_ID;
  } catch {
    diskDefaultModelCache = DEFAULT_MODEL_ID;
  }
  Kr = diskDefaultModelCache;
  return diskDefaultModelCache;
}

/**
 * Resolves the active model selection taking overrides, session models, and disk config into account.
 */
export async function getSelectedModel(): Promise<string> {
  return (
    runtimeModelOverride || runtimeSessionModel || readDiskDefaultModel()
  );
}

/**
 * Sets a runtime model override (e.g. from CLI flag or prompt).
 */
export function setModelOverride(model?: string): void {
  runtimeModelOverride = model;
  Yr = runtimeModelOverride;
}

/**
 * Clears the runtime model override.
 */
export function clearModelOverride(): void {
  runtimeModelOverride = undefined;
  Yr = undefined;
}

/**
 * Sets the active session model.
 */
export function setSessionModel(model?: string): void {
  runtimeSessionModel = model;
  Jr = runtimeSessionModel;
}

/**
 * Checks if a runtime model override or session model is active.
 */
export function hasRuntimeModelSelection(): boolean {
  return (
    runtimeModelOverride !== undefined || runtimeSessionModel !== undefined
  );
}

/**
 * Determines whether a resumed session's model should be adopted.
 */
export function shouldAdoptResumedModel({
  inTuiResume,
}: {
  inTuiResume?: boolean;
}): boolean {
  return Boolean(inTuiResume) || !hasRuntimeModelSelection();
}

/**
 * Returns currently configured model (synchronous).
 */
export function getConfiguredModel(): string {
  return (
    runtimeModelOverride || runtimeSessionModel || readDiskDefaultModel()
  );
}

/**
 * Sets the active model selection.
 */
export function setSelectedModel(options: { model?: string }): void {
  setSessionModel(options.model);
}

/**
 * Persists a new default model to disk config.
 */
export async function persistDefaultModel(options: {
  model: string;
}): Promise<void> {
  await updateUserConfig({
    model: options.model,
  });
  diskDefaultModelCache = options.model;
  Kr = diskDefaultModelCache;
}

/**
 * Gets reasoning effort setting for a specific model ID.
 */
export function getReasoningEffort(modelId: string): string | undefined {
  try {
    const configFile = getConfigFile();
    const config =
      parseJSON<UserConfig>(fs.readFileSync(configFile, "utf-8")) || {};
    return config.reasoningEffort?.[modelId];
  } catch {
    return undefined;
  }
}

/**
 * Sets or removes reasoning effort configuration for a given model ID.
 */
export async function setReasoningEffort({
  modelId,
  effort,
}: {
  modelId: string;
  effort?: string;
}): Promise<void> {
  const currentConfig = await loadUserConfig();
  const reasoningEffort = {
    ...(currentConfig.reasoningEffort ?? {}),
  };
  if (effort === undefined) {
    delete reasoningEffort[modelId];
    await updateUserConfig({ reasoningEffort });
    return;
  }
  reasoningEffort[modelId] = effort;
  await updateUserConfig({ reasoningEffort });
}

/**
 * Checks if experimental features are enabled via CLI flag.
 */
export function isExperimentalEnabled(): boolean {
  return process.argv.includes("--experimental");
}

/**
 * Migrates deprecated model aliases in user config to their modern counterparts.
 */
export async function migrateDeprecatedModel(): Promise<void> {
  try {
    const config = await loadUserConfig();
    if (!config.model) {
      return;
    }
    const upgraded =
      MODEL_ALIASES[config.model as keyof typeof MODEL_ALIASES];
    if (!upgraded) {
      return;
    }
    dlog(`[Migration] Upgrading model ${config.model} → ${upgraded}`);
    await saveUserConfig({
      ...config,
      model: upgraded,
    });
    diskDefaultModelCache = upgraded;
    Kr = upgraded;
  } catch (error) {
    dlog(`[Migration] Failed to migrate model: ${error}`);
  }
}

/**
 * Gets compact mode setting ("default" or "fast").
 */
export function getCompactMode(): "default" | "fast" {
  if (compactModeCache !== null) {
    return compactModeCache;
  }
  try {
    const configFile = getConfigFile();
    const config =
      parseJSON<UserConfig>(fs.readFileSync(configFile, "utf-8")) || {};
    const mode = config.compactMode;
    compactModeCache =
      mode === "default" || mode === "fast" ? mode : "default";
    Vr = compactModeCache;
    return compactModeCache;
  } catch {
    compactModeCache = "default";
    Vr = "default";
    return "default";
  }
}

/**
 * Sets compact mode in user config and cache.
 */
export async function setCompactMode({
  mode,
}: {
  mode: "default" | "fast";
}): Promise<void> {
  compactModeCache = mode;
  Vr = mode;
  await updateUserConfig({ compactMode: mode });
}

// Backward-compatible alias export & no-op initializer
export function to(): void {}
