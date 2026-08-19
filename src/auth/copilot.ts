import { COPILOT_HEADERS } from "../../shared/src/constants.ts";
import { sanitizeErrorForTelemetry, trackError } from "./anthropic.ts";
import { AuthStorage } from "./index.ts";
import { dlog } from "../utils/dlog.ts";
import { gs as TELEMETRY_COMPONENTS } from "../utils/telemetry/components.ts";

export const COPILOT_CLIENT_ID = "Iv1.b507a08c87ecfe98";
export const GITHUB_ENV_TOKEN_NAMES = [
  "COPILOT_GITHUB_TOKEN",
  "GH_TOKEN",
  "GITHUB_TOKEN",
] as const;

export interface DeviceFlowResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

export interface PollForAccessTokenOptions {
  deviceCode: string;
  interval: number;
  expiresIn: number;
  domain?: string;
  signal?: AbortSignal;
}

export interface GitHubAccessTokenSuccessResponse {
  access_token: string;
  token_type?: string;
  scope?: string;
}

export interface RefreshCopilotTokenOptions {
  refreshToken: string;
  enterpriseDomain?: string;
}

export interface CopilotTokenResult {
  token: string;
  expires: number;
}

export async function startDeviceFlow(options?: {
  domain?: string;
}): Promise<DeviceFlowResponse> {
  const domain = options?.domain || "github.com";
  const url = `https://${domain}/login/device/code`;
  dlog("[Auth] startDeviceFlow", {
    domain,
    url,
  });

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: COPILOT_CLIENT_ID,
      scope: "read:user",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(`Device code request failed: ${errorText}`);
    trackError({
      error: sanitizeErrorForTelemetry({
        error,
        label: "device_flow_start_failed",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.COPILOT_OAUTH,
        heading: "Device code flow start failed",
      },
    });
    throw error;
  }

  const data = (await response.json()) as DeviceFlowResponse;
  dlog("[Auth] startDeviceFlow success", {
    userCode: data.user_code,
    interval: data.interval,
    expiresIn: data.expires_in,
  });
  return data;
}

export async function pollForGitHubAccessToken(
  options: PollForAccessTokenOptions,
): Promise<GitHubAccessTokenSuccessResponse> {
  const { deviceCode, interval, expiresIn, signal } = options;
  const domain = options.domain || "github.com";
  const url = `https://${domain}/login/oauth/access_token`;
  const deadline = Date.now() + 1000 * expiresIn;
  let pollInterval = 1000 * interval;

  dlog("[Auth] pollForGitHubAccessToken started", {
    domain,
    pollInterval,
    deadline: new Date(deadline).toISOString(),
  });

  while (Date.now() < deadline) {
    if (signal?.aborted) {
      throw new Error("Authentication cancelled");
    }

    await new Promise<void>((resolve, reject) => {
      if (!signal) {
        setTimeout(resolve, pollInterval);
        return;
      }
      const onAbort = () => {
        clearTimeout(timer);
        reject(new Error("Authentication cancelled"));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      }, pollInterval);
      signal.addEventListener("abort", onAbort, { once: true });
    });

    if (signal?.aborted) {
      throw new Error("Authentication cancelled");
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: COPILOT_CLIENT_ID,
        device_code: deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      }),
    });

    const data = (await response.json()) as any;

    if ("error" in data) {
      dlog("[Auth] poll response error", data.error);
      if (data.error === "authorization_pending") {
        continue;
      }
      if (data.error === "slow_down") {
        pollInterval += 5000;
        dlog("[Auth] poll slow_down, new interval", pollInterval);
        continue;
      }
      if (data.error === "expired_token") {
        throw new Error("Device code expired. Please try again.");
      }
      if (data.error === "access_denied") {
        throw new Error("Authorization was denied. Please try again.");
      }
      throw new Error(`GitHub OAuth error: ${data.error}`);
    }

    if ("access_token" in data) {
      dlog("[Auth] pollForGitHubAccessToken success, got access_token");
      return data as GitHubAccessTokenSuccessResponse;
    }
  }

  throw new Error("Device code expired. Please try again.");
}

