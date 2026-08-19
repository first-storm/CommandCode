import React, { useEffect, useState } from "react";
import { Box, render, Text } from "ink";
import Spinner from "ink-spinner";
import figures from "figures";
import picocolors from "picocolors";
import { Command } from "commander";
import { cr } from "../colors.ts";
import { getUserName } from "../../utils/auth/auth-file.ts";
import { formatLogoutSuccess } from "../../utils/auth/auth-messages.ts";
import { LogoutResult, performLogout } from "../../utils/auth/logout.ts";

export interface LoadingIndicatorProps {
  userName?: string;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  userName,
}) => {
  const text = userName ? `Logging out ${userName}...` : "Logging out...";
  return (
    <>
      <Text color={cr.CYAN}>
        <Spinner type="dots" />
      </Text>
      <Text> {text}</Text>
    </>
  );
};

export interface SuccessIndicatorProps {
  userName?: string;
  wasAuthenticated?: boolean;
}

export const SuccessIndicator: React.FC<SuccessIndicatorProps> = ({
  userName,
  wasAuthenticated,
}) => {
  const message =
    wasAuthenticated === false
      ? "Not currently authenticated"
      : formatLogoutSuccess(userName);
  return (
    <>
      <Text color={cr.GREEN}>{figures.tick}</Text>
      <Text> {message}</Text>
    </>
  );
};

export interface ErrorIndicatorProps {
  errorMessage: string;
}

export const ErrorIndicator: React.FC<ErrorIndicatorProps> = ({
  errorMessage,
}) => (
  <>
    <Text color={cr.RED}>{figures.cross}</Text>
    <Text color={cr.RED}> Logout failed: {errorMessage}</Text>
  </>
);

export interface StatusDisplayProps {
  status: "loading" | "success" | "error" | string;
  errorMessage?: string;
  userName?: string;
  wasAuthenticated?: boolean;
}

export const StatusDisplay: React.FC<StatusDisplayProps> = ({
  status,
  errorMessage = "",
  userName,
  wasAuthenticated,
}) => {
  switch (status) {
    case "loading":
      return <LoadingIndicator userName={userName} />;
    case "success":
      return (
        <SuccessIndicator
          userName={userName}
          wasAuthenticated={wasAuthenticated}
        />
      );
    default:
      return <ErrorIndicator errorMessage={errorMessage} />;
  }
};

export interface LogoutSpinnerProps {
  onComplete: (result: LogoutResult) => void;
  userName?: string;
}

export const LogoutSpinner: React.FC<LogoutSpinnerProps> = ({
  onComplete,
  userName,
}) => {
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [logoutResult, setLogoutResult] = useState<LogoutResult | null>(null);

  useEffect(() => {
    performLogout().then((res) => {
      setLogoutResult(res);
      if (res.success) {
        setStatus("success");
      } else {
        setErrorMessage(res.error || "Unknown error");
        setStatus("error");
      }
    });
  }, []);

  useEffect(() => {
    if ((status === "success" || status === "error") && logoutResult) {
      const timer = setTimeout(() => onComplete(logoutResult), 100);
      return () => clearTimeout(timer);
    }
  }, [status, logoutResult, onComplete]);

  return (
    <Box flexDirection="column">
      <Text> </Text>
      <Box>
        <StatusDisplay
          status={status}
          errorMessage={errorMessage}
          userName={userName}
          wasAuthenticated={logoutResult?.wasAuthenticated}
        />
      </Box>
    </Box>
  );
};

export function printWarnings(warnings: string[]): void {
  if (warnings.length > 0) {
    console.warn(picocolors.yellow("\nLogout completed with warnings:"));
    warnings.forEach((w) => console.warn(picocolors.yellow(`  - ${w}`)));
  }
}

export async function renderLogoutUI(): Promise<LogoutResult> {
  let userName: string | undefined;
  try {
    const name = await getUserName();
    userName = name || undefined;
  } catch {
    userName = undefined;
  }
  return new Promise((resolve) => {
    const { unmount } = render(
      <LogoutSpinner
        onComplete={(res) => {
          unmount();
          resolve(res);
        }}
        userName={userName}
      />,
      {
        stdout: process.stdout,
        stderr: process.stderr,
        stdin: process.stdin,
      },
    );
  });
}

export async function logoutAction(): Promise<void> {
  const result = await renderLogoutUI();
  if (!result.success) {
    process.exit(1);
  }
  printWarnings(result.warnings);
  console.log("");
  process.exit(0);
}

export const logoutCommand = new Command("logout")
  .description("Log out of Command Code")
  .allowUnknownOption()
  .allowExcessArguments()
  .action(logoutAction);

export {
  LoadingIndicator as fE,
  SuccessIndicator as yE,
  ErrorIndicator as wE,
  StatusDisplay as SE,
  LogoutSpinner as bE,
  logoutCommand as EE,
};

export function PE(): void {}
export default logoutCommand;
