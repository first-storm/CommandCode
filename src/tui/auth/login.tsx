import React, { useEffect, useState } from "react";
import { Box, render, Text } from "ink";
import Spinner from "ink-spinner";
import figures from "figures";
import { Command } from "commander";
import { cancel, intro, isCancel, note, select } from "@clack/prompts";
import { cr } from "../colors.ts";
import { LoginWithApiKey, LoginResult, Yb } from "../login-with-api-key.tsx";
import { AuthCredentials } from "../../utils/auth/auth-flow.ts";
import {
  getPersistedAuth,
  PersistedAuthResult,
} from "../../utils/auth/auth-file.ts";
import {
  formatAlreadyLoggedInStyled,
  formatLoginSuccessStyled,
} from "../../utils/auth/auth-messages.ts";
import { detectAndTrackFirstInstall } from "../../utils/detect-first-install.ts";
import { dlog } from "../../utils/dlog.ts";
import { getApiEnv } from "../../utils/env.ts";
import { heading } from "../../utils/heading.ts";
import {
  getProviderOptions,
  isInternalTeamFlagEnforced,
  ProviderOption,
} from "../../utils/provider-config.ts";
import { updateUserConfig } from "../../utils/user-config.ts";
import { performAnthropicAuth } from "../../commands/auth/anthropic-auth.ts";
import { performCodexAuth } from "../../commands/auth/codex-auth.ts";
import { performCopilotAuth } from "../../commands/auth/copilot-auth.ts";
import {
  AuthorizationDeniedError,
  LoginCancelledError,
} from "../../commands/auth/errors.ts";

export interface LoadingIndicatorProps {
  message: string;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  message,
}) => (
  <>
    <Text color={cr.CYAN}>
      <Spinner type="dots" />
    </Text>
    <Text> {message}</Text>
  </>
);

export interface SuccessIndicatorProps {
  message: string;
}

export const SuccessIndicator: React.FC<SuccessIndicatorProps> = ({
  message,
}) => (
  <>
    <Text color={cr.GREEN}>{figures.tick}</Text>
    <Text> {message}</Text>
  </>
);

export interface StatusContainerProps {
  children?: React.ReactNode;
}

export const StatusContainer: React.FC<StatusContainerProps> = ({
  children,
}) => (
  <Box flexDirection="column">
    <Text> </Text>
    <Box>{children}</Box>
  </Box>
);

export interface TaskSpinnerProps<T = unknown> {
  loadingMessage: string;
  successMessage: string;
  task: () => Promise<T>;
  onComplete: (result: T) => void;
  showSuccessState?: boolean;
}

export function TaskSpinner<T = unknown>({
  loadingMessage,
  successMessage,
  task,
  onComplete,
  showSuccessState = true,
}: TaskSpinnerProps<T>) {
  const [status, setStatus] = useState<"loading" | "success" | "done">(
    "loading",
  );
  const [result, setResult] = useState<T | null>(null);

  useEffect(() => {
    task().then((res) => {
      setResult(res);
      setStatus(showSuccessState ? "success" : "done");
    });
  }, [task, showSuccessState]);

  useEffect(() => {
    if (status === "done" && result !== null) {
      onComplete(result);
    }
    if (status === "success" && result !== null) {
      const timer = setTimeout(() => onComplete(result), 100);
      return () => clearTimeout(timer);
    }
  }, [status, result, onComplete]);

  if (status === "done") {
    return null;
  }

  return (
    <StatusContainer>
      {status === "loading" ? (
        <LoadingIndicator message={loadingMessage} />
      ) : (
        <SuccessIndicator message={successMessage} />
      )}
    </StatusContainer>
  );
}

export interface ExistingAuthResult {
  isAuthenticated: boolean;
  userName?: string;
}

export async function checkExistingAuth(
  env?: string,
): Promise<ExistingAuthResult> {
  const auth = await getPersistedAuth(env);
  if (auth.authenticated) {
    return {
      isAuthenticated: true,
      userName: auth.userName,
    };
  }
  return {
    isAuthenticated: false,
  };
}

export function getAuthFileName(env?: string): string {
  switch (env) {
    case "local":
      return "auth.local.json";
    case "staging":
      return "auth.staging.json";
    default:
      return "auth.json";
  }
}

export function buildAlreadyLoggedInMessage(userName?: string): string {
  return formatAlreadyLoggedInStyled(userName);
}

