import figures from "figures";
import picocolors from "picocolors";

export interface LoginSuccessOptions {
  userName?: string | null;
  authFileName?: string;
  providerLabel?: string;
  providerWarning?: string;
}

/**
 * Checks if a given username represents a generic placeholder rather than a real account name.
 */
export function isGenericUserName(userName?: string | null): boolean {
  return !userName || userName === "API Key" || userName === "Manual API Key";
}

/**
 * Formats a plain user suffix (e.g. " as john_doe").
 */
export function formatUserSuffix(userName?: string | null): string {
  if (isGenericUserName(userName)) {
    return "";
  }
  return ` as ${userName}`;
}

/**
 * Formats a colored user suffix with cyan highlighting.
 */
export function formatColoredUserSuffix(userName?: string | null): string {
  if (isGenericUserName(userName)) {
    return "";
  }
  return ` as ${picocolors.cyan(userName as string)}`;
}

/**
 * Formats an "Already logged in" message without styling.
 */
export function formatAlreadyLoggedIn(userName?: string | null): string {
  return `Already logged in${formatUserSuffix(userName)}`;
}

/**
 * Formats the "Run cmd to get started." help line.
 */
export function getStartedLine(): string {
  return `${picocolors.dim("Run")} ${picocolors.cyan("cmd")} ${picocolors.dim("to get started.")}`;
}

/**
 * Formats the login success suffix depending on whether a generic user or custom provider is used.
 */
export function getLoginSuccessSuffix(
  userName?: string | null,
  providerLabel?: string,
): string {
  if (isGenericUserName(userName)) {
    if (providerLabel) {
      return "";
    }
    return " successfully";
  }
  return formatColoredUserSuffix(userName);
}

/**
 * Formats a multi-line styled banner shown on successful login.
 */
export function formatLoginSuccessStyled({
  userName,
  authFileName = "auth.json",
  providerLabel,
  providerWarning,
}: LoginSuccessOptions): string {
  const suffix = getLoginSuccessSuffix(userName, providerLabel);
  const provider = providerLabel
    ? ` with ${picocolors.cyan(providerLabel)}`
    : "";
  const lines = [
    `${picocolors.green(figures.tick)} ${picocolors.bold("Logged in")}${suffix}${provider}`,
  ];

  if (providerWarning) {
    lines.push(
      `  ${picocolors.yellow(figures.warning)} ${picocolors.yellow(providerWarning)}`,
    );
  }

  lines.push(
    "",
    `${picocolors.dim("API key stored in")} ${picocolors.cyan(`~/.commandcode/${authFileName}`)}`,
    getStartedLine(),
  );

  return lines.join("\n");
}

/**
 * Formats a multi-line styled banner shown when user is already logged in.
 */
export function formatAlreadyLoggedInStyled(userName?: string | null): string {
  const userSuffix = formatColoredUserSuffix(userName);
  return [
    `${picocolors.green(figures.tick)} ${picocolors.bold("Already logged in")}${userSuffix}`,
    "",
    getStartedLine(),
  ].join("\n");
}

/**
 * Formats logout success message.
 */
export function formatLogoutSuccess(userName?: string | null): string {
  if (isGenericUserName(userName)) {
    return "Logged out successfully";
  }
  return `Logged out as ${userName}`;
}

/**
 * Formats a message indicating the user is not authenticated.
 */
export function formatNotAuthenticated(): string {
  return "Not currently authenticated";
}

/**
 * Formats a logout failure message.
 */
export function formatLogoutFailed(error: string): string {
  return `Logout failed: ${error}`;
}

/**
 * Formats logout warning lines if any warnings are present.
 */
export function formatLogoutWarnings(warnings: string[]): string {
  if (warnings.length === 0) {
    return "";
  }
  return `Warnings: ${warnings.join(", ")}`;
}

/**
 * Formats an authentication cancelled message.
 */
export function formatAuthCancelled(): string {
  return "Authentication cancelled";
}

/**
 * Formats an authentication error banner.
 */
export function formatAuthErrorBanner(error: string): string {
  return `${picocolors.red(figures.cross)} ${picocolors.red(`Authentication error: ${error}`)}`;
}

/**
 * Formats an authentication status display banner.
 */
export function formatAuthStatusBanner(
  provider: string,
  userName?: string | null,
): string {
  const userText = formatColoredUserSuffix(userName);
  return `${picocolors.green(figures.tick)} ${picocolors.bold("Authenticated")}${userText} (${picocolors.cyan(provider)})`;
}

// Backward compatibility initializer
export function ks(): void {}
