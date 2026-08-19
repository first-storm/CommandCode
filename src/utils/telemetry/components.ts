export const TELEMETRY_COMPONENTS = {
  AUTH_FLOW: "auth-flow",
  ANTHROPIC_OAUTH: "anthropic-oauth",
  COPILOT_OAUTH: "copilot-oauth",
  CODEX_OAUTH: "codex-oauth",
  ANTHROPIC_CLIENT: "anthropic-client",
  UNHANDLED_REJECTION: "unhandled-rejection",
  UNCAUGHT_EXCEPTION: "uncaught-exception",
  SESSION_MANAGER: "session-manager",
  UPDATE_COMMAND: "update-command",
  LEARN_TASTE_COMMAND: "learn-taste-command",
  LEARNING_AGENT: "learning-agent",
  TASTE_REMOTE_STORAGE: "taste-remote-storage",
  CHECKPOINT_MANAGER: "checkpoint-manager",
  FILE_HISTORY: "file-history",
  API_REQUEST: "api-request",
  CONTEXT_ENGINE: "context-engine",
  CLI_ERROR_HANDLER: "cli-error-handler",
  TOOL_REPAIR: "tool-repair",
} as const;

export type TelemetryComponent =
  (typeof TELEMETRY_COMPONENTS)[keyof typeof TELEMETRY_COMPONENTS];

export const SPAN_TAGS = {
  CLI: "cli",
  AGENT: "agent",
  AUTH: "auth",
  MCP: "mcp",
  TUI: "tui",
  DATABASE: "database",
} as const;

export type SpanTag = (typeof SPAN_TAGS)[keyof typeof SPAN_TAGS];

// Backward-compatible alias exports
export const gs = TELEMETRY_COMPONENTS;

// Compatibility no-op initializer
export function Ss(): void {}
