import { z } from "zod";

/**
 * Checks if a given URL string uses HTTPS, or HTTP specifically on loopback hosts (localhost, 127.0.0.1, [::1]).
 */
export function isSecureOrLoopback(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" ||
          parsed.hostname === "127.0.0.1" ||
          parsed.hostname === "[::1]"))
    );
  } catch {
    return false;
  }
}

/**
 * Zod schema for secure or loopback URLs (HTTPS or loopback HTTP).
 */
export const secureUrlSchema = z.string().url().refine(isSecureOrLoopback, {
  message: "URL must use https:// (or http:// for loopback hosts)",
});

/**
 * Zod schema for OAuth configuration on remote MCP servers.
 */
export const mcpOAuthConfigSchema = z.object({
  authorizationUrl: secureUrlSchema,
  tokenUrl: secureUrlSchema,
  clientId: z.string(),
  clientSecret: z.string().optional(),
  scopes: z.array(z.string()).optional(),
  extraParams: z.record(z.string(), z.string()).optional(),
});

export type McpOAuthConfig = z.infer<typeof mcpOAuthConfigSchema>;
export type OAuthConfig = McpOAuthConfig;

/**
 * Transport types supported by MCP servers.
 */
export type McpServerTransport = "stdio" | "http" | "sse";

/**
 * Zod schema for individual MCP server configuration.
 * Preprocesses config to normalize shorthand types and default transports.
 */
export const mcpServerConfigSchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return raw;
    }
    const config = raw as Record<string, unknown>;
    if ("transport" in config) {
      return config;
    }
    if ("type" in config) {
      const { type: transport, ...rest } = config;
      return {
        ...rest,
        transport,
      };
    }
    if (typeof config.command === "string") {
      return {
        ...config,
        transport: "stdio",
      };
    }
    if (typeof config.url === "string") {
      return {
        ...config,
        transport: "http",
      };
    }
    return config;
  },
  z
    .object({
      transport: z.enum(["stdio", "http", "sse"]),
      enabled: z.boolean().default(true),
      command: z.string().optional(),
      args: z.array(z.string()).optional(),
      url: z.string().url().optional(),
      headers: z.record(z.string(), z.string()).optional(),
      oauth: mcpOAuthConfigSchema.optional(),
      env: z.record(z.string(), z.string()).optional(),
    })
    .refine((config) => !config.oauth || !config.url || isSecureOrLoopback(config.url), {
      message:
        "OAuth requires the server url to use https:// (or http:// for loopback hosts)",
      path: ["url"],
    }),
);

export type McpServerConfig = z.infer<typeof mcpServerConfigSchema>;
export type ServerConfig = McpServerConfig;

export interface StdioServerConfig {
  transport: "stdio";
  command: string;
  args?: string[];
  env?: Record<string, string>;
  enabled?: boolean;
}

export interface HttpServerConfig {
  transport: "http";
  url: string;
  headers?: Record<string, string>;
  oauth?: McpOAuthConfig;
  enabled?: boolean;
}

export interface SseServerConfig {
  transport: "sse";
  url: string;
  headers?: Record<string, string>;
  oauth?: McpOAuthConfig;
  enabled?: boolean;
}

/**
 * Zod schema for full MCP configuration containing multiple servers.
 */
export const mcpConfigSchema = z.object({
  mcpServers: z.record(z.string(), mcpServerConfigSchema),
});

export type McpConfig = z.infer<typeof mcpConfigSchema>;
export type McpServersConfig = McpConfig;

/**
 * Config scopes for MCP servers.
 */
export type McpScope = "project" | "user" | "global" | "local";

// --- Tool Definitions ---

export interface McpToolInputSchema {
  type: "object";
  properties?: Record<string, unknown>;
  required?: string[];
  [key: string]: unknown;
}

export interface McpTool {
  name: string;
  description?: string;
  inputSchema: McpToolInputSchema;
}

export interface McpTextContent {
  type: "text";
  text: string;
}

export interface McpImageContent {
  type: "image";
  data: string;
  mimeType: string;
}

export interface McpResourceContent {
  type: "resource";
  resource: McpResourceContents;
  mimeType?: string;
}

export type McpContent = McpTextContent | McpImageContent | McpResourceContent;

export interface McpToolCallResult {
  content: McpContent[];
  isError?: boolean;
}

// --- Resource Definitions ---

export interface McpResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
  size?: number;
}

export interface McpResourceTemplate {
  uriTemplate: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export interface McpTextResourceContents {
  uri: string;
  mimeType?: string;
  text: string;
}

export interface McpBlobResourceContents {
  uri: string;
  mimeType?: string;
  blob: string;
}

export type McpResourceContents =
  | McpTextResourceContents
  | McpBlobResourceContents;

// --- Prompt Definitions ---

export interface McpPromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

export interface McpPrompt {
  name: string;
  description?: string;
  arguments?: McpPromptArgument[];
}

export interface McpPromptMessage {
  role: "user" | "assistant";
  content: McpContent;
}

// --- Protocol Capabilities & Initialize Handshake ---

export interface McpClientCapabilities {
  roots?: {
    listChanged?: boolean;
    [key: string]: unknown;
  };
  sampling?: Record<string, unknown>;
  experimental?: Record<string, unknown>;
}

export interface McpServerCapabilities {
  logging?: Record<string, unknown>;
  prompts?: {
    listChanged?: boolean;
  };
  resources?: {
    subscribe?: boolean;
    listChanged?: boolean;
  };
  tools?: {
    listChanged?: boolean;
  };
  experimental?: Record<string, unknown>;
}

export interface McpImplementation {
  name: string;
  version: string;
}

export interface McpInitializeResult {
  protocolVersion: string;
  capabilities: McpServerCapabilities;
  serverInfo: McpImplementation;
  instructions?: string;
}

// --- JSON-RPC 2.0 Messages ---

export interface JSONRPCRequest {
  jsonrpc: "2.0";
  id: string | number;
  method: string;
  params?: unknown;
}

export interface JSONRPCNotification {
  jsonrpc: "2.0";
  method: string;
  params?: unknown;
}

export interface JSONRPCResponse<T = unknown> {
  jsonrpc: "2.0";
  id: string | number;
  result: T;
  error?: never;
}

export interface JSONRPCError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JSONRPCErrorResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  error: JSONRPCError;
  result?: never;
}

export type JSONRPCMessage =
  | JSONRPCRequest
  | JSONRPCNotification
  | JSONRPCResponse
  | JSONRPCErrorResponse;

// --- OAuth & Storage Types ---

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  tokenType?: string;
  scope?: string;
  issuerUrl?: string;
}

export interface TokenStorage {
  version: number;
  tokens: Record<string, OAuthTokens>;
  clientSecrets?: Record<string, string>;
  discoveredClients?: Record<string, McpOAuthConfig>;
}

export interface OAuthFlowResult {
  success: boolean;
  tokens?: OAuthTokens;
  error?: string;
}

// Backward-compatible alias exports
export const PS = secureUrlSchema;
export const IS = mcpOAuthConfigSchema;
export const NS = mcpServerConfigSchema;

/**
 * Compatibility no-op initializer.
 */
export function LS(): void {}
