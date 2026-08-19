import { EventEmitter } from "events";
import { sanitizeToolName } from "../../tools/sanitize-name.ts";
import { migrateLegacyTokens } from "../auth/token-storage.ts";
import {
  loadMcpConfig,
  loadMergedMcpConfig,
} from "../config/mcp-config.ts";
import {
  clientInfo,
  protocolVersion,
} from "../constants.ts";
import { HttpClientTransport } from "./http-transport.ts";
import { StdioClientTransport } from "./stdio-transport.ts";
import { isMcpTool } from "./tool-adapter.ts";

export type McpConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export interface McpToolInputSchema {
  type?: string;
  properties?: Record<string, unknown>;
  required?: string[];
  [key: string]: unknown;
}

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: McpToolInputSchema;
  [key: string]: unknown;
}

export interface McpServerCapabilities {
  tools?: Record<string, unknown>;
  prompts?: Record<string, unknown>;
  resources?: Record<string, unknown>;
  logging?: Record<string, unknown>;
  roots?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface McpServerInfo {
  name: string;
  version: string;
  [key: string]: unknown;
}

export interface McpServerConnection {
  name: string;
  config: any;
  scope?: string;
  transport: StdioClientTransport | HttpClientTransport;
  status: McpConnectionStatus;
  error?: string;
  capabilities?: McpServerCapabilities;
  serverInfo?: McpServerInfo;
  tools: McpToolDefinition[];
}

export interface ConnectedServerSummary {
  name: string;
  config: any;
  scope?: string;
  status: McpConnectionStatus;
  error?: string;
  capabilities?: McpServerCapabilities;
  serverInfo?: McpServerInfo;
  tools: McpToolDefinition[];
}

export interface PrefixedMcpTool {
  serverName: string;
  tool: McpToolDefinition;
  prefixedName: string;
}

export interface ParsedMcpToolName {
  serverName: string;
  toolName: string;
}

/**
 * Parses an MCP tool prefixed name (`mcp__<serverName>__<toolName>`) into its components.
 *
 * @param prefixedName - The full prefixed tool name.
 * @returns Parsed serverName and toolName, or null if not a valid MCP tool name.
 */
export function parseMcpToolName(
  prefixedName: string,
): ParsedMcpToolName | null {
  if (!isMcpTool(prefixedName)) {
    return null;
  }
  const parts = prefixedName.split("__");
  if (parts.length < 3) {
    return null;
  }
  return {
    serverName: parts[1],
    toolName: parts.slice(2).join("__"),
  };
}

let connectionManagerInstance: McpConnectionManager | null = null;

/**
 * Retrieves or lazily creates the singleton McpConnectionManager instance.
 */
export function getMcpConnectionManager(): McpConnectionManager {
  if (!connectionManagerInstance) {
    connectionManagerInstance = new McpConnectionManager();
  }
  return connectionManagerInstance;
}

/**
 * Manages active connections to configured MCP servers.
 * Handles configuration loading, connection lifecycle, protocol handshake (`initialize`),
 * tool discovery (`tools/list`), execution dispatch (`tools/call`), and reconnection logic.
 */
export class McpConnectionManager extends EventEmitter {
  public connections: Map<string, McpServerConnection> = new Map();
  private initialized: boolean = false;
  private initializePromise: Promise<void> | null = null;

  public get isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Initializes all enabled MCP server connections for the given project path.
   * Concurrent calls reuse the in-flight initialization promise.
   */
  public async initialize(projectPath: string = process.cwd()): Promise<void> {
    if (this.initialized) {
      return;
    }
    if (this.initializePromise) {
      return this.initializePromise;
    }

    this.initializePromise = this.doInitialize(projectPath);
    try {
      await this.initializePromise;
    } finally {
      this.initializePromise = null;
    }
  }

