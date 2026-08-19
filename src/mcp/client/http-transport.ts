import { EventEmitter } from "events";
import { getInvokedCommandName } from "../../cli/command-name.ts";
import {
  getClientSecret,
  getDiscoveredClient,
  getValidAccessToken,
} from "../auth/token-storage.ts";
import { TS } from "../constants.ts";
import { DEFAULT_FETCH_TIMEOUT_MS, US } from "../fetch.ts";
import { isSecureOrLoopback } from "../types.ts";

export interface HttpOAuthOptions {
  authorizationUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret?: string;
  scopes?: string[];
  [key: string]: unknown;
}

export interface HttpTransportOptions {
  url: string;
  headers?: Record<string, string>;
  serverName?: string;
  oauth?: HttpOAuthOptions;
}

export interface HttpServerConfig {
  transport?: string;
  url?: string;
  headers?: Record<string, string>;
  oauth?: {
    authorizationUrl: string;
    tokenUrl: string;
    clientId: string;
    clientSecret?: string;
    scopes?: string[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface HttpServerFromConfigOptions {
  config: HttpServerConfig;
  serverName?: string;
}

/**
 * Client transport for remote MCP servers over HTTP with JSON-RPC and SSE support.
 * Manages HTTP headers, session IDs, OAuth token attachment and automatic refresh,
 * request timeouts, and Server-Sent Events parsing.
 */
export class HttpClientTransport extends EventEmitter {
  public readonly options: HttpTransportOptions;
  private nextRequestId: number = 0;
  private isConnected: boolean = false;
  private abortController: AbortController | null = null;
  private sessionId: string | null = null;

  constructor(options: HttpTransportOptions) {
    super();
    this.options = options;
    if (options.oauth && !isSecureOrLoopback(options.url)) {
      throw new Error(
        `MCP server url must use https:// when OAuth is configured (got "${options.url}"). http:// is only allowed for loopback hosts (localhost, 127.0.0.1, [::1]).`,
      );
    }
  }

  /**
   * Instantiates an HttpClientTransport from a server configuration object.
   */
  public static fromConfig({
    config,
    serverName,
  }: HttpServerFromConfigOptions): HttpClientTransport {
    if (config.transport !== "http") {
      throw new Error("Config is not for http transport");
    }
    if (!config.url) {
      throw new Error("URL is required for http transport");
    }
    return new HttpClientTransport({
      url: config.url,
      headers: config.headers,
      serverName,
      oauth: config.oauth
        ? {
            authorizationUrl: config.oauth.authorizationUrl,
            tokenUrl: config.oauth.tokenUrl,
            clientId: config.oauth.clientId,
            clientSecret: config.oauth.clientSecret,
            scopes: config.oauth.scopes,
          }
        : undefined,
    });
  }

  /**
   * Whether the transport is currently active.
   */
  public get connected(): boolean {
    return this.isConnected;
  }

  /**
   * Connects the HTTP transport, initializing its abort controller.
   */
  public async connect(): Promise<void> {
    if (!this.isConnected) {
      this.abortController = new AbortController();
      this.isConnected = true;
    }
  }

  /**
   * Resolves standard and authentication headers required for MCP HTTP requests.
   */
  public async getHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": `${TS.name}/${TS.version}`,
      ...this.options.headers,
    };

    if (this.sessionId) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }

    if (this.options.serverName && !this.options.oauth) {
      const discovered = await getDiscoveredClient(this.options.serverName);
      if (discovered) {
        this.options.oauth = {
          authorizationUrl: discovered.authorizationUrl,
          tokenUrl: discovered.tokenUrl,
          clientId: discovered.clientId,
          scopes: discovered.scopes,
        };
      }
    }

    if (this.options.serverName && this.options.oauth) {
      if (!this.options.oauth.clientSecret) {
        const secret = await getClientSecret(this.options.serverName);
        if (secret) {
          this.options.oauth.clientSecret = secret;
        }
      }

      const refreshCallback = async (refreshToken: string) => {
        const { refreshAccessToken } = await import("../auth/oauth-flow.ts");
        return refreshAccessToken({
          config: this.options.oauth!,
          refreshToken,
        });
      };

      const token = await getValidAccessToken({
        serverName: this.options.serverName,
        expectedUrl: this.options.url,
        refreshCallback,
      });

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    return headers;
  }

  /**
   * Parses Server-Sent Events (SSE) formatted text body.
   */
  public parseSSEResponse(text: string): any {
    const lines = text.split("\n");
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6).trim();
        if (data && data !== "[DONE]") {
          try {
            return JSON.parse(data);
          } catch {
            // Ignore parse failures on non-JSON SSE lines
          }
        }
      }
    }
    return null;
  }

  /**
   * Sends a JSON-RPC 2.0 request over HTTP POST and returns the parsed result.
   */
  public async request<T = any>(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<T> {
    if (!this.isConnected) {
      throw new Error("Transport is not connected");
    }

    const payload = {
      jsonrpc: "2.0",
      method,
      id: this.nextRequestId++,
      ...(params !== undefined ? { params } : {}),
    };

    const reqController = new AbortController();
    const timeoutId = setTimeout(
      () => reqController.abort(),
      DEFAULT_FETCH_TIMEOUT_MS,
    );

    if (this.abortController) {
      this.abortController.signal.addEventListener(
        "abort",
        () => reqController.abort(),
        { once: true },
      );
    }

    try {
      const headers = await this.getHeaders();
      const response = await fetch(this.options.url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: reqController.signal,
      });

      if (!response.ok) {
        if (response.status === 401 && this.options.serverName) {
          const cmdName = getInvokedCommandName();
          const authType = this.options.oauth
            ? "Re-authentication"
            : "Authentication";
          throw new Error(
            `${authType} required (HTTP 401) — Run: ${cmdName} mcp auth ${this.options.serverName}`,
          );
        }

        let errorMessage = response.statusText;
        try {
          const bodyText = await response.text();
          const parsed = JSON.parse(bodyText);
          if (parsed.error?.message) {
            errorMessage = parsed.error.message;
          } else if (parsed.message) {
            errorMessage = parsed.message;
          }
        } catch {
          // Fall back to statusText
        }

        throw new Error(
          `MCP connection failed (${response.status}): ${errorMessage}`,
        );
      }

      const sessionIdHeader = response.headers.get("mcp-session-id");
      if (sessionIdHeader) {
        this.sessionId = sessionIdHeader;
      }

      const contentType = response.headers.get("content-type") || "";
      const text = await response.text();

      if (
        contentType.includes("text/event-stream") ||
        text.startsWith("event:") ||
        text.startsWith("data:")
      ) {
        const sseResult = this.parseSSEResponse(text);
        if (sseResult !== null) {
          return sseResult;
        }
        throw new Error("Failed to parse SSE response");
      }

      return JSON.parse(text);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error("Request timed out");
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Sends a JSON-RPC 2.0 notification over HTTP POST (no response expected).
   */
  public async notify(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<void> {
    if (!this.isConnected) {
      throw new Error("Transport is not connected");
    }

    const payload = {
      jsonrpc: "2.0",
      method,
      ...(params !== undefined ? { params } : {}),
    };

    const reqController = new AbortController();
    const timeoutId = setTimeout(
      () => reqController.abort(),
      DEFAULT_FETCH_TIMEOUT_MS,
    );

    if (this.abortController) {
      this.abortController.signal.addEventListener(
        "abort",
        () => reqController.abort(),
        { once: true },
      );
    }

    try {
      const headers = await this.getHeaders();
      await fetch(this.options.url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: reqController.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        this.emit("error", err);
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Closes the HTTP transport and aborts any active requests.
   */
  public async close(): Promise<void> {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isConnected = false;
    this.emit("close");
  }
}

// Backward-compatible exports
export const GS = {};
export {
  HttpClientTransport as HttpTransport,
  HttpClientTransport as VS,
};
export function YS(): void {}