export async function refreshCopilotToken({
  refreshToken,
  enterpriseDomain,
}: RefreshCopilotTokenOptions): Promise<CopilotTokenResult> {
  dlog("[Auth] refreshCopilotToken called", {
    hasRefreshToken: Boolean(refreshToken),
    enterpriseDomain,
  });

  let url = "https://api.github.com/copilot_internal/v2/token";
  if (enterpriseDomain) {
    url = `https://${enterpriseDomain}/api/v3/copilot_internal/v2/token`;
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `token ${refreshToken}`,
      Accept: "application/json",
      ...COPILOT_HEADERS,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(`Copilot token refresh failed: ${errorText}`);
    trackError({
      error: sanitizeErrorForTelemetry({
        error,
        label: "copilot_token_refresh_failed",
      }),
      context: {
        component: TELEMETRY_COMPONENTS.COPILOT_OAUTH,
        heading: "Copilot token refresh failed",
      },
    });
    throw error;
  }

  const data = (await response.json()) as any;
  const expires = 1000 * data.expires_at - 300000;
  dlog("[Auth] refreshCopilotToken success", {
    expiresAt: new Date(expires).toISOString(),
    refreshIn: data.refresh_in,
  });

  return {
    token: data.token,
    expires,
  };
}

export async function refreshAccessToken(): Promise<string | undefined> {
  const auth = await AuthStorage.get("github-copilot");
  if (auth && auth.type === "oauth") {
    if (auth.expires > Date.now() + 300000) {
      dlog("[Auth] refreshAccessToken: token still valid", {
        expires: new Date(auth.expires).toISOString(),
      });
      return auth.access;
    }

    dlog("[Auth] refreshAccessToken: token expired, refreshing...");
    try {
      const refreshed = await refreshCopilotToken({
        refreshToken: auth.refresh,
      });
      await AuthStorage.set("github-copilot", {
        type: "oauth",
        refresh: auth.refresh,
        access: refreshed.token,
        expires: refreshed.expires,
      });
      return refreshed.token;
    } catch (error) {
      trackError({
        error: sanitizeErrorForTelemetry({
          error: error instanceof Error ? error : new Error(String(error)),
          label: "copilot_token_refresh_exception",
        }),
        context: {
          component: TELEMETRY_COMPONENTS.COPILOT_OAUTH,
          heading: "Copilot token refresh exception",
        },
      });
      dlog(
        "[Auth] refreshAccessToken: refresh failed, keeping auth for retry",
      );
      return undefined;
    }
  } else {
    dlog("[Auth] refreshAccessToken: no copilot oauth auth found");
    return undefined;
  }
}

export async function getValidAccessToken(): Promise<string | undefined> {
  dlog("[Auth] getValidAccessToken called for copilot");
  const auth = await AuthStorage.get("github-copilot");
  if (auth) {
    dlog("[Auth] getValidAccessToken: found stored auth", {
      type: auth.type,
    });
    if (auth.type === "api") {
      return auth.key;
    }
    if (auth.type === "oauth") {
      return await refreshAccessToken();
    }
  }

  dlog("[Auth] getValidAccessToken: no stored auth, checking env vars");
  for (const envName of GITHUB_ENV_TOKEN_NAMES) {
    const envToken = process.env[envName];
    if (envToken) {
      try {
        const refreshed = await refreshCopilotToken({
          refreshToken: envToken,
        });
        await AuthStorage.set("github-copilot", {
          type: "oauth",
          refresh: envToken,
          access: refreshed.token,
          expires: refreshed.expires,
        });
        return refreshed.token;
      } catch {
        continue;
      }
    }
  }

  return undefined;
}

export interface CopilotLoginOptions {
  onAuth: (info: { userCode: string; verificationUri: string }) => void;
  onProgress?: (message: string) => void;
  signal?: AbortSignal;
}

export async function login({
  onAuth,
  onProgress,
  signal,
}: CopilotLoginOptions): Promise<void> {
  dlog("[Auth] login: starting copilot device code flow");
  onProgress?.("Starting device code flow...");
  const deviceFlow = await startDeviceFlow();

  onAuth({
    userCode: deviceFlow.user_code,
    verificationUri: deviceFlow.verification_uri,
  });

  onProgress?.("Waiting for authorization...");
  const tokenResponse = await pollForGitHubAccessToken({
    deviceCode: deviceFlow.device_code,
    interval: deviceFlow.interval,
    expiresIn: deviceFlow.expires_in,
    signal,
  });

  onProgress?.("Getting Copilot access...");
  const copilotToken = await refreshCopilotToken({
    refreshToken: tokenResponse.access_token,
  });

  dlog("[Auth] login: storing copilot tokens");
  await AuthStorage.set("github-copilot", {
    type: "oauth",
    refresh: tokenResponse.access_token,
    access: copilotToken.token,
    expires: copilotToken.expires,
  });
  dlog("[Auth] login: copilot login complete");
}

export const CopilotAuth = {
  startDeviceFlow,
  pollForGitHubAccessToken,
  refreshCopilotToken,
  refreshAccessToken,
  getValidAccessToken,
  login,
};

// Backward compatibility exports
export { CopilotAuth as Kn };
export function Zn(): void {}
