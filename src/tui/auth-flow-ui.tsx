import React, { memo } from "react";
import { Box, Text } from "ink";
import Spinner from "ink-spinner";
import figures from "figures";
import { cr } from "./colors.ts";
import { Zr } from "./terminal-link.tsx";
import { TextInput } from "./text/text-input.tsx";
import {
  AuthFlowState,
  getAuthHelpText,
  getAuthStatusColor,
  getAuthUrlLabel,
} from "../utils/auth/auth-status.ts";

export interface AuthInputSectionProps {
  authState: AuthFlowState;
  browserUrl?: string | null;
  apiKeyInput: string;
  setApiKeyInput: (value: string) => void;
  handleApiKeySubmit: (value: string) => void;
}

export interface AuthFlowUIProps {
  authState: AuthFlowState;
  statusMessage: string;
  browserUrl?: string | null;
  apiKeyInput: string;
  setApiKeyInput: (value: string) => void;
  handleApiKeySubmit: (value: string) => void;
}

/**
 * Renders the interactive API key input box, instructions, and browser login link.
 */
export const AuthInputSection = memo<AuthInputSectionProps>(
  ({
    authState,
    browserUrl,
    apiKeyInput,
    setApiKeyInput,
    handleApiKeySubmit,
  }) => {
    const showInput =
      authState === "waiting_browser" ||
      authState === "manual_entry" ||
      authState === "invalid_key";
    const showBrowserUrl =
      Boolean(browserUrl) &&
      (authState === "waiting_browser" || authState === "manual_entry");

    return (
      <>
        {showInput && (
          <Box flexDirection="column">
            <Box
              borderStyle="single"
              borderColor={
                authState === "manual_entry" || authState === "invalid_key"
                  ? cr.YELLOW
                  : cr.GRAY
              }
              paddingX={1}
            >
              <Text color={cr.DIM}>API Key: </Text>
              <Box flexGrow={1}>
                <TextInput
                  value={apiKeyInput}
                  onChange={setApiKeyInput}
                  onSubmit={handleApiKeySubmit}
                  placeholder="Paste your API key..."
                  mask="*"
                  showCursor
                />
              </Box>
            </Box>
            <Box marginTop={1}>
              <Text color={cr.DIM}>{getAuthHelpText(authState)}</Text>
            </Box>
            {showBrowserUrl && browserUrl && (
              <Box marginTop={1}>
                <Box marginRight={1}>
                  <Text color={cr.DIM}>{getAuthUrlLabel(authState)}</Text>
                </Box>
                <Zr
                  url={browserUrl}
                  text={browserUrl}
                  color={cr.CYAN}
                  dimColor
                />
              </Box>
            )}
          </Box>
        )}
        {authState === "validating" && (
          <Box marginTop={1}>
            <Text color={cr.DIM}>Checking API key with server...</Text>
          </Box>
        )}
        {(authState === "waiting_browser" ||
          authState === "manual_entry" ||
          authState === "invalid_key") && (
          <Box marginTop={1}>
            <Text color={cr.DIM}>Ctrl+C to cancel</Text>
          </Box>
        )}
      </>
    );
  },
);

AuthInputSection.displayName = "AuthInputSection";

function getStatusIcon(authState: AuthFlowState) {
  switch (authState) {
    case "initializing":
    case "validating":
    default:
      return <Spinner type="dots" />;
    case "waiting_browser":
      return <Text color={cr.CYAN}>{figures.ellipsis}</Text>;
    case "browser_success":
    case "success":
      return <Text color={cr.GREEN}>{figures.tick}</Text>;
    case "denied":
    case "invalid_key":
      return <Text color={cr.RED}>{figures.cross}</Text>;
    case "manual_entry":
      return <Text color={cr.YELLOW}>{figures.arrowDown}</Text>;
    case "error":
      return <Text color={cr.RED}>{figures.warning}</Text>;
  }
}

/**
 * Interactive React Ink component displaying authentication progress, status icon, and input.
 */
export const AuthFlowUI: React.FC<AuthFlowUIProps> = ({
  authState,
  statusMessage,
  browserUrl,
  apiKeyInput,
  setApiKeyInput,
  handleApiKeySubmit,
}) => {
  if (
    authState === "browser_success" ||
    authState === "success" ||
    authState === "denied"
  ) {
    return null;
  }

  const icon = getStatusIcon(authState);
  const color = getAuthStatusColor(authState);

  return (
    <Box flexDirection="column" paddingY={1}>
      <Box marginBottom={1}>
        <Box marginRight={1}>{icon}</Box>
        <Text color={color}>{statusMessage}</Text>
      </Box>
      <AuthInputSection
        authState={authState}
        browserUrl={browserUrl}
        apiKeyInput={apiKeyInput}
        setApiKeyInput={setApiKeyInput}
        handleApiKeySubmit={handleApiKeySubmit}
      />
    </Box>
  );
};

export { AuthFlowUI as Kb, AuthInputSection as Qb };
export function Xb(): void {}
export default AuthFlowUI;