  private async doInitialize(projectPath: string): Promise<void> {
    const migrationResult = await migrateLegacyTokens(async (serverName) => {
      const userConfig = await loadMcpConfig({
        scope: "user",
        projectPath,
      });
      return userConfig?.mcpServers?.[serverName]?.url ?? null;
    });

    if (migrationResult.cleared.length > 0) {
      this.emit("legacyTokensCleared", migrationResult.cleared);
    }

    const { config, serverScopes } = await loadMergedMcpConfig(projectPath);
    const connectPromises: Promise<void>[] = [];

    for (const [serverName, serverConfig] of Object.entries(
      config.mcpServers || {},
    )) {
      if (!serverConfig.enabled) {
        continue;
      }
      const scope = serverScopes.get(serverName);
      connectPromises.push(this.connectServer(serverName, serverConfig, scope));
    }

    await Promise.allSettled(connectPromises);
    this.initialized = true;
  }

  /**
   * Connects to a specific MCP server, executes the handshake, and discovers available tools.
   */
  public async connectServer(
    serverName: string,
    config: any,
    scope?: string,
  ): Promise<void> {
    const connection: McpServerConnection = {
      name: serverName,
      config,
      scope,
      transport: this.createTransport(config, serverName),
      status: "connecting",
      tools: [],
    };

    this.connections.set(serverName, connection);
    this.emit("connecting", serverName);

    try {
      await connection.transport.connect();
      const initResult = await this.initializeProtocol(connection);
      connection.serverInfo = initResult.serverInfo;
      connection.capabilities = initResult.capabilities;

      if (connection.transport instanceof StdioClientTransport) {
        connection.transport.notify("notifications/initialized");
      } else {
        await connection.transport.notify("notifications/initialized");
      }

      if (initResult.capabilities?.tools) {
        const toolsResult = await this.fetchTools(connection);
        connection.tools = toolsResult.tools || [];
      }

      connection.status = "connected";
      this.emit("connected", serverName, connection.tools.length);
    } catch (err) {
      connection.status = "error";
      connection.error = err instanceof Error ? err.message : String(err);
      if (this.listenerCount("error") > 0) {
        this.emit("error", serverName, connection.error);
      }
    }
  }

  /**
   * Instantiates the appropriate transport (stdio or http) for a server configuration.
   */
  public createTransport(
    config: any,
    serverName: string,
  ): StdioClientTransport | HttpClientTransport {
    if (config.transport === "stdio") {
      return StdioClientTransport.fromConfig(config);
    }
    return HttpClientTransport.fromConfig({
      config,
      serverName,
    });
  }

  /**
   * Performs the MCP JSON-RPC `initialize` handshake.
   */
  public async initializeProtocol(
    connection: McpServerConnection,
  ): Promise<any> {
    const response = await connection.transport.request("initialize", {
      protocolVersion,
      capabilities: {
        roots: {},
      },
      clientInfo,
    });

    if (response.error) {
      throw new Error(`Initialize failed: ${response.error.message}`);
    }

    return response.result;
  }

  /**
   * Fetches tool definitions from an initialized MCP server (`tools/list`).
   */
  public async fetchTools(
    connection: McpServerConnection,
  ): Promise<{ tools: McpToolDefinition[] }> {
    const response = await connection.transport.request("tools/list");
    if (response.error) {
      throw new Error(`Tools list failed: ${response.error.message}`);
    }
    return response.result;
  }

  /**
   * Returns a snapshot of all active server connections and their statuses.
   */
  public getConnectedServers(): ConnectedServerSummary[] {
    return Array.from(this.connections.values()).map((conn) => ({
      name: conn.name,
      config: conn.config,
      scope: conn.scope,
      status: conn.status,
      error: conn.error,
      capabilities: conn.capabilities,
      serverInfo: conn.serverInfo,
      tools: conn.tools,
    }));
  }

  /**
   * Returns all discovered tools across all currently connected MCP servers.
   */
  public getAllTools(): PrefixedMcpTool[] {
    const allTools: PrefixedMcpTool[] = [];
    for (const conn of this.connections.values()) {
      if (conn.status === "connected") {
        for (const tool of conn.tools) {
          allTools.push({
            serverName: conn.name,
            tool,
            prefixedName: `mcp__${sanitizeToolName(conn.name)}__${sanitizeToolName(tool.name)}`,
          });
        }
      }
    }
    return allTools;
  }

