import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Text, useInput } from "ink";
import open from "open";
import { CodexAuth as CodexAuthApi, Qn } from "../auth/codex.ts";
import { createOSC8Link } from "../utils/osc8-link.ts";
import { updateUserConfig } from "../utils/user-config.ts";
import { cr } from "./colors.ts";

export interface CodexAuthProps {
  onSuccess: () => void;
  onCancel: () => void;
  onFailure?: (error: string) => void;
}

export type CodexAuthStep =
  | "confirm"
  | "waiting"
  | "exchanging"
  | "success"
  | "error";

/**
 * Interactive React Ink component for OpenAI / ChatGPT Codex OAuth login with browser link and spinner.
 */
export const CodexAuth: React.FC<CodexAuthProps> = ({
  onSuccess,
  onCancel,
  onFailure,
}) => {
  const [step, setStep] = useState<CodexAuthStep>("confirm");
  const [authorizeUrl, setAuthorizeUrl] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progressMessage, setProgressMessage] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleLogin = useCallback(async () => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      await CodexAuthApi.login({
        onAuth: ({ authorizeUrl }) => {
          setAuthorizeUrl(authorizeUrl);
          setStep("waiting");
          open(authorizeUrl).catch(() => {});
        },
        onProgress: (msg) => {
          setProgressMessage(msg);
          if (msg.startsWith("Exchanging")) {
            setStep("exchanging");
          }
        },
        signal: controller.signal,
      });
      await updateUserConfig({
        provider: "codex",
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
            ChatGPT (Codex) Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text>This will open your browser to sign in with ChatGPT.</Text>
        </Box>
        <Box marginBottom={1}>
          <Text>
            Continue?<Text color={cr.DIM}> (Y/n)</Text>
          </Text>
        </Box>
      </Box>
    );
  }

  if (step === "waiting" || step === "exchanging") {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text bold color={cr.CYAN}>
            ChatGPT (Codex) Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text>{createOSC8Link(authorizeUrl, "Open auth page ↗")}</Text>
        </Box>
        <Box marginBottom={1}>
          <Text color={cr.DIM}>
            {progressMessage || "Waiting for authorization..."}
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
            ChatGPT (Codex) Authentication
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

export { CodexAuth as oo };
export function lo(): void {}
export default CodexAuth;
