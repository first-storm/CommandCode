import * as os from "os";
import * as path from "path";
import slugify from "@sindresorhus/slugify";
import type { McpScope } from "../types.ts";

export const USER_CONFIG_FILENAME = "mcp.json";
export const PROJECT_CONFIG_FILENAME = ".mcp.json";

/**
 * Returns the path to the user-level global MCP configuration file (~/.commandcode/mcp.json).
 */
export function getUserMcpConfigPath(): string {
  return path.join(os.homedir(), ".commandcode", USER_CONFIG_FILENAME);
}

/**
 * Returns the path to the local project override MCP configuration file (~/.commandcode/projects/<slug>/mcp.json).
 */
export function getLocalMcpConfigPath(projectPath: string = process.cwd()): string {
  const projectSlug = slugify(projectPath);
  return path.join(
    os.homedir(),
    ".commandcode",
    "projects",
    projectSlug,
    USER_CONFIG_FILENAME,
  );
}

/**
 * Returns the path to the project-level MCP configuration file (<project>/.mcp.json).
 */
export function getProjectMcpConfigPath(
  projectPath: string = process.cwd(),
): string {
  return path.join(projectPath, PROJECT_CONFIG_FILENAME);
}

/**
 * Alias for getUserMcpConfigPath (global scope).
 */
export function getGlobalMcpConfigPath(): string {
  return getUserMcpConfigPath();
}

/**
 * Resolves the configuration file path for a given scope.
 */
export function getMcpConfigPath({
  scope,
  projectPath = process.cwd(),
}: {
  scope: McpScope;
  projectPath?: string;
}): string {
  switch (scope) {
    case "user":
    case "global":
      return getUserMcpConfigPath();
    case "local":
      return getLocalMcpConfigPath(projectPath);
    case "project":
      return getProjectMcpConfigPath(projectPath);
    default: {
      const _exhaustive: never = scope;
      throw new Error(`Unknown MCP config scope: ${_exhaustive}`);
    }
  }
}

/**
 * Returns all MCP configuration paths in order of precedence.
 */
export function getAllMcpConfigPaths(
  projectPath: string = process.cwd(),
): Array<{ scope: McpScope; path: string }> {
  return [
    {
      scope: "user",
      path: getUserMcpConfigPath(),
    },
    {
      scope: "project",
      path: getProjectMcpConfigPath(projectPath),
    },
    {
      scope: "local",
      path: getLocalMcpConfigPath(projectPath),
    },
  ];
}

// Backward-compatible alias exports
export const RS = USER_CONFIG_FILENAME;
export const $S = PROJECT_CONFIG_FILENAME;

/**
 * Compatibility no-op initializer.
 */
export function DS(): void {}
