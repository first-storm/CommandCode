import React, { useCallback, useEffect, useState } from "react";
import { Box, Text, useInput } from "ink";
import open from "open";
import { AnthropicAuth as AnthropicAuthApi, Un } from "../auth/anthropic.ts";
import { processBracketedPaste } from "../utils/bracketed-paste.ts";
import { detectClipboardText } from "../utils/clipboard-image.ts";
import { updateUserConfig } from "../utils/user-config.ts";
import { cr } from "./colors.ts";
import { Zr } from "./terminal-link.tsx";
import { TextInput } from "./text/text-input.tsx";

export interface AnthropicAuthProps {
  onSuccess: () => void;
  onCancel: () => void;
  onFailure?: (error: string) => void;
}

interface AuthData {
  url: string;
  verifier: string;
  state: string;
}

/**
 * Interactive React Ink component for Anthropic OAuth / API Key login.
 */
export const AnthropicAuth: React.FC<AnthropicAuthProps> = ({
  onSuccess,
  onCancel,
  onFailure,
}) => {
  const [authCode, setAuthCode] = useState("");
  const [authData, setAuthData] = useState<AuthData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(true);
  const [hasOpenedBrowser, setHasOpenedBrowser] = useState(false);
  const [isPasting, setIsPasting] = useState(false);

  useEffect(() => {
    const { url, verifier, state } = AnthropicAuthApi.createAuthorizationUrl();
    setAuthData({
      url,
      verifier,
      state,
    });
  }, []);

  const handleChange = useCallback(
    async (input: string) => {
      const paste = processBracketedPaste(input);
      if (!paste.isPasteStart || isPasting) {
        if (!isPasting || paste.isPasteEnd) {
          if (isPasting && paste.isPasteEnd) {
            setIsPasting(false);
            const clipboardText = await detectClipboardText();
            if (clipboardText) {
              const code = clipboardText.split("#")[0].trim();
              setAuthCode(code);
              return;
            }
            if (paste.cleanedContent) {
              const code = paste.cleanedContent.split("#")[0].trim();
              setAuthCode(code);
            }
            return;
          }
          setAuthCode(input);
        }
      } else {
        setIsPasting(true);
        if (paste.isPasteEnd) {
          setIsPasting(false);
          const clipboardText = await detectClipboardText();
          if (clipboardText) {
            const code = clipboardText.split("#")[0].trim();
            setAuthCode(code);
            return;
          }
          if (paste.cleanedContent) {
            const code = paste.cleanedContent.split("#")[0].trim();
            setAuthCode(code);
          }
          return;
        }
      }
    },
    [isPasting],
  );

  useInput((input, key) => {
    if (key.escape) {
      onCancel();
    }
    if (showConfirm && !hasOpenedBrowser) {
      if (key.return || input === "y" || input === "Y") {
        if (!authData) {
          return;
        }
        open(authData.url)
          .then(() => {
            setHasOpenedBrowser(true);
            setShowConfirm(false);
          })
          .catch(() => {
            setErrorMessage(
              `Failed to open browser. Please manually open: ${authData.url}`,
            );
            setHasOpenedBrowser(true);
            setShowConfirm(false);
          });
      } else if (input === "n" || input === "N") {
        onCancel();
      }
    }
  });

  const handleSubmit = useCallback(async () => {
    if (authCode.trim() && authData && !isSubmitting) {
      setIsSubmitting(true);
      setErrorMessage(null);
      try {
        const code = authCode.split("#")[0].trim();
        await AnthropicAuthApi.exchangeCodeForTokens(
          code,
          authData.verifier,
          authData.state,
        );
        await updateUserConfig({
          provider: "anthropic",
        });
        onSuccess();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Authentication failed";
        setErrorMessage(message);
        setIsSubmitting(false);
        onFailure?.(message);
      }
    }
  }, [authCode, authData, isSubmitting, onSuccess, onFailure]);

  if (showConfirm && !hasOpenedBrowser) {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text bold color={cr.CYAN}>
            Anthropic Authentication
          </Text>
        </Box>
        <Box marginBottom={1}>
          <Text>
            Open the Anthropic auth page?<Text color={cr.DIM}> (Y/n)</Text>
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text bold color={cr.CYAN}>
          Anthropic Authentication
        </Text>
      </Box>
      {authData && (
        <Box marginBottom={1}>
          <Text color={cr.DIM}>Login: </Text>
          <Zr url={authData.url} text="Open auth page ↗" color={cr.CYAN} />
        </Box>
      )}
      <Box marginBottom={1}>
        <Text color={cr.DIM}>
          After authorizing, copy the code and paste it below:
        </Text>
      </Box>
      {errorMessage && (
        <Box marginBottom={1}>
          <Text color={cr.RED}>Error: {errorMessage}</Text>
        </Box>
      )}
      <Box>
        <Text>Authorization code: </Text>
        <TextInput
          mask="*"
          focus
          value={authCode}
          onChange={handleChange}
          onSubmit={handleSubmit}
          placeholder="Paste code here..."
        />
      </Box>
      <Box marginTop={1}>
        <Text color={cr.DIM}>Press Enter to submit or ESC to cancel</Text>
      </Box>
    </Box>
  );
};

export { AnthropicAuth as eo };
export function ro(): void {}
export default AnthropicAuth;
