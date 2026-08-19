import * as fs from "fs/promises";
import * as path from "path";
import { dlog } from "../../utils/dlog.ts";
import { storeClientSecret } from "../auth/token-storage.ts";
import { getAllMcpConfigPaths, getMcpConfigPath } from "./scopes.ts";
import {
  mcpServerConfigSchema,
  type McpConfig,
  type McpScope,
  type McpServerConfig,
} from "../types.ts";

/**
 * Loads an MCP configuration file for a given scope.
 */
export async function loadMcpConfig({
  scope,
  projectPath = process.cwd(),
}: {
  scope: McpScope;
  projectPath?: string;
}): Promise<McpConfig | null> {
  try {
    const configPath = getMcpConfigPath({
      scope,
      projectPath,
    });
    const content = await fs.readFile(configPath, "utf-8");
    const parsed = JSON.parse(content) as Record<string, unknown>;

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.mcpServers ||
      typeof parsed.mcpServers !== "object"
    ) {
      return null;
    }

    const validatedServers: Record<string, McpServerConfig> = {};
    for (const [serverName, rawServerConfig] of Object.entries(
      parsed.mcpServers as Record<string, unknown>,
    )) {
      const parseResult = mcpServerConfigSchema.safeParse(rawServerConfig);
      if (parseResult.success) {
        validatedServers[serverName] = parseResult.data;
      } else {
        dlog(
          `[MCP] Skipping invalid server "${serverName}"`,
          parseResult.error.issues,
        );
      }
    }

    return {
      mcpServers: validatedServers,
    };
  } catch (error: any) {
    if (error?.code !== "ENOENT") {
      dlog("[MCP] Failed to load config", error);
    }
    return null;
  }
}

/**
 * Saves an MCP configuration file for a given scope.
 */
export async function saveMcpConfig({
  config,
  scope,
  projectPath = process.cwd(),
}: {
  config: McpConfig;
  scope: McpScope;
  projectPath?: string;
}): Promise<void> {
  const configPath = getMcpConfigPath({
    scope,
    projectPath,
  });
  const dirPath = path.dirname(configPath);
  await fs.mkdir(dirPath, {
    recursive: true,
  });
  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, {
    mode: 0o600,
  });
}

/**
 * Loads and merges MCP configurations across all scopes (user -> project -> local).
 */
export async function loadMergedMcpConfig(
  projectPath: string = process.cwd(),
): Promise<{
  config: McpConfig;
  serverScopes: Map<string, McpScope>;
}> {
  const configPaths = getAllMcpConfigPaths(projectPath);
  const mergedServers: Record<string, McpServerConfig> = {};
  const serverScopes = new Map<string, McpScope>();

  for (const { scope } of configPaths) {
    const loadedConfig = await loadMcpConfig({
      scope,
      projectPath,
    });
    if (loadedConfig?.mcpServers) {
      for (const [name, serverConfig] of Object.entries(
        loadedConfig.mcpServers,
      )) {
        mergedServers[name] = serverConfig;
        serverScopes.set(name, scope);
      }
    }
  }

  return {
    config: {
      mcpServers: mergedServers,
    },
    serverScopes,
  };
}

/**
 * Adds or updates an MCP server in the configuration for a given scope.
 */
export async function addMcpServer({
  name,
  serverConfig,
  scope,
  projectPath = process.cwd(),
}: {
  name: string;
  serverConfig: McpServerConfig;
  scope: McpScope;
  projectPath?: string;
}): Promise<void> {
  const parseResult = mcpServerConfigSchema.safeParse(serverConfig);
  if (!parseResult.success) {
    const errorDetails = parseResult.error.issues
      .map((issue) => `${issue.path.join(".") || "<root>"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid MCP server config for "${name}": ${errorDetails}`);
  }

  let existingConfig = await loadMcpConfig({
    scope,
    projectPath,
  });
  if (!existingConfig) {
    existingConfig = {
      mcpServers: {},
    };
  }

  let finalConfig = serverConfig;
  if (scope === "project" && serverConfig.oauth?.clientSecret) {
    await storeClientSecret(name, serverConfig.oauth.clientSecret);
    const { clientSecret: _, ...sanitizedOauth } = serverConfig.oauth;
    finalConfig = {
      ...finalConfig,
      oauth: sanitizedOauth,
    };
  }

  finalConfig = {
    ...finalConfig,
    enabled: finalConfig.enabled ?? true,
  };

  existingConfig.mcpServers[name] = finalConfig;
  await saveMcpConfig({
    config: existingConfig,
    scope,
    projectPath,
  });
}

/**
 * Removes an MCP server from the configuration of a given scope.
 */
export async function removeMcpServer({
  name,
  scope,
  projectPath = process.cwd(),
}: {
  name: string;
  scope: McpScope;
  projectPath?: string;
}): Promise<boolean> {
  const existingConfig = await loadMcpConfig({
    scope,
    projectPath,
  });
  if (!existingConfig?.mcpServers[name]) {
    return false;
  }

  delete existingConfig.mcpServers[name];
  await saveMcpConfig({
    config: existingConfig,
    scope,
    projectPath,
  });
  return true;
}

/**
 * Updates the enabled/disabled status of an MCP server.
 */
export async function updateMcpServerStatus({
  name,
  enabled,
  scope,
  projectPath = process.cwd(),
}: {
  name: string;
  enabled: boolean;
  scope: McpScope;
  projectPath?: string;
}): Promise<boolean> {
  const existingConfig = await loadMcpConfig({
    scope,
    projectPath,
  });
  if (!existingConfig?.mcpServers[name]) {
    return false;
  }

  existingConfig.mcpServers[name] = {
    ...existingConfig.mcpServers[name],
    enabled,
  };

  await saveMcpConfig({
    config: existingConfig,
    scope,
    projectPath,
  });
  return true;
}

/**
 * Retrieves a single MCP server's merged config and resolved scope.
 */
export async function getMcpServer({
  name,
  projectPath = process.cwd(),
}: {
  name: string;
  projectPath?: string;
}): Promise<{ config: McpServerConfig; scope: McpScope } | null> {
  const { config, serverScopes } = await loadMergedMcpConfig(projectPath);
  const serverConfig = config.mcpServers[name];
  const scope = serverScopes.get(name);
  if (serverConfig && scope) {
    return {
      config: serverConfig,
      scope,
    };
  }
  return null;
}

/**
 * Lists all configured MCP servers with their configurations and scopes.
 */
export async function listMcpServers(
  projectPath: string = process.cwd(),
): Promise<
  Array<{
    name: string;
    config: McpServerConfig;
    scope: McpScope | undefined;
  }>
> {
  const { config, serverScopes } = await loadMergedMcpConfig(projectPath);
  return Object.entries(config.mcpServers).map(([name, serverConfig]) => ({
    name,
    config: serverConfig,
    scope: serverScopes.get(name),
  }));
}

/**
 * Compatibility no-op initializer.
 */
export function FS(): void {}
