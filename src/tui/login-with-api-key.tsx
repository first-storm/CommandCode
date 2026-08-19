import React from "react";
import { useInput } from "ink";
import { AuthCredentials } from "../utils/auth/auth-flow.ts";
import { AuthFlowUI, Kb } from "./auth-flow-ui.tsx";
import { useAuthFlow } from "./hooks/use-auth-flow.ts";

export interface LoginResult {
  success: boolean;
  config?: AuthCredentials;
  source?: "browser" | "manual";
  reason?: "cancelled" | "denied" | string;
  message?: string;
}

export interface LoginWithApiKeyProps {
  onComplete: (result: LoginResult) => void;
}

/**
 * Interactive React Ink component for API key login screen with masked input and validation.
 */
export const LoginWithApiKey: React.FC<LoginWithApiKeyProps> = ({
  onComplete,
}) => {
  const {
    authState,
    statusMessage,
    browserUrl,
    apiKeyInput,
    setApiKeyInput,
    handleApiKeySubmit,
    cancel,
  } = useAuthFlow({
    onSuccess: (config, source) => {
      onComplete({
        success: true,
        config,
        source,
      });
    },
    onFailure: (reason, message) => {
      onComplete({
        success: false,
        reason,
        message,
      });
    },
    onCancel: () => {
      onComplete({
        success: false,
        reason: "cancelled",
        message: "Authentication cancelled by user.",
      });
    },
  });

  useInput((input, key) => {
    if (key.ctrl && input === "c") {
      cancel();
    }
  });

  return (
    <AuthFlowUI
      authState={authState}
      statusMessage={statusMessage}
      browserUrl={browserUrl}
      apiKeyInput={apiKeyInput}
      setApiKeyInput={setApiKeyInput}
      handleApiKeySubmit={handleApiKeySubmit}
    />
  );
};

export { LoginWithApiKey as Yb };
export function Zb(): void {}
export default LoginWithApiKey;
