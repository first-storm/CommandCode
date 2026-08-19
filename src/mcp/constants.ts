import { getPackageJson } from "../utils/package.ts";

/**
 * The latest supported Model Context Protocol (MCP) version.
 */
export const LATEST_PROTOCOL_VERSION = "2025-03-26";

/**
 * List of supported MCP protocol versions in descending order of preference.
 */
export const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-03-26",
  "2024-11-05",
] as const;

export type SupportedProtocolVersion =
  (typeof SUPPORTED_PROTOCOL_VERSIONS)[number];

/**
 * Default timeout for MCP requests in milliseconds (80 seconds).
 */
export const DEFAULT_TIMEOUT = 80000;
export const DEFAULT_REQUEST_TIMEOUT = 80000;
export const DEFAULT_CONNECT_TIMEOUT = 60000;
export const DEFAULT_OAUTH_TIMEOUT = 120000;

/**
 * Default OAuth local callback server configuration.
 */
export const DEFAULT_OAUTH_PORT = 8085;
export const DEFAULT_OAUTH_HOST = "127.0.0.1";

/**
 * JSON-RPC protocol version string.
 */
export const JSONRPC_VERSION = "2.0";

/**
 * Standard JSON-RPC 2.0 and MCP protocol error codes.
 */
export const MCP_ERROR_CODES = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  CONNECTION_CLOSED: -32000,
  REQUEST_TIMEOUT: -32001,
} as const;

function resolvePackageVersion(): string {
  try {
    return getPackageJson().version ?? "1.0.0";
  } catch {
    return "1.0.0";
  }
}

/**
 * Client information sent during the MCP protocol initialize handshake.
 */
export const CLIENT_INFO = {
  name: "command-code",
  version: resolvePackageVersion(),
};

// Aliases and backward-compatible exports
export const protocolVersion = LATEST_PROTOCOL_VERSION;
export const clientInfo = CLIENT_INFO;
export const kS = LATEST_PROTOCOL_VERSION;
export const TS = CLIENT_INFO;
export const fo = {};

/**
 * Compatibility no-op initializer.
 */
export function AS(): void {}
