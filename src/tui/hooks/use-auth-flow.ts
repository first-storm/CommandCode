import http from "http";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { API_ENDPOINTS } from "../../../shared/src/constants.ts";
import { getApiBaseUrl } from "../../api/utils.ts";
import { sanitizeErrorForTelemetry, trackError } from "../../auth/anthropic.ts";
import {
  AuthCredentials,
  AuthFlowError,
  buildAuthUrl,
  generateStateToken,
  openBrowser,
  storeCredentials,
} from "../../utils/auth/auth-flow.ts";
import { AuthFlowState } from "../../utils/auth/auth-status.ts";
import {
  AuthAccessDeniedError,
  createAuthServer,
  findAvailablePort,
  stopServer,
} from "../../utils/auth/local-server.ts";
import { gs as TELEMETRY_COMPONENTS } from "../../utils/telemetry/components.ts";

export const DEFAULT_AUTH_TIMEOUT = 120000;
export const DEFAULT_AUTH_PORT = 5959;
export const DEFAULT_MAX_PORT_ATTEMPTS = 10;

export interface ApiKeyValidationSuccess {
  valid: true;
  user: {
    user?: {
      id?: string;
      userName?: string;
      name?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}

export interface ApiKeyValidationFailure {
  valid: false;
  error: "invalid_key" | "network_error" | "server_error" | string;
}

export type ApiKeyValidationResult =
  | ApiKeyValidationSuccess
  | ApiKeyValidationFailure;

export interface UseAuthFlowOptions {
  onSuccess: (config: AuthCredentials, source: "browser" | "manual") => void;
  onFailure: (reason: string, message: string) => void;
  onCancel: () => void;
  timeout?: number;
}

export interface UseAuthFlowResult {
  authState: AuthFlowState;
  statusMessage: string;
  browserUrl: string | null;
  apiKeyInput: string;
  setApiKeyInput: React.Dispatch<React.SetStateAction<string>> | ((value: string) => void);
  handleApiKeySubmit: (input: string) => Promise<void>;
  cancel: () => void;
  hasCompleted: boolean;
}

/**
 * Validates the provided API key with the Command Code server.
 */
export async function validateApiKey(
  apiKey: string,
): Promise<ApiKeyValidationResult> {
  try {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}${API_ENDPOINTS.ALPHA.WHOAMI}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (response.status === 401) {
      return {
        valid: false,
        error: "invalid_key",
      };
    }

    if (response.ok) {
      const user = (await response.json()) as any;
      return {
        valid: true,
        user,
      };
    }

    if (process.env.DEBUG) {
      console.error(`API key validation failed with status ${response.status}`);
    }
    return {
      valid: false,
      error: "server_error",
    };
  } catch (err) {
    trackError({
      error: sanitizeErrorForTelemetry({
        error: err instanceof Error ? err : new Error(String(err)),
        label: "apikey_validation_network_error",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.AUTH_FLOW,
        heading: "API key validation network error",
      },
    });
    if (process.env.DEBUG) {
      console.error("API key validation network error:", err);
    }
    return {
      valid: false,
      error: "network_error",
    };
  }
}

/**
 * Strips bracketed paste sequences and control characters from API key input.
 */
export function sanitizeApiKey(rawKey: string): string {
  const esc = String.fromCharCode(27);
  const cleaned = rawKey
    .replaceAll(`${esc}[200~`, "")
    .replaceAll(`${esc}[201~`, "")
    .replaceAll("[200~", "")
    .replaceAll("[201~", "");
  return Array.from(cleaned)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code > 31 && code !== 127;
    })
    .join("")
    .trim();
}

/**
 * React hook managing the lifecycle and state transitions of the interactive auth flow.
 */
