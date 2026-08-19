import { sanitizeToolName } from "../../tools/sanitize-name.ts";
import {
  getMcpConnectionManager,
  type McpToolDefinition,
} from "./connection-manager.ts";

export interface McpAgentToolInputSchema {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
}

export interface McpAgentToolSchema {
  name: string;
  description: string;
  input_schema: McpAgentToolInputSchema;
}

export interface McpToolToSchemaOptions {
  serverName: string;
  tool: McpToolDefinition;
}

export interface ExecuteMcpToolOptions {
  prefixedName: string;
  args?: Record<string, unknown>;
}

export interface McpToolExecutionResult {
  success: boolean;
  result?: string;
  error?: string;
}

export interface McpToolContentItem {
  type: string;
  text?: string;
  mimeType?: string;
  uri?: string;
  resource?: unknown;
  [key: string]: unknown;
}

/**
 * Transforms an MCP server tool definition into an Agent/LLM tool definition schema.
 *
 * @param options - Server name and raw tool definition from MCP tools/list.
 * @returns Agent-compatible tool schema with prefixed tool name.
 */
export function mcpToolToSchema({
  serverName,
  tool,
}: McpToolToSchemaOptions): McpAgentToolSchema {
  const name = `mcp__${sanitizeToolName(serverName)}__${sanitizeToolName(tool.name)}`;
  const inputSchema = tool.inputSchema || {};
  const properties = (inputSchema.properties as Record<string, unknown>) ?? {};
  const required = inputSchema.required;

  return {
    name,
    description:
      tool.description || `MCP tool: ${tool.name} (from ${serverName})`,
    input_schema: {
      type: "object",
      properties,
      ...(required && required.length > 0 ? { required } : {}),
    },
  };
}

/**
 * Alias for mcpToolToSchema matching agent tool naming conventions.
 */
export const mcpToolToAgentTool = mcpToolToSchema;

/**
 * Retrieves tool schemas for all active tools across all connected MCP servers.
 *
 * @returns List of Agent tool calling schemas.
 */
export function getAllMcpToolSchemas(): McpAgentToolSchema[] {
  return getMcpConnectionManager()
    .getAllTools()
    .map(({ serverName, tool }) =>
      mcpToolToSchema({
        serverName,
        tool,
      }),
    );
}

/**
 * Checks whether a tool name indicates an MCP tool (prefixed with `mcp__`).
 *
 * @param toolName - Tool name to check.
 * @returns True if the tool name starts with `mcp__`.
 */
export function isMcpTool(toolName: string): boolean {
  return toolName.startsWith("mcp__");
}

/**
 * Invocation bridge to execute an MCP tool call through the connection manager.
 *
 * @param options - Prefixed tool name and arguments object.
 * @returns The formatted execution result or error.
 */
export async function executeMcpTool({
  prefixedName,
  args,
}: ExecuteMcpToolOptions): Promise<McpToolExecutionResult> {
  const manager = getMcpConnectionManager();
  try {
    const rawResult = await manager.callToolByPrefixedName(prefixedName, args);
    const content = (rawResult?.content || []) as McpToolContentItem[];
    const textOutput = content
      .map((item) => {
        if (item.type === "text") {
          return item.text || "";
        }
        if (item.type === "image") {
          return `[Image: ${item.mimeType || "unknown type"}]`;
        }
        if (item.type === "resource") {
          return `[Resource: ${item.mimeType || "unknown type"}]`;
        }
        return "";
      })
      .join("\n");

    return {
      success: !rawResult.isError,
      result: textOutput,
      ...(rawResult.isError && {
        error: textOutput,
      }),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// Backward-compatible exports
export function tb(): void {}