export function buildSuccessMessage(
  userName?: string,
  authFileName?: string,
): string {
  return formatLoginSuccessStyled({
    userName,
    authFileName,
  });
}

export interface LoginFlowResult {
  success: boolean;
  config?: AuthCredentials;
  reason?: string;
  message?: string;
}

export function isLoginSuccess(result: LoginFlowResult): boolean {
  return result.success;
}

export function isLoginDenied(result: LoginFlowResult): boolean {
  return result.reason === "denied";
}

export function isLoginCancelled(result: LoginFlowResult): boolean {
  return result.reason === "cancelled";
}

export function createLoginError(result: LoginFlowResult): Error {
  if (isLoginDenied(result)) {
    return new AuthorizationDeniedError(result.message);
  }
  if (isLoginCancelled(result)) {
    return new LoginCancelledError(result.message);
  }
  return new Error(result.message || "Login failed");
}

export function processLoginResult(result: LoginFlowResult): {
  success: boolean;
  userName?: string;
  error?: Error;
} {
  if (isLoginSuccess(result)) {
    return {
      success: true,
      userName: result.config?.userName,
    };
  }
  return {
    success: false,
    error: createLoginError(result),
  };
}

export function needsProviderSelection(options: ProviderOption[]): boolean {
  return options.length > 1;
}

export function getDefaultProvider(options: ProviderOption[]): string {
  return options[0]?.value ?? "";
}

export function isAnthropicProvider(provider: string): boolean {
  return provider === "anthropic";
}

export function isCopilotProvider(provider: string): boolean {
  return provider === "github-copilot";
}

export function isCodexProvider(provider: string): boolean {
  return provider === "codex";
}

export function isUserCancellation(error: unknown): boolean {
  return (
    error instanceof LoginCancelledError ||
    error instanceof AuthorizationDeniedError
  );
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}

export function showAuthIntro(): void {
  console.log("\n");
  intro(
    heading({
      text: "Command Code Authentication",
    }),
  );
}

export async function promptProviderSelection(
  options: ProviderOption[],
): Promise<string> {
  const selected = await select({
    message: "Select provider",
    options,
  });
  if (isCancel(selected)) {
    cancel(`${figures.cross} No provider selected.`);
    throw new LoginCancelledError("No provider selected");
  }
  return selected as string;
}

export async function selectProvider(): Promise<string> {
  const options = getProviderOptions();
  if (needsProviderSelection(options)) {
    return promptProviderSelection(options);
  }
  return getDefaultProvider(options);
}

export function showLoginCancelMessage(message: string): void {
  cancel(`${figures.cross} ${message}`);
}

export function showAnthropicAuthNote(): void {
  note(
    "Command Code authentication complete. Now authenticating with Anthropic...",
  );
}

export function printMessage(message: string): void {
  console.log("");
  console.log(message);
  console.log("");
}

export function renderTaskWithSpinner<T = unknown>(
  loadingMessage: string,
  successMessage: string,
  task: () => Promise<T>,
  showSuccessState: boolean = true,
): Promise<T> {
  return new Promise((resolve) => {
    const handleComplete = (result: T) => {
      unmount();
      resolve(result);
    };
    const { unmount } = render(
      <TaskSpinner
        loadingMessage={loadingMessage}
        successMessage={successMessage}
        task={task}
        onComplete={handleComplete}
        showSuccessState={showSuccessState}
      />,
      {
        stdout: process.stdout,
        stderr: process.stderr,
        stdin: process.stdin,
      },
    );
  });
}

export function runLoginWithApiKeyFlow(): Promise<LoginFlowResult> {
  return new Promise((resolve) => {
    const { unmount } = render(
      <LoginWithApiKey
        onComplete={(result: LoginFlowResult) => {
          setTimeout(() => {
            unmount();
            resolve(result);
          }, 100);
        }}
      />,
      {
        stdin: process.stdin,
        stdout: process.stdout,
        stderr: process.stderr,
        exitOnCtrlC: false,
      },
    );
  });
}

export interface AuthCheckSpinnerProps {
  env?: string;
  onComplete: (result: ExistingAuthResult) => void;
}

