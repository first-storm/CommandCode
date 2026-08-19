import { Un } from "../../auth/anthropic.ts";
import { Qn } from "../../auth/codex.ts";
import { Kn } from "../../auth/copilot.ts";
import { checkAuthStatus, getAuthKey } from "./auth-file.ts";

export type AuthFlowState =
  | "initializing"
  | "waiting_browser"
  | "browser_success"
  | "success"
  | "denied"
  | "invalid_key"
  | "manual_entry"
  | "validating"
  | "error"
  | string;

export type AuthStatusColor = "green" | "red" | "yellow" | "cyan";

export interface ProviderAuthStatus {
  authenticated: boolean;
  provider: string;
  token?: string | null;
  userName?: string;
  error?: string;
}

/**
 * Returns the color token for displaying the given authentication state.
 */
export function getAuthStatusColor(state: AuthFlowState): AuthStatusColor {
  switch (state) {
    case "browser_success":
    case "success":
      return "green";
    case "denied":
    case "error":
    case "invalid_key":
      return "red";
    case "manual_entry":
      return "yellow";
    default:
      return "cyan";
  }
}

/**
 * Returns user-facing guidance text for the current auth step.
 */
export function getAuthHelpText(state: AuthFlowState): string {
  switch (state) {
    case "waiting_browser":
      return "Authorize in browser, or paste API key here";
    case "invalid_key":
      return "That key was invalid. Try again.";
    default:
      return "Paste your API key and press Enter";
  }
}

/**
 * Returns the label preceding the browser URL during auth.
 */
export function getAuthUrlLabel(state: AuthFlowState): string {
  if (state === "waiting_browser") {
    return "Login:";
  }
  return "Get API key:";
}

/**
 * Checks authentication status for Anthropic provider.
 */
export async function checkAnthropicAuth(): Promise<ProviderAuthStatus> {
  try {
    const token = await Un.getValidAccessToken();
    return {
      authenticated: !!token,
      provider: "anthropic",
      token: token ?? null,
    };
  } catch (err) {
    return {
      authenticated: false,
      provider: "anthropic",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Checks authentication status for Codex provider.
 */
export async function checkCodexAuth(): Promise<ProviderAuthStatus> {
  try {
    const token = await Qn.getValidAccessToken();
    return {
      authenticated: !!token,
      provider: "codex",
      token: token ?? null,
    };
  } catch (err) {
    return {
      authenticated: false,
      provider: "codex",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Checks authentication status for GitHub Copilot provider.
 */
export async function checkCopilotAuth(): Promise<ProviderAuthStatus> {
  try {
    const token = await Kn.getValidAccessToken();
    return {
      authenticated: !!token,
      provider: "github-copilot",
      token: token ?? null,
    };
  } catch (err) {
    return {
      authenticated: false,
      provider: "github-copilot",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Checks authentication status for Command Code API key.
 */
export async function checkCommandCodeAuth(
  env?: string,
): Promise<ProviderAuthStatus> {
  try {
    const status = await checkAuthStatus(env);
    return {
      authenticated: status.authenticated,
      provider: "command-code",
      token: status.apiKey,
      userName: status.userName,
    };
  } catch (err) {
    return {
      authenticated: false,
      provider: "command-code",
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Checks active auth status for a specific provider, or defaults to Command Code API key.
 */
export async function checkActiveAuthStatus(
  provider?: string,
  env?: string,
): Promise<ProviderAuthStatus> {
  switch (provider) {
    case "anthropic":
      return checkAnthropicAuth();
    case "codex":
      return checkCodexAuth();
    case "github-copilot":
      return checkCopilotAuth();
    default:
      return checkCommandCodeAuth(env);
  }
}

/**
 * Checks authentication status across all supported providers.
 */
export async function checkAllProvidersAuth(
  env?: string,
): Promise<Record<string, ProviderAuthStatus>> {
  const [commandCode, anthropic, codex, copilot] = await Promise.all([
    checkCommandCodeAuth(env),
    checkAnthropicAuth(),
    checkCodexAuth(),
    checkCopilotAuth(),
  ]);

  return {
    "command-code": commandCode,
    anthropic,
    codex,
    "github-copilot": copilot,
  };
}

// Backward compatibility initializer
export function Jb(): void {}