export function useAuthFlow({
  onSuccess,
  onFailure,
  onCancel,
  timeout = DEFAULT_AUTH_TIMEOUT,
}: UseAuthFlowOptions): UseAuthFlowResult {
  const [authState, setAuthState] = useState<AuthFlowState>("initializing");
  const [statusMessage, setStatusMessage] = useState(
    "Starting authentication...",
  );
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [browserUrl, setBrowserUrl] = useState<string | null>(null);

  const serverRef = useRef<http.Server | null>(null);
  const isUnmountedRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const invalidKeyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const timeoutTimerRef = useRef<NodeJS.Timeout | null>(null);

  const onSuccessRef = useRef(onSuccess);
  const onFailureRef = useRef(onFailure);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onFailureRef.current = onFailure;
    onCancelRef.current = onCancel;
  });

  const cleanup = useCallback(() => {
    if (invalidKeyTimerRef.current) {
      clearTimeout(invalidKeyTimerRef.current);
      invalidKeyTimerRef.current = null;
    }
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
    if (serverRef.current) {
      stopServer(serverRef.current).catch((err) => {
        if (process.env.DEBUG) {
          console.error("Failed to stop auth server:", err);
        }
      });
      serverRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    if (!hasCompletedRef.current) {
      hasCompletedRef.current = true;
      isUnmountedRef.current = true;
      cleanup();
      onCancelRef.current();
    }
  }, [cleanup]);

  const handleSuccess = useCallback(
    (credentials: AuthCredentials, source: "browser" | "manual") => {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        cleanup();
        onSuccessRef.current(credentials, source);
      }
    },
    [cleanup],
  );

  const handleFailure = useCallback(
    (reason: string, message: string) => {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        cleanup();
        onFailureRef.current(reason, message);
      }
    },
    [cleanup],
  );

  const handleApiKeySubmit = useCallback(
    async (input: string) => {
      const sanitized = sanitizeApiKey(input);
      if (!sanitized) {
        return;
      }
      setAuthState("validating");
      setStatusMessage("Validating API key...");
      const result = await validateApiKey(sanitized);

      if (isUnmountedRef.current || hasCompletedRef.current) {
        return;
      }

      if (!result.valid) {
        let msg: string;
        const error = "error" in result ? result.error : undefined;
        switch (error) {
          case "invalid_key":
            msg = "Invalid API key. Please check and try again.";
            break;
          case "network_error":
            msg =
              "Could not reach server. Check your connection and try again.";
            break;
          case "server_error":
            msg = "Server error. Please try again later.";
            break;
          default:
            msg = "Validation failed. Please try again.";
        }
        setAuthState("invalid_key");
        setStatusMessage(msg);
        invalidKeyTimerRef.current = setTimeout(() => {
          if (!isUnmountedRef.current && !hasCompletedRef.current) {
            setAuthState("manual_entry");
            setStatusMessage("Paste a valid API key below.");
          }
          invalidKeyTimerRef.current = null;
        }, 2000);
        return;
      }

      const user = result.user?.user;
      try {
        const credentials: AuthCredentials = {
          apiKey: sanitized,
          userId: user?.id || "manual-entry",
          userName: user?.userName || user?.name || "API Key",
          keyName: "cli-manual-entry",
          authenticatedAt: new Date().toISOString(),
        };

        if (hasCompletedRef.current) {
          return;
        }

        await storeCredentials(credentials);
        setAuthState("success");
        handleSuccess(credentials, "manual");
      } catch (err) {
        trackError({
          error: sanitizeErrorForTelemetry({
            error: err instanceof Error ? err : new Error(String(err)),
            label: "store_credentials_failed",
          }),
          context: {
            component: TELEMETRY_COMPONENTS.AUTH_FLOW,
            heading: "Failed to store credentials",
          },
        });
        if (process.env.DEBUG) {
          console.error("Failed to store credentials:", err);
        }
        setStatusMessage("Failed to save API key. Please try again.");
        setAuthState("manual_entry");
      }
    },
    [handleSuccess],
  );

  useEffect(() => {
    let isActive = true;

    const startBrowserAuth = async () => {
      if (isUnmountedRef.current) {
        return;
      }
      try {
        const port = await findAvailablePort(
          DEFAULT_AUTH_PORT,
          DEFAULT_MAX_PORT_ATTEMPTS,
        );
        if (!isActive || isUnmountedRef.current) {
          return;
        }
        const stateToken = generateStateToken();
        const authUrl = buildAuthUrl(port, stateToken);
        setBrowserUrl(authUrl);

        const { server, waitForCallback } = createAuthServer(port, stateToken);
        serverRef.current = server;

        if (!isActive || isUnmountedRef.current) {
          await stopServer(server);
          return;
        }

        setAuthState("waiting_browser");
        setStatusMessage("Complete login in your browser...");

        const opened = await openBrowser(authUrl);
        if (!isActive || isUnmountedRef.current) {
          return;
        }

        if (!opened) {
          cleanup();
          setStatusMessage("Could not open browser. Paste your API key below.");
          setAuthState("manual_entry");
          return;
        }

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutTimerRef.current = setTimeout(() => {
            timeoutTimerRef.current = null;
            reject(
              new AuthFlowError("TIMEOUT", "Browser authentication timed out"),
            );
          }, timeout);
        });

        try {
          const callbackData = await Promise.race([
            waitForCallback,
            timeoutPromise,
          ]);
          if (!isActive || isUnmountedRef.current || hasCompletedRef.current) {
            return;
          }

          const credentials: AuthCredentials = {
            apiKey: callbackData.apiKey,
            userId: callbackData.userId,
            userName: callbackData.userName,
            keyName: callbackData.keyName,
            authenticatedAt: new Date().toISOString(),
          };

          if (hasCompletedRef.current) {
            return;
          }

          await storeCredentials(credentials);

          if (!isActive || isUnmountedRef.current || hasCompletedRef.current) {
            return;
          }

          setAuthState("browser_success");
          handleSuccess(credentials, "browser");
        } catch (err) {
          if (hasCompletedRef.current || !isActive || isUnmountedRef.current) {
            return;
          }

          if (err instanceof AuthAccessDeniedError) {
            trackError({
              error: sanitizeErrorForTelemetry({
                error: err,
                label: "auth_denied_by_user",
              }),
              context: {
                component: TELEMETRY_COMPONENTS.AUTH_FLOW,
                heading: "Authorization denied by user",
              },
            });
            setAuthState("denied");
            handleFailure("denied", "Authorization denied by user.");
            return;
          }

          cleanup();

          if (err instanceof AuthFlowError && err.code === "TIMEOUT") {
            trackError({
              error: sanitizeErrorForTelemetry({
                error: err,
                label: "browser_auth_timeout",
              }),
              context: {
                component: TELEMETRY_COMPONENTS.AUTH_FLOW,
                heading: "Browser auth timed out",
              },
            });
            setStatusMessage(
              "Browser auth timed out. Paste your API key below.",
            );
          } else {
            trackError({
              error: sanitizeErrorForTelemetry({
                error: err instanceof Error ? err : new Error(String(err)),
                label: "browser_auth_failed",
              }),
              context: {
                component: TELEMETRY_COMPONENTS.AUTH_FLOW,
                heading: "Browser auth failed",
              },
            });
            setStatusMessage("Browser auth failed. Paste your API key below.");
          }

          setAuthState("manual_entry");
        }
      } catch (err) {
        if (hasCompletedRef.current || !isActive || isUnmountedRef.current) {
          return;
        }

        trackError({
          error: sanitizeErrorForTelemetry({
            error: err instanceof Error ? err : new Error(String(err)),
            label: "browser_auth_startup_failed",
          }),
          context: {
            component: TELEMETRY_COMPONENTS.AUTH_FLOW,
            heading: "Browser auth startup failed",
          },
        });

        if (process.env.DEBUG) {
          console.error("Browser auth startup failed:", err);
        }

        cleanup();
        setAuthState("manual_entry");
        setStatusMessage(
          "Could not start browser auth. Paste your API key below.",
        );
      }
    };

    startBrowserAuth();

    return () => {
      isActive = false;
      cleanup();
    };
  }, [timeout, handleSuccess, handleFailure, cleanup]);

  return {
    authState,
    statusMessage,
    browserUrl,
    apiKeyInput,
    setApiKeyInput,
    handleApiKeySubmit,
    cancel,
    hasCompleted: hasCompletedRef.current,
  };
}

export {
  DEFAULT_AUTH_TIMEOUT as zb,
  DEFAULT_AUTH_PORT as Hb,
  DEFAULT_MAX_PORT_ATTEMPTS as Wb,
};

export function Vb(): void {}
export default useAuthFlow;