export const AuthCheckSpinner: React.FC<AuthCheckSpinnerProps> = ({
  env,
  onComplete,
}) => {
  const [status, setStatus] = useState<
    "checking" | "logged_in" | "not_logged_in"
  >("checking");
  const [authResult, setAuthResult] = useState<ExistingAuthResult | null>(null);

  useEffect(() => {
    checkExistingAuth(env).then((res) => {
      setAuthResult(res);
      setStatus(res.isAuthenticated ? "logged_in" : "not_logged_in");
    });
  }, [env]);

  useEffect(() => {
    if (status !== "checking" && authResult !== null) {
      const timer = setTimeout(() => onComplete(authResult), 100);
      return () => clearTimeout(timer);
    }
  }, [status, authResult, onComplete]);

  return (
    <StatusContainer>
      {status === "checking" && (
        <LoadingIndicator message="Checking authentication status..." />
      )}
      {status === "logged_in" && <SuccessIndicator message="Authenticated" />}
      {status === "not_logged_in" && (
        <SuccessIndicator message="Ready to log in" />
      )}
    </StatusContainer>
  );
};

export async function checkAuthWithSpinner(
  env?: string,
): Promise<ExistingAuthResult> {
  return new Promise((resolve) => {
    const { unmount } = render(
      <AuthCheckSpinner
        env={env}
        onComplete={(res) => {
          unmount();
          resolve(res);
        }}
      />,
      {
        stdout: process.stdout,
        stderr: process.stderr,
        stdin: process.stdin,
      },
    );
  });
}

export async function saveConfigWithSpinner(provider: string): Promise<void> {
  await renderTaskWithSpinner(
    "Saving configuration...",
    "Configuration saved",
    () =>
      updateUserConfig({
        provider,
      }),
    true,
  );
}

export async function executeLoginFlow(): Promise<string | undefined> {
  const flowResult = await runLoginWithApiKeyFlow();
  const processed = processLoginResult(flowResult);
  if (!processed.success) {
    if (processed.error) {
      showLoginCancelMessage(processed.error.message);
      throw processed.error;
    }
    throw new Error("Login failed");
  }
  return processed.userName;
}

export async function handleProviderAuth(provider: string): Promise<void> {
  dlog("[Auth] handleProviderAuth", provider);
  if (isAnthropicProvider(provider)) {
    showAnthropicAuthNote();
    await performAnthropicAuth();
    return;
  }
  if (isCopilotProvider(provider)) {
    dlog("[Auth] starting copilot auth flow");
    note(
      "Command Code authentication complete. Now authenticating with GitHub Copilot...",
    );
    await performCopilotAuth();
    return;
  }
  if (isCodexProvider(provider)) {
    dlog("[Auth] starting codex auth flow");
    note(
      "Command Code authentication complete. Now authenticating with ChatGPT (Codex)...",
    );
    const result = await performCodexAuth();
    if (!result.success) {
      throw new Error(result.error ?? "Codex authentication failed");
    }
  }
}

export async function finalizeLogin(
  provider: string,
  userName?: string,
  env?: string,
): Promise<void> {
  await saveConfigWithSpinner(provider);
  printMessage(buildSuccessMessage(userName, getAuthFileName(env)));
}

export async function runLogin(): Promise<boolean> {
  const env = getApiEnv();
  const authStatus = await checkAuthWithSpinner(env);
  if (authStatus.isAuthenticated) {
    printMessage(buildAlreadyLoggedInMessage(authStatus.userName));
    return true;
  }
  showAuthIntro();
  const userName = await executeLoginFlow();
  detectAndTrackFirstInstall().catch(() => {});
  let provider = "command-code";
  if (isInternalTeamFlagEnforced()) {
    provider = await selectProvider();
    await handleProviderAuth(provider);
  }
  await finalizeLogin(provider, userName, env);
  return true;
}

export async function loginAction(): Promise<void> {
  try {
    await runLogin();
    process.exit(0);
  } catch (err) {
    if (isUserCancellation(err)) {
      process.exit(0);
    }
    console.error(`${figures.cross} Login failed:`, getErrorMessage(err));
    process.exit(1);
  }
}

export const loginCommand = new Command("login")
  .description("Login with Command Code account")
  .allowUnknownOption()
  .allowExcessArguments()
  .action(loginAction);

export {
  AuthCheckSpinner as dE,
  LoadingIndicator as lE,
  SuccessIndicator as cE,
  StatusContainer as uE,
  loginCommand as mE,
  getErrorMessage as getErrorMessage2,
};

export function hE(): void {}
export default loginCommand;