  /**
   * Dispatches a tool execution request (`tools/call`) to a connected server.
   */
  public async callTool(
    serverName: string,
    toolName: string,
    args?: Record<string, unknown>,
  ): Promise<any> {
    const connection = this.connections.get(serverName);
    if (!connection) {
      throw new Error(`Server '${serverName}' not found`);
    }
    if (connection.status !== "connected") {
      throw new Error(
        `Server '${serverName}' is not connected (status: ${connection.status})`,
      );
    }

    const response = await connection.transport.request("tools/call", {
      name: toolName,
      arguments: args,
    });

    if (response.error) {
      throw new Error(`Tool call failed: ${response.error.message}`);
    }

    return response.result;
  }

  /**
   * Executes an MCP tool using its full prefixed name (`mcp__<serverName>__<toolName>`).
   */
  public async callToolByPrefixedName(
    prefixedName: string,
    args?: Record<string, unknown>,
  ): Promise<any> {
    const parsed = parseMcpToolName(prefixedName);
    if (!parsed) {
      throw new Error(`Invalid MCP tool name: ${prefixedName}`);
    }

    let targetServerName: string | undefined;
    let targetToolName: string | undefined;

    for (const conn of this.connections.values()) {
      if (sanitizeToolName(conn.name) !== parsed.serverName) {
        continue;
      }
      const matchedTool = conn.tools.find(
        (t) => sanitizeToolName(t.name) === parsed.toolName,
      );
      if (matchedTool) {
        targetServerName = conn.name;
        targetToolName = matchedTool.name;
        break;
      }
    }

    if (!targetServerName || !targetToolName) {
      throw new Error(`MCP tool not found: ${prefixedName}`);
    }

    return this.callTool(targetServerName, targetToolName, args);
  }

  /**
   * Disconnects a specific MCP server and closes its transport.
   */
  public async disconnectServer(serverName: string): Promise<void> {
    const connection = this.connections.get(serverName);
    if (connection) {
      await connection.transport.close();
      connection.status = "disconnected";
      this.emit("disconnected", serverName);
    }
  }

  /**
   * Disconnects all active MCP servers.
   */
  public async disconnectAll(): Promise<void> {
    const closePromises: Promise<void>[] = [];
    for (const conn of this.connections.values()) {
      closePromises.push(conn.transport.close());
    }
    await Promise.allSettled(closePromises);
    this.connections.clear();
    this.initialized = false;
  }

  /**
   * Closes and re-establishes a connection to an MCP server.
   */
  public async reconnectServer(serverName: string): Promise<void> {
    const connection = this.connections.get(serverName);
    if (!connection) {
      throw new Error(`Server '${serverName}' not found`);
    }
    await connection.transport.close();
    await this.connectServer(serverName, connection.config, connection.scope);
  }

  /**
   * Ensures that a specific server connection is established and healthy.
   */
  public async ensureServerConnection(
    serverName: string,
    projectPath: string = process.cwd(),
  ): Promise<void> {
    const { config, serverScopes } = await loadMergedMcpConfig(projectPath);
    const serverConfig = config.mcpServers?.[serverName];

    if (!serverConfig) {
      throw new Error(`Server '${serverName}' not found`);
    }
    if (serverConfig.enabled === false) {
      throw new Error(`Server '${serverName}' is disabled`);
    }

    if (this.connections.get(serverName)) {
      await this.reconnectServer(serverName);
    } else {
      const scope = serverScopes.get(serverName);
      if (!scope) {
        throw new Error(`Server '${serverName}' scope not found`);
      }
      await this.connectServer(serverName, serverConfig, scope);
    }

    const connection = this.connections.get(serverName);
    if (connection?.status === "error") {
      throw new Error(connection.error || "Connection failed");
    }
  }
}

// Backward-compatible exports
export {
  McpConnectionManager as JS,
  connectionManagerInstance as XS,
};

export function eb(): void {}
