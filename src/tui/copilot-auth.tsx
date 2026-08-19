import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Text, useInput } from "ink";
import open from "open";
import { CopilotAuth as CopilotAuthApi, Kn } from "../auth/copilot.ts";
import { updateUserConfig } from "../utils/user-config.ts";
import { cr } from "./colors.ts";

export interface CopilotAuthProps {
  onSuccess: () => void;
  onCancel: () => void;
  onFailure?: (error: string) => void;
}

export type CopilotAuthStep =
  | "confirm"
  | "device-code"
  | "polling"
  | "success"
  | "error";

/**
 * Interactive React Ink component for GitHub Copilot device authorization code flow.
 */
export const CopilotAuth: React.FC<CopilotAuthProps> = ({
  onSuccess,
  onCancel,
  onFailure,
}) => {
  const [step, setStep] = useState<CopilotAuthStep>("confirm");
  const [userCode, setUserCode] = useState("");
  const [verificationUri, setVerificationUri] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progressMessage, setProgressMessage] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleLogin = useCallback(async () => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      await CopilotAuthApi.login({
        onAuth: ({ userCode, verificationUri }) => {
          setUserCode(userCode);
          setVerificationUri(verificationUri);
          setStep("device-code");
          open(verificationUri).catch(() => {});
        },
        onProgress: (msg) => {
          setProgressMessage(msg);
          if (msg === "Waiting for authorization...") {
            setStep("polling");
          }
        },
        signal: controller.signal,
      });
      await updateUserConfig({
        provider: "github-copilot",
      });
      setStep("success");
      onSuccess();
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setErrorMessage(msg);
      setStep("error");
      onFailure?.(msg);
    }
  }, [onSuccess, onFailure]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useInput((input, key) => {
    if (key.escape) {
      abortControllerRef.current?.abort();
      onCancel();
      return;
    }
    if (step === "confirm") {
      if (key.return || input === "y" || input === "Y") {
        handleLogin();
        return;
      }
      if (input === "n" || input === "N") {
        onCancel();
      }
    }
  });

  if (step === "confirm") {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text bold color={cr.CYAN}>
            GitHub Copilot Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text>This will open GitHub to authorize Copilot access.</Text>
        </Box>
        <Box marginBottom={1}>
          <Text>
            Continue?<Text color={cr.DIM}> (Y/n)</Text>
          </Text>
        </Box>
      </Box>
    );
  }

  if (step === "device-code" || step === "polling") {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text bold color={cr.CYAN}>
            GitHub Copilot Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text>
            Enter this code on GitHub:{" "}
            <Text bold color={cr.GREEN}>
              {userCode}
            </Text>
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text color={cr.DIM}>Open: {verificationUri}</Text>
        </Box>
        <Box marginBottom={1}>
          <Text color={cr.DIM}>
            {step === "polling"
              ? "Waiting for authorization..."
              : progressMessage || "Starting..."}
          </Text>
        </Box>
        <Box>
          <Text color={cr.DIM}>Press ESC to cancel</Text>
        </Box>
      </Box>
    );
  }

  if (step === "error") {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text bold color={cr.CYAN}>
            GitHub Copilot Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text color={cr.RED}>Error: {errorMessage}</Text>
        </Box>
        <Box>
          <Text color={cr.DIM}>Press ESC to go back</Text>
        </Box>
      </Box>
    );
  }

  return null;
};

export { CopilotAuth as so };
export function co(): void {}
export default CopilotAuth;
